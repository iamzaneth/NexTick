# NexTick data pipeline

Three Python services ingest Binance market data, fill missing recent history and build live
candles. Docker Compose runs each service in a separate container.

[Project setup](../README.md#quick-start) · [Data flow](../docs/images/pipeline-flow.svg) ·
[Recovery procedure](../docs/guides/setup.md#repair-recent-history)

## Monitor the workers

Open [Pipeline](http://localhost:5173/pipeline). Compare incoming frames and Kafka acknowledgements
in the top row. Select **Processor** to check pending retries or **Backfill** to see the last
cutover.

![NexTick pipeline with worker throughput, Kafka activity and a received trade](../docs/media/screenshots/pipeline.png)

Choose **Trades**, **Depth**, **Candles** or **History** to isolate a route. The graph covers all
symbols. The Socket.IO inspector shows the selected symbol and candle interval.

![Highlighting each route and checking the corresponding stage and Socket.IO event](../docs/media/demos/pipeline-routes.gif)

[Trace a candle](../docs/guides/overview.md#trace-a-candle) ·
[Worker list on mobile](../docs/media/screenshots/pipeline-mobile.png)

## Startup order

| Service          | Entry point                                         | Work                                                                                                              |
| ---------------- | --------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| `data-producer`  | [binance_producer.py](producer/binance_producer.py) | Reads `@trade` and `@depth20@100ms` and publishes normalized records keyed by symbol.                             |
| `data-backfill`  | [backfill/runner.py](backfill/runner.py)            | Fetches closed one-minute candles from Binance REST, verifies the replacement in QuestDB and records the cutover. |
| `data-processor` | [processor/runner.py](processor/runner.py)          | Reads buffered trades, builds configured intervals, publishes candle updates and stores final one-minute candles. |

The producer can run while backfill works. Compose waits for backfill to exit successfully before
starting the processor. See the [handoff rules](../docs/guides/architecture.md#startup-and-recovery)
for the eight-hour limit and restart behavior.

## Development

For a host run, use Python 3.10 and install [requirements.txt](../requirements.txt) in an active
virtual environment. Run from the repository root with the
[three environment files](../docs/guides/setup.md#configuration) in place.

```sh
docker compose up -d kafka kafka-setup questdb
python -m pip install -r requirements.txt
```

Use separate terminals with the same environment and state paths. Stop any containerized workers
before starting their host equivalents.

1. Start `python -m data_pipeline.producer.binance_producer` and leave it running.
2. Run `python -m data_pipeline.backfill.runner` and wait for success.
3. Start `python -m data_pipeline.processor.runner`.

For host telemetry, set `PIPELINE_TELEMETRY_DIR` in each worker's shell to the absolute path of
`data/telemetry` before launch. Use one writer per worker report.

Run `python -m unittest discover -s data_pipeline/tests` for [unit tests](tests/) covering
normalization, recovery, cutover and telemetry. These tests use no live broker or database.
