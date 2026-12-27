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

Run from `backend/` with the [environment files](../docs/guides/setup.md#configuration) in place.

```sh
npm ci
npm run start:dev
```

[Infrastructure](src/infrastructure/) contains the database pool, Kafka consumer and telemetry
reader. [Market modules](src/modules/) own DTOs, normalization, caches and gateways.

Run `npm run check` for formatting, lint, Jest and compilation. Unit tests cover telemetry
filtering, normalization, room keys and candle cache merging. The
[runtime checks](../docs/guides/setup.md#verification) exercise the running services.
