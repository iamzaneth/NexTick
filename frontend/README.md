# NexTick frontend

The React client uses Lightweight Charts for trading and React Flow for pipeline monitoring. Both
views receive data from the [NestJS API](../backend/README.md).

[Project setup](../README.md#quick-start) · [Workspace walkthrough](../docs/guides/overview.md) ·
[Component tree](../docs/images/frontend-tree.svg)

## Appearance

Trading and Pipeline share the Midnight palette in [index.css](src/index.css). The header and
browser tab use the same [NexTick logo](public/logo.svg).

[Trading on desktop](../docs/media/screenshots/trading.png) ·
[Trading on mobile](../docs/media/screenshots/trading-mobile.png)

## Trading workspace

![BTC/USDT chart with the latest candle in the header, EMA overlays, volume and RSI (14)](../docs/media/screenshots/indicators.png)

[Changing the symbol](../docs/media/demos/switch-market.gif) updates the chart, order book and
recent trades together. The interval selector controls the chart and candle summary.
The default view shows EMA and volume MA.
You can also enable MA, RSI and MACD.

### Add RSI

Open **Indicator settings** beside the interval selector. Select **Sub-panel indicators**, check
**RSI**, then choose **Save**. Move the crosshair to compare the indicator with a candle.

![Enabling RSI under Sub-panel indicators, saving the settings and inspecting RSI with the crosshair](../docs/media/demos/indicators.gif)

## Data and state

| Behavior        | Implementation                                                                                                                                                                                                      |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Page selection  | [App.tsx](src/app/App.tsx) selects `/`, `/pipeline`, `/terms` or `/privacy`. Trading and Pipeline load on demand.                                                                                                   |
| Chart history   | [useMarketData](src/features/chart/hooks/useMarketData.ts) subscribes to updates, joins the candle room and requests up to 2,000 candles. It merges responses by timestamp.                                         |
| Recovery        | A reconnect triggers a history refresh. Failed or empty history and recent gaps can trigger retries after 1, 2.5, 5 and 10 seconds.                                                                                 |
| Live panels     | [Order Book](src/features/order-book/) and [Market Trades](src/features/market-trades/) share the [Socket.IO client](src/shared/services/socket.ts). It counts active subscriptions and rejoins rooms on reconnect. |
| Monitor         | [Pipeline](src/features/pipeline/) polls `/pipeline` while visible and displays events from this tab's subscriptions.                                                                                               |
| Browser storage | `sessionStorage` keeps chart settings, zoom and pane sizes. `localStorage` keeps trade and depth data for up to five minutes per symbol.                                                                            |

## Development

Run from `frontend/` after configuring the
[root environment](../docs/guides/setup.md#configuration).

```sh
npm ci
npm run dev
```

[Vite](vite.config.ts) reads `BACKEND_URL`, `TRADING_SYMBOLS` and `CANDLE_INTERVALS` from the root
environment at startup. Restart Vite or rebuild after editing them.

Run `npm run check` for formatting, lint, [Node tests](tests/) and a production build. The tests
cover market formatting and polling recovery. Use the
[manual checks](../docs/guides/setup.md#verification) for chart and socket behavior.
