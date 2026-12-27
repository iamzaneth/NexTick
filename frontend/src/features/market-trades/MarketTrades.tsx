import { useEffect } from 'react';
import { useVisibleRows } from '../../shared/market/useVisibleRows';
import type { SocketConnectionStatus } from '../../shared/services/socket';
import { useMarketTrades } from './useMarketTrades';
import type { MarketTrade } from '../../shared/market/marketTrades';
import {
  STATUS_LABELS,
  formatCompactQuote,
  formatPrice,
  formatQuantity,
  getPriceStepOptions,
  splitTradingSymbol,
} from '../../shared/market/display';

interface MarketTradesProps {
  symbol: string;
  onReady?: () => void;
}

const TIME_FORMATTER = new Intl.DateTimeFormat('en-GB', {
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hour12: false,
});

export default function MarketTrades({ symbol, onReady }: MarketTradesProps) {
  const { ref, count } = useVisibleRows(25);
  const { trades, status } = useMarketTrades(symbol);
  const hasTrades = trades.length > 0;
  useEffect(() => {
    if (hasTrades) {
      onReady?.();
    }
  }, [hasTrades, onReady]);
  const { baseAsset, quoteAsset } = splitTradingSymbol(symbol);
  const priceStep = getPriceStepOptions(trades[0]?.price)[0];

  return (
    <section
      className="flex h-full min-h-0 flex-col bg-(--panel) text-(--ink)"
      aria-label={`${symbol} market trades`}
    >
      <header className="table-heading">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 7h17l-4-4m4 14H3l4 4M7 7h13m-4 4 4-4M7 13l-4 4" />
        </svg>
        <h2>Market Trades</h2>
      </header>

      <div className="grid h-8 shrink-0 grid-cols-[1fr_1fr_0.75fr] items-center gap-2 px-3 text-[11px] font-medium text-(--muted)">
        <span>Price ({quoteAsset})</span>
        <span className="text-right">Amount ({baseAsset})</span>
        <span className="text-right">Time</span>
      </div>

      <div ref={ref} className="min-h-0 flex-1 overflow-hidden">
        {trades.length > 0 ? (
          trades
            .slice(0, count)
            .map((trade, index) => (
              <TradeRow
                key={trade.id}
                trade={trade}
                priceStep={priceStep}
                isLatest={index === 0}
                quoteAsset={quoteAsset}
              />
            ))
        ) : (
          <TradesSkeleton label={getEmptyLabel(status)} />
        )}
      </div>
    </section>
  );
}

interface TradeRowProps {
  trade: MarketTrade;
  priceStep: number;
  isLatest: boolean;
  quoteAsset: string;
}

function TradeRow({ trade, priceStep, isLatest, quoteAsset }: TradeRowProps) {
  const isBuy = trade.side === 'buy';

  return (
    <div
      className={`group relative grid h-[25px] grid-cols-[1fr_1fr_0.75fr] items-center gap-2 px-3 text-xs leading-none transition-colors hover:bg-white/[0.035] ${
        isLatest ? (isBuy ? 'bg-(--up)/10' : 'bg-(--down)/10') : ''
      }`}
      title={`${isBuy ? 'Buyer' : 'Seller'} initiated · ${formatCompactQuote(trade.quoteQuantity)} ${quoteAsset}`}
    >
      <span
        className={`flex items-center gap-1 font-medium ${isBuy ? 'text-(--up)' : 'text-(--down)'}`}
      >
        <span className="text-[9px]" aria-hidden="true">
          {isBuy ? '▲' : '▼'}
        </span>
        <span className="sr-only">{isBuy ? 'Buy' : 'Sell'}</span>
        {formatPrice(trade.price, priceStep)}
      </span>
      <span className="text-right text-(--secondary)">{formatQuantity(trade.quantity)}</span>
      <span className="text-right text-(--muted)">{TIME_FORMATTER.format(trade.timestamp)}</span>
    </div>
  );
}

function TradesSkeleton({ label }: { label: string }) {
  return (
    <div className="relative h-full overflow-hidden">
      {SKELETON_ROW_WIDTHS.map(([priceWidth, amountWidth, timeWidth], index) => (
        <div
          key={index}
          className="grid h-[25px] animate-pulse grid-cols-[1fr_1fr_0.75fr] items-center gap-2 px-3"
        >
          <span className="h-1.5 rounded-full bg-(--line)/70" style={{ width: `${priceWidth}%` }} />
          <span
            className="ml-auto h-1.5 rounded-full bg-(--line)/60"
            style={{ width: `${amountWidth}%` }}
          />
          <span
            className="ml-auto h-1.5 rounded-full bg-(--line)/50"
            style={{ width: `${timeWidth}%` }}
          />
        </div>
      ))}
      <span className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-(--line) bg-(--panel)/90 px-2.5 py-1 text-[11px] text-(--secondary)">
        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-(--muted)" />
        {label}
      </span>
    </div>
  );
}

function getEmptyLabel(status: SocketConnectionStatus) {
  if (status !== 'live') {
    return STATUS_LABELS[status];
  }

  return 'Waiting for trades';
}

const SKELETON_ROW_WIDTHS = [
  [78, 62, 74],
  [90, 48, 68],
  [69, 75, 82],
  [84, 58, 71],
  [74, 82, 64],
  [91, 53, 78],
  [80, 69, 67],
  [72, 46, 84],
  [87, 71, 73],
  [76, 56, 80],
  [92, 79, 66],
  [68, 63, 76],
  [83, 51, 82],
  [73, 74, 69],
  [89, 58, 77],
  [77, 67, 71],
  [85, 49, 83],
  [70, 78, 65],
] as const;
