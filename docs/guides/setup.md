# Local setup and operations

Use Docker Compose v2 or later, npm and Node.js 22.18+ to run the app and frontend tests.
Install Python 3.14 on the host only for [manual workers](../../data_pipeline/README.md#development)
or [Python tests](conventions.md#check-a-change). The workers need access to Binance REST and
WebSocket endpoints.

## Configuration

Run commands from the repository root. In PowerShell, create missing environment files without
overwriting local settings.

```powershell
foreach ($file in '.env', 'backend/.env', 'data_pipeline/.env') {
    if (-not (Test-Path -LiteralPath $file)) {
        Copy-Item -LiteralPath "$file.example" -Destination $file
    }
}
docker compose config --quiet
```

| File                                                   | Settings                                                                                 |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| [Root .env](../../.env.example)                        | QuestDB credentials, Kafka broker and topics, symbols, intervals and application origins |
| [backend/.env](../../backend/.env.example)             | QuestDB pool settings, Kafka client and group IDs, and optional host-run port            |
| [data_pipeline/.env](../../data_pipeline/.env.example) | Binance endpoints, processor group, offset policy, reconciliation and state paths        |

Compose publishes NestJS on `127.0.0.1:3000` by default. To change the host port, set
`BACKEND_PORT` and update `BACKEND_URL` in the root `.env`. NestJS always listens on port 3000
inside Docker. Keep `FRONTEND_URL` aligned with the Vite origin. Compose connects the API to
`kafka:29092` and `questdb:8812`. Use different Kafka groups for NestJS and the processor.

`TRADING_SYMBOLS` and `CANDLE_INTERVALS` are comma-separated. Keep `1m` enabled for durable history.
Vite reads these lists and `BACKEND_URL` from the root environment on startup. After configuration
changes, run `docker compose up -d` and restart Vite. Rebuild images after changing Python code.

## Start the services

Follow the [quick start](../../README.md#quick-start). Stop any host NestJS process first so it
doesn't compete for the port or Kafka partitions. Compose starts the API once Kafka topics and
QuestDB are ready. Vite runs separately on the host.

```sh
docker compose ps -a
docker compose logs --tail=60 kafka-setup data-backfill data-processor backend
```

`kafka-setup` and `data-backfill` are one-shot jobs. Both should exit with code 0. The processor
starts after backfill succeeds. The first run normally waits for the current minute to close.
The API can report healthy while backfill is still running.

Edit files under `backend/src/` to trigger [NestJS hot reload](../../backend/README.md#development).
Use `docker compose logs -f backend` to watch recompilation. Socket.IO reconnects after the API
restarts.

## Verification

| Check                                                                              | Expected result                                                                                    |
| ---------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| [API health](http://localhost:3000/health)                                         | `status` is `ok` and both dependencies are available.                                              |
| [Candle history](http://localhost:3000/candles?symbol=BTCUSDT&interval=1m&limit=5) | With the default symbols and completed backfill, `data` contains up to five candles in time order. |
| [Trading](http://localhost:5173/)                                                  | Switch symbols. Check that candle prices, trades and order book units update together.             |
| [Pipeline](http://localhost:5173/pipeline)                                         | Choose **Candles**. Check the processor heartbeat and inspect a `kline_update` event.              |
| [Worker reports](http://localhost:3000/pipeline)                                   | Compare `services` with the JSON reports in `data/telemetry/`. Topic counters cover every symbol.  |

Use [Swagger](http://localhost:3000/api/docs) to test requests, [Kafka UI](http://localhost:8080/)
to inspect topics and [QuestDB](http://localhost:9000/) to check stored history.

```sql
SELECT symbol, max(timestamp) AS latest, count() AS candles
FROM market_candles
WHERE interval = '1m'
GROUP BY symbol;
```

## Troubleshooting

| Symptom                         | First check                                                                                                                                                     |
| ------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Backfill exits with code 1      | Read `docker compose logs data-backfill`. Verify Binance REST access, credentials and the QuestDB connection.                                                   |
| Processor never starts          | Check both one-shot jobs with `docker compose ps -a`. A failed required backfill blocks startup.                                                                |
| Health returns 503              | Inspect `dependencies` in the response. Check `docker compose ps` and `docker compose logs --tail=60 backend`.                                                  |
| Chart stays empty               | Try the one-minute history request above. Check the configured symbol, the Vite origin and the candle topic. A larger interval may lack enough one-minute rows. |
| Trades update but candles stall | Inspect **Processor** for assigned partitions, recent polls and pending retries. Check `docker compose logs data-processor`.                                    |
| Monitor shows **No signal**     | Check the JSON reports in `data/telemetry/`. Compose mounts this directory read-only at `/tmp/telemetry` in the backend.                                        |

## Repair recent history

Backfill handles at most the trailing 480 minutes per symbol. It can replace the entire table during
reconciliation. Back up QuestDB first, stop the processor and leave the producer buffering trades.
The local Kafka retention window is two hours.

1. Stop the writer and validate the proposed range. The separate dry-run state path protects the
   active cutover.

   ```sh
   docker compose stop data-processor
   docker compose run --rm -e STARTUP_RECONCILE_DRY_RUN=true -e STARTUP_BACKFILL_STATE_FILE=/tmp/nextick/dry-run.json data-backfill
   ```

2. After validation succeeds, run the actual repair.

   ```sh
   docker compose run --rm -e STARTUP_RECONCILE_DRY_RUN=false data-backfill
   ```

3. Confirm the real job completed and wrote the new cutover before restarting. If it failed, resolve
   the error and rerun step 2. The runner removes the previous marker when it starts.

   ```sh
   docker compose start data-processor
   docker compose logs --tail=60 data-processor
   ```

## Legacy QuestDB migration

Only installations using the old `data/questdb/db` directory need migration. Stop the stack with
`docker compose down`, back up the source and verify that the target `questdb_data` volume is empty.
Copying into a populated, unmarked target can overwrite files.

```sh
docker compose --profile migration run --rm questdb-storage-migrate
docker compose up -d questdb
```

Check the table and row counts in QuestDB before starting the full stack. Keep the source copy until
verification succeeds.

## Shutdown

Stop Vite with Ctrl+C in its terminal. Use `docker compose down` to remove containers
while keeping `kafka_data`, `questdb_data` and `pipeline_state`. Adding `-v` deletes those volumes,
including candle history and recovery state.
