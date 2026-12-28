# Workspace walkthrough

[Start NexTick](../../README.md#quick-start) and open [Trading](http://localhost:5173/). Both
workspaces display market data. Neither sends orders to an exchange.

## Follow a market

The header shows the selected interval beside the trading pair. The miniature candle's body
spans the opening and latest prices. Its full height shows the range from low to high. The
percentage beside the price measures the change from the open. Moving the crosshair updates
the chart legend while the header stays on the latest candle.

[Desktop view](../media/screenshots/trading.png) ·
[Mobile view](../media/screenshots/trading-mobile.png)

The order book shows the most recent trade price or the midpoint if no trade has arrived.
In Market Trades, ▲ marks a buyer-initiated trade and ▼ a seller-initiated trade.

Use **Expand chart** to hide the two tables and **Restore layout** to bring them back. On a
phone, choose **Order Book** or **Market Trades** below the chart. The legend chevrons expand
candle and indicator details.

| Control                | What to look for                                                                                                               |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| **Symbol**             | Switch from BTCUSDT to ETHUSDT. The chart, order book and recent trades follow the same pair.                                  |
| **Interval**           | Select **3 minutes**. Each candle now covers three minutes. Trades and depth still update independently.                       |
| **Order Book**         | Switch between both sides, bids only and asks only. Change **Price grouping** to combine nearby levels.                        |
| **Chart**              | Move the crosshair to read open, high, low, close and volume. Use the arrow at the lower right to return to the latest candle. |
| **Indicator settings** | Adjust an overlay or add RSI or MACD in a separate pane. Choose **Save** to apply the settings.                                |

[Watch a market switch](../media/demos/switch-market.gif) ·
[Watch an RSI setup](../media/demos/indicators.gif)

## Trace a candle

On a phone, tap a stage to inspect it or choose **Show map** for the full graph.

Open [Pipeline](http://localhost:5173/pipeline) and choose **Candles**. The graph highlights the
path from Binance through the producer, Kafka, processor and API to the browser.

1. Select **Processor**. Check the number of processed trades, published candles and pending
   retries.
2. Select **Candles** in the Socket.IO inspector. Compare the event's `symbol` and `interval` with
   the toolbar selection. `is_final` indicates whether the candle has closed.
3. Choose **History** to inspect the last backfill. A completed job remains visible after the
   container exits.
4. Choose **All** to restore the full graph. **Edge labels** toggles the annotations.

[Watch route selection](../media/demos/pipeline-routes.gif) ·
[View all routes](../media/screenshots/pipeline.png)

## Check the connection

Hover over the status in the footer to see the WebSocket connection and the last REST API
health check. Move the pointer away or press Escape to close the details.

| Status           | Meaning                                                                  |
| ---------------- | ------------------------------------------------------------------------ |
| **Connected**    | The socket is connected and the last API health check succeeded.          |
| **Reconnecting** | The socket is retrying. The panel shows the API result separately.        |
| **Degraded**     | One service is offline.                                                  |
| **Offline**      | The socket is offline and the API health check failed.                    |

The footer shows **Connecting** during startup. Check the Pipeline monitor for recent events
and worker activity. A connection alone cannot confirm that prices are current.

## Read the counters

The three rate charts cover all configured symbols. The symbol and interval selectors change this
tab's subscriptions. A room can replay cached candles on join, so browser totals and Kafka totals
can differ.

| Signal              | Meaning                                                                                 |
| ------------------- | --------------------------------------------------------------------------------------- |
| Moving edge         | The monitor observed activity on that path within ten seconds.                          |
| Static edge         | The connection is part of the design. It may be idle or have no activity measurement.   |
| **No signal**       | The API has no usable worker report.                                                    |
| **Last known data** | The last poll failed. The monitor keeps the previous snapshot until a refresh succeeds. |

See [troubleshooting](setup.md#troubleshooting) if a panel stops updating.
