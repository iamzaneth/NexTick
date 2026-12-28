# NexTick

NexTick displays live Binance trades, order book depth and candlesticks. Its pipeline monitor shows
how market data reaches the browser. The application is read-only and cannot place orders.

[Quick start](#quick-start) · [Demos](#demos) · [Architecture](docs/guides/architecture.md) ·
[Developer guide](docs/guides/conventions.md)

![BTC/USDT with the latest one-minute candle above the chart, order book and recent trades](docs/media/screenshots/trading.png)

[Trading on mobile](docs/media/screenshots/trading-mobile.png) ·
[Pipeline monitor](docs/media/screenshots/pipeline.png) ·
[Pipeline on mobile](docs/media/screenshots/pipeline-mobile.png)

## Quick start

Use Docker Compose v2, Node.js 22.18+ and npm. The Python services run in Docker. Run these commands
from the repository root.

### 1. Prepare the environment

Copy each template to the local path below, or use the
[PowerShell setup commands](docs/guides/setup.md#configuration). Keep existing local settings.

| Template                                        | Local file           |
| ----------------------------------------------- | -------------------- |
| [Shared settings](.env.example)                 | `.env`               |
| [NestJS settings](backend/.env.example)         | `backend/.env`       |
| [Pipeline settings](data_pipeline/.env.example) | `data_pipeline/.env` |

### 2. Start Kafka, QuestDB and the pipeline

```sh
docker compose up -d --build
docker compose ps -a
```

The initial backfill waits for the current Binance minute to close. A successful `data-backfill`
container exits with code 0.

### 3. Start the API and web client in separate terminals

| Terminal | Install once               | Start                                |
| -------- | -------------------------- | ------------------------------------ |
| Backend  | `npm --prefix backend ci`  | `npm --prefix backend run start:dev` |
| Frontend | `npm --prefix frontend ci` | `npm --prefix frontend run dev`      |

Open [Trading](http://localhost:5173/) or [Pipeline](http://localhost:5173/pipeline). If either view
is empty, check [API health](http://localhost:3000/health) and the
[setup guide](docs/guides/setup.md#troubleshooting).

## Demos

Change the symbol to update all three panels. Change the interval to regroup the chart candles.

![Switching from BTC/USDT to ETH/USDT, selecting 3m and inspecting an earlier candle with the crosshair](docs/media/demos/switch-market.gif)

<details>
<summary>Follow trades, depth, candles and history through the pipeline</summary>

![Selecting Trades, Depth, Candles and History in the pipeline monitor](docs/media/demos/pipeline-routes.gif)

</details>

| Explore                                         | Demo                                                                            |
| ----------------------------------------------- | ------------------------------------------------------------------------------- |
| [React frontend](frontend/README.md)            | [Add RSI to the chart](docs/media/demos/indicators.gif)                         |
| [NestJS backend](backend/README.md)             | [Query a candle in Swagger](docs/media/demos/candles-api.gif)                   |
| [Python data pipeline](data_pipeline/README.md) | [Inspect worker activity and a live event](docs/media/screenshots/pipeline.png) |

The screenshots and GIFs show live data from a local NexTick session. Prices and counters reflect
the time of capture.

## Documentation

- [Workspace walkthrough](docs/guides/overview.md) covers the controls and monitor readings.
- [Setup and operations](docs/guides/setup.md) covers configuration, verification, recovery and
  shutdown.
- [Architecture](docs/guides/architecture.md) describes Kafka messages, storage and delivery
  guarantees.
- [Code conventions](docs/guides/conventions.md) lists file locations, formatting rules and test
  commands.
