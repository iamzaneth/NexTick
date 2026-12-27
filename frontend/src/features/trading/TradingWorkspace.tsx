import { Fragment, useState } from 'react';
import { splitTradingSymbol } from '../../shared/market/display';
import TradingChart from '../chart/components/TradingChart';
import MarketTrades from '../market-trades/MarketTrades';
import OrderBook from '../order-book/OrderBook';
import { useMarketSelection } from './useMarketSelection';
import './trading.css';

export default function TradingWorkspace() {
  const { current, target, failed, selectSymbol, selectInterval, onBookReady, onTradesReady } =
    useMarketSelection();
  const symbols = [current.symbol];
  if (target && target.symbol !== current.symbol) {
    symbols.push(target.symbol);
  }
  const notice = target ?? failed;
  const [table, setTable] = useState('order-book');
  const [expanded, setExpanded] = useState(false);

  return (
    <div
      className="trading-workspace"
      data-workspace="trading"
      data-table={table}
      data-expanded={expanded}
    >
      <TradingChart
        symbol={current.symbol}
        interval={current.interval}
        initialHistory={current.history}
        onSymbolChange={selectSymbol}
        onIntervalChange={selectInterval}
        expanded={expanded}
        onToggleExpand={() => setExpanded(!expanded)}
      />
      {notice && (
        <MarketNotice symbol={notice.symbol} interval={notice.interval} failed={!!failed} />
      )}
      <div className="table-switch" role="group" aria-label="Market data">
        <button aria-pressed={table === 'order-book'} onClick={() => setTable('order-book')}>
          Order Book
        </button>
        <button aria-pressed={table === 'market-trades'} onClick={() => setTable('market-trades')}>
          Market Trades
        </button>
      </div>
      {symbols.map((symbol) => {
        const preparing = symbol !== current.symbol;
        return (
          <Fragment key={symbol}>
            <aside data-panel="order-book" inert={preparing}>
              <OrderBook symbol={symbol} onReady={preparing ? onBookReady : undefined} />
            </aside>
            <aside data-panel="market-trades" inert={preparing}>
              <MarketTrades symbol={symbol} onReady={preparing ? onTradesReady : undefined} />
            </aside>
          </Fragment>
        );
      })}
    </div>
  );
}

function MarketNotice({
  symbol,
  interval,
  failed,
}: {
  symbol: string;
  interval: string;
  failed: boolean;
}) {
  const { baseAsset, quoteAsset } = splitTradingSymbol(symbol);
  return (
    <div className="market-notice" role="status" data-failed={failed}>
      {failed ? 'Couldn’t load' : 'Loading'} {baseAsset}/{quoteAsset} · {interval}
    </div>
  );
}
