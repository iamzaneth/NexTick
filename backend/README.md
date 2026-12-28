# NexTick backend

NestJS serves historical candles from QuestDB and streams Kafka events to Socket.IO rooms. It also
exposes dependency health and Python worker telemetry.

[Project setup](../README.md#quick-start) · [Delivery diagram](../docs/images/backend-flow.svg) ·
[Kafka contracts](../docs/guides/architecture.md#kafka-topics)

## HTTP API

Open [Swagger UI](http://localhost:3000/api/docs) to try the endpoints.

![NexTick Swagger UI with the four GET endpoints and the candle response schemas](../docs/media/screenshots/swagger.png)

| GET path    | Result                                                                              |
| ----------- | ----------------------------------------------------------------------------------- |
| `/`         | Plain-text greeting                                                                 |
| `/health`   | HTTP 200 when Kafka and QuestDB are available, otherwise 503 with dependency status |
| `/pipeline` | Health, topic counters and the latest producer, processor and backfill reports      |
| `/candles`  | Candles ordered oldest first, including recent cached updates                       |

### Request a candle

```sh
curl "http://localhost:3000/candles?symbol=BTCUSDT&interval=1m&limit=1"
```

`symbol` is required. `interval` defaults to `1m` and accepts the
[supported intervals](src/modules/candles/model/candle-intervals.ts). `limit` defaults to 100 and
accepts integers from 1 to 2,000.

The response contains `success`, `symbol`, `interval`, `count` and `data`. Each candle has a UTC
timestamp, symbol, interval, open, high, low, close and volume. The latest candle can still be open.
Only the socket payload includes `is_final`.

![Selecting 1m and a limit of 1 in Swagger, then inspecting the HTTP 200 response for BTCUSDT](../docs/media/demos/candles-api.gif)

## Socket.IO

Connect to the API origin. Send `{ "symbol": "BTCUSDT" }` for trades and depth. A candle
subscription also accepts an interval, as in `{ "symbol": "BTCUSDT", "interval": "5m" }`. The
default is `1m`.

| Stream                               | Subscribe / unsubscribe                                | On join                                                        | Live event          |
| ------------------------------------ | ------------------------------------------------------ | -------------------------------------------------------------- | ------------------- |
| [Candles](src/modules/candles/)      | `join_kline_room` / `leave_kline_room`                 | Up to 500 cached `kline_update` events per symbol and interval | `kline_update`      |
| [Trades](src/modules/market-trades/) | `join_market_trades_room` / `leave_market_trades_room` | `market_trades_snapshot` with up to 160 trades per symbol      | `market_trade`      |
| [Depth](src/modules/order-book/)     | `join_order_book_room` / `leave_order_book_room`       | `order_book_snapshot` if cached                                | `order_book_update` |

A depth update replaces the previous snapshot. Match trades by `id` and candles by their symbol,
interval and timestamp. A room join can replay data already seen before a reconnect.

## Development

After [configuration](../docs/guides/setup.md#configuration), run from the repository root.

```sh
docker compose up -d
docker compose logs -f backend
```

[Infrastructure](src/infrastructure/) contains the database pool, Kafka consumer and telemetry
reader. [Market modules](src/modules/) own DTOs, normalization, caches and gateways.

Compose selects the [development stage](Dockerfile) and runs `nest start --watch --no-shell`.
Saving a file under `backend/src/` triggers recompilation and restarts NestJS inside the same
container. Docker keeps dependencies and build output separate from the host. After changing
dependencies, Nest CLI settings or TypeScript configuration, run
`docker compose up -d --build --no-deps backend` with the other services running.

Run `docker compose exec backend npm test -- --runInBand` for unit tests or
`docker compose exec backend npm run test:e2e` for the HTTP checks. The latter exercise NestJS
with test doubles for Kafka and QuestDB. For the full local check, run `npm ci` and
`npm run check` from `backend/`. Unit tests cover telemetry filtering, normalization, room keys
and candle cache merging. The
[runtime checks](../docs/guides/setup.md#verification) exercise the running services.

### Dependency compatibility

Keep `@nestjs/schematics` on 12.0.17 while the CLI uses Angular DevKit 22.2.7 and Chokidar 5.
Jest uses SWC for NestJS 12 ES modules and ts-jest for the project TypeScript files.
The npm [postinstall script](scripts/patch-kafkajs.cjs) stops KafkaJS 2.2.4 from scheduling
timers on an empty request queue. Remove it and the version pin when a stable release fixes
[KafkaJS issue 1751](https://github.com/tulios/kafkajs/issues/1751).
