# System architecture

Docker Compose runs NestJS, Kafka, Kafka UI, QuestDB and three Python services. Vite serves React
on the host. The browser uses the published NestJS port for HTTP and Socket.IO.

![Data paths from Binance through Python, Kafka and QuestDB to NestJS and React](../images/nextick-architecture.svg)

## Kafka topics

The [producer](../../data_pipeline/producer/binance_producer.py) reads Binance trades and partial
depth snapshots on a combined WebSocket. The processor and backend use separate consumer groups so
both receive the trade stream.

| Default topic   | Message key       | Producer         | Consumers                   |
| --------------- | ----------------- | ---------------- | --------------------------- |
| `market-trades` | `symbol`          | Python producer  | Candle processor and NestJS |
| `market-depth`  | `symbol`          | Python producer  | NestJS                      |
| `kline-stream`  | `symbol_interval` | Candle processor | NestJS                      |

- **Trade** carries `symbol`, `trade_id`, `timestamp`, `event_time`, `price`, `quantity` and
  `is_buyer_maker`. Both times are Unix milliseconds. The processor buckets by trade time.
- **Depth** carries `symbol`, `last_update_id`, `bids` and `asks`. Each side contains up to 20 price
  and quantity pairs. A new snapshot replaces the previous one.
- **Candle** carries `symbol`, `interval`, the UTC bucket start in ISO 8601, OHLCV values and
  `is_final`. The processor batches open updates about once per second and sends closed candles
  immediately.

[Compose](../../docker-compose.yml) creates three partitions per topic on a single broker with two
hours of retention. Topic names come from the [shared environment](../../.env.example).

## Startup and recovery

The producer buffers new trades in Kafka while the
[backfill runner](../../data_pipeline/backfill/runner.py) reconciles closed one-minute candles.

1. Use Binance server time to choose the next UTC minute boundary, `C`. By default, wait until two
   seconds after that boundary.
2. For each symbol, find the newest valid one-minute candle in QuestDB. Begin one minute after it,
   capped at 480 minutes before `C`. Without a valid row, use the configured bootstrap count up
   to 480.
3. Fetch and validate candles up to but excluding `C`. Stage, replace and verify the affected data.
   An up-to-date symbol needs no replacement.
4. After all symbols succeed, record the common cutover in `pipeline_state`. The processor ignores
   trades and candle buckets before `C`, including restored work.

For example, a last valid row at 10:17 and a cutover at 10:21 require the 10:18, 10:19 and 10:20
candles. Live processing begins at 10:21. Older holes before the last valid row remain untouched.

[Startup sequence](../images/startup-handoff.svg) ·
[Repair procedure](setup.md#repair-recent-history)

## History and live delivery

The [processor](../../data_pipeline/processor/candle_processor.py) publishes a final candle before
attempting its database write. Only final `1m` rows enter `market_candles`. QuestDB partitions by
month and uses `(timestamp, symbol, interval)` as the upsert key.

The [history service](../../backend/src/modules/candles/candles.service.ts) filters invalid rows and
excludes minutes with multiple valid versions. It aggregates by calendar interval and requires a
full minute count for fixed-length buckets. The monthly interval `1M` skips that count check.

NestJS merges recent room updates over matching historical timestamps. This makes a just-closed
candle available while QuestDB applies the write. The
[browser](../../frontend/src/features/chart/hooks/useMarketData.ts) subscribes before fetching
history, merges by timestamp and refreshes after reconnect.

[REST and Socket.IO contracts](../../backend/README.md#http-api) ·
[Chart synchronization](../images/chart-sync.svg)

## Failure boundaries

- **Replays** can occur because state checkpoints, Kafka commits and database writes are separate
  operations. The processor saves active candles, trade IDs and retry queues before committing
  offsets.
- **Scaling** requires shared event delivery across API replicas. The current caches and Socket.IO
  rooms are local to each NestJS process. Consumers in one Kafka group split partitions.
- **Monitoring** is best effort. Workers atomically replace JSON reports every two seconds. The API
  filters fields and marks nonterminal reports stale after ten seconds. A missing report does not by
  itself establish a worker failure.
- **Deployment** assumes a local development environment. The API has no authentication, and the
  Compose broker has no replica for failover.
