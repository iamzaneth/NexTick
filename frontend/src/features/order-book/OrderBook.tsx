import { useEffect, useMemo, useState } from 'react';

import Dropdown from '../../shared/Dropdown';
import { useVisibleRows } from '../../shared/market/useVisibleRows';
import { useOrderBook } from './useOrderBook';
import type { OrderBookLevel, OrderBookView } from '../../shared/market/orderBook';
import { buildDisplayLevels } from './displayLevels';
import {
  STATUS_LABELS,
  formatCompactQuote,
  formatLastPrice,
  formatPrice,
  formatQuantity,
  formatSpread,
  formatSpreadPercent,
  getDecimalPlaces,
  getPriceStepOptions,
  splitTradingSymbol,
} from '../../shared/market/display';

interface OrderBookProps {
  symbol: string;
  onReady?: () => void;
  visibleLevels?: number;
}

export default function OrderBook({ symbol, onReady, visibleLevels = 12 }: OrderBookProps) {
  const { snapshot, lastTrade, status } = useOrderBook(symbol);
  const hasSnapshot = snapshot !== null;
  useEffect(() => {
    if (hasSnapshot) {
      onReady?.();
    }
  }, [hasSnapshot, onReady]);
  const [view, setView] = useState<OrderBookView>('both');
  const referencePrice = lastTrade?.price ?? snapshot?.asks[0]?.price ?? snapshot?.bids[0]?.price;
  const priceStepOptions = useMemo(() => getPriceStepOptions(referencePrice), [referencePrice]);
  const [priceStepIndex, setPriceStepIndex] = useState(0);
  const priceStep = priceStepOptions[priceStepIndex] ?? priceStepOptions[0];
  const { baseAsset, quoteAsset } = splitTradingSymbol(symbol);

  const asks = useMemo(
    () => buildDisplayLevels(snapshot?.asks ?? [], 'asks', priceStep, visibleLevels),
    [priceStep, snapshot?.asks, visibleLevels],
  );
  const bids = useMemo(
    () => buildDisplayLevels(snapshot?.bids ?? [], 'bids', priceStep, visibleLevels),
    [priceStep, snapshot?.bids, visibleLevels],
  );

  const bestAsk =
    snapshot?.asks.reduce<number | null>(
      (best, level) => (best === null || level.price < best ? level.price : best),
      null,
    ) ?? null;
  const bestBid =
    snapshot?.bids.reduce<number | null>(
      (best, level) => (best === null || level.price > best ? level.price : best),
      null,
    ) ?? null;
  const midpoint = bestAsk !== null && bestBid !== null ? (bestAsk + bestBid) / 2 : null;
  const displayPrice = lastTrade?.price ?? midpoint;
  const spread = bestAsk !== null && bestBid !== null ? bestAsk - bestBid : null;
  const spreadPercent = spread !== null && midpoint ? (spread / midpoint) * 100 : null;
  const totalBidLiquidity =
    snapshot?.bids.reduce((total, level) => total + level.price * level.quantity, 0) ?? 0;
  const totalAskLiquidity =
    snapshot?.asks.reduce((total, level) => total + level.price * level.quantity, 0) ?? 0;
  const totalLiquidity = totalBidLiquidity + totalAskLiquidity;
  const buyRatio = totalLiquidity > 0 ? (totalBidLiquidity / totalLiquidity) * 100 : null;

  return (
    <section
      className="flex h-full min-h-0 flex-col bg-(--panel) text-(--ink)"
      aria-label={`${symbol} order book`}
    >
      <header className="table-heading">
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 5h3m4 0h11M3 12h3m4 0h8M3 19h3m4 0h6" />
        </svg>
        <h2>Order Book</h2>
      </header>

      <div className="flex h-11 shrink-0 items-center justify-between border-b border-(--line) px-3">
        <div className="flex items-center gap-1" role="group" aria-label="Order book view">
          <ViewButton view="both" activeView={view} onChange={setView} />
          <ViewButton view="bids" activeView={view} onChange={setView} />
          <ViewButton view="asks" activeView={view} onChange={setView} />
        </div>

        <Dropdown
          className="price-grouping"
          align="end"
          label="Price grouping"
          title="Price grouping"
          value={priceStepIndex}
          onChange={setPriceStepIndex}
          options={priceStepOptions.map((step, index) => ({
            value: index,
            label: step.toFixed(getDecimalPlaces(step)),
          }))}
        />
      </div>

      <div className="grid h-8 shrink-0 grid-cols-[1fr_1fr_0.9fr] items-center gap-2 px-3 text-[11px] font-medium text-(--muted)">
        <span>Price ({quoteAsset})</span>
        <span className="text-right">Amount ({baseAsset})</span>
        <span className="text-right">Sum ({quoteAsset})</span>
      </div>

      <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {(view === 'both' || view === 'asks') && (
          <OrderBookSide
            levels={asks}
            side="asks"
            priceStep={priceStep}
            alignToBottom
            emptyLabel={status === 'live' ? 'Waiting for asks' : STATUS_LABELS[status]}
          />
        )}

        {view === 'both' && (
          <MarketPrice
            price={displayPrice}
            direction={lastTrade?.direction ?? 'up'}
            spread={spread}
            spreadPercent={spreadPercent}
          />
        )}

        {(view === 'both' || view === 'bids') && (
          <OrderBookSide
            levels={bids}
            side="bids"
            priceStep={priceStep}
            emptyLabel={status === 'live' ? 'Waiting for bids' : STATUS_LABELS[status]}
          />
        )}
      </div>

      <OrderBookBalance buyRatio={buyRatio} />
    </section>
  );
}

interface OrderBookSideProps {
  levels: OrderBookLevel[];
  side: 'asks' | 'bids';
  priceStep: number;
  alignToBottom?: boolean;
  emptyLabel: string;
}

function OrderBookSide({
  levels,
  side,
  priceStep,
  alignToBottom = false,
  emptyLabel,
}: OrderBookSideProps) {
  const { ref, count } = useVisibleRows(20);
  const rows = alignToBottom
    ? levels.slice(Math.max(0, levels.length - count))
    : levels.slice(0, count);

  if (levels.length === 0) {
    return (
      <div
        ref={ref}
        className={`relative flex min-h-0 flex-1 flex-col overflow-hidden ${alignToBottom ? 'justify-end' : 'justify-start'}`}
      >
        {SKELETON_ROW_WIDTHS.map(([priceWidth, sizeWidth, totalWidth], index) => (
          <div
            key={index}
            className="grid min-h-5 max-h-7 flex-1 animate-pulse grid-cols-[1fr_1fr_0.9fr] items-center gap-2 px-3"
          >
            <span
              className="h-1.5 rounded-full bg-(--line)/70"
              style={{ width: `${priceWidth}%` }}
            />
            <span
              className="ml-auto h-1.5 rounded-full bg-(--line)/60"
              style={{ width: `${sizeWidth}%` }}
            />
            <span
              className="ml-auto h-1.5 rounded-full bg-(--line)/50"
              style={{ width: `${totalWidth}%` }}
            />
          </div>
        ))}
        <span className="absolute left-1/2 top-1/2 flex -translate-x-1/2 -translate-y-1/2 items-center gap-2 whitespace-nowrap rounded-full border border-(--line) bg-(--panel)/90 px-2.5 py-1 text-[11px] text-(--secondary)">
          <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-(--muted)" />
          {emptyLabel}
        </span>
      </div>
    );
  }

  return (
    <div
      ref={ref}
      className={`flex min-h-0 flex-1 flex-col overflow-hidden ${alignToBottom ? 'justify-end' : 'justify-start'}`}
    >
      {rows.map((level) => (
        <div
          key={level.price}
          className="group relative grid min-h-5 max-h-8 flex-1 grid-cols-[1fr_1fr_0.9fr] items-center gap-2 overflow-hidden px-3 text-xs leading-none transition-colors hover:bg-white/[0.035]"
        >
          <span
            className={`pointer-events-none absolute inset-y-[1px] right-0 transition-[width] duration-150 ${
              side === 'asks' ? 'bg-(--down)/12' : 'bg-(--up)/12'
            }`}
            style={{ width: `${Math.max(2, level.depthPercent)}%` }}
          />
          <span
            className={`relative font-medium ${side === 'asks' ? 'text-(--down)' : 'text-(--up)'}`}
          >
            {formatPrice(level.price, priceStep)}
          </span>
          <span className="relative text-right text-(--secondary)">
            {formatQuantity(level.quantity)}
          </span>
          <span className="relative text-right text-(--muted)">
            {formatCompactQuote(level.cumulativeQuote)}
          </span>
        </div>
      ))}
    </div>
  );
}

const SKELETON_ROW_WIDTHS = [
  [72, 58, 67],
  [86, 74, 54],
  [64, 48, 81],
  [79, 63, 70],
  [70, 82, 58],
  [89, 55, 76],
  [75, 68, 62],
  [82, 46, 84],
] as const;

interface MarketPriceProps {
  price: number | null;
  direction: 'up' | 'down';
  spread: number | null;
  spreadPercent: number | null;
}

function MarketPrice({ price, direction, spread, spreadPercent }: MarketPriceProps) {
  return (
    <div className="flex h-[50px] shrink-0 items-center justify-between border-y border-(--line) bg-(--raised) px-3">
      <p
        className={`flex min-w-0 items-center gap-1.5 truncate text-[17px] font-semibold tracking-tight ${
          price === null ? 'text-(--muted)' : direction === 'up' ? 'text-(--up)' : 'text-(--down)'
        }`}
      >
        <span>{price === null ? '—' : formatLastPrice(price)}</span>
        {price !== null && <VerticalArrowIcon direction={direction} />}
      </p>

      <div className="text-right">
        <p className="text-[11px] font-medium text-(--secondary)">
          {spread === null || price === null ? '—' : formatSpread(spread, price)}
        </p>
        <p className="text-[11px] text-(--muted)">
          Spread {spreadPercent === null ? '—' : formatSpreadPercent(spreadPercent)}
        </p>
      </div>
    </div>
  );
}

function OrderBookBalance({ buyRatio }: { buyRatio: number | null }) {
  if (buyRatio === null) {
    return (
      <footer className="flex h-11 shrink-0 items-center justify-between border-t border-(--line) px-3 text-xs text-(--muted)">
        <span>Buy —</span>
        <span>Sell —</span>
      </footer>
    );
  }
  const normalizedBuyRatio = Math.min(100, Math.max(0, buyRatio));

  return (
    <footer
      className="h-11 shrink-0 border-t border-(--line) px-3 pt-2"
      title="Buy and sell liquidity across the top 20 order-book levels"
    >
      <div className="mb-1 flex items-center justify-between text-[11px] font-semibold">
        <span className="text-(--up)">Buy {normalizedBuyRatio.toFixed(0)}%</span>
        <span className="text-(--down)">Sell {(100 - normalizedBuyRatio).toFixed(0)}%</span>
      </div>
      <div className="flex h-1 overflow-hidden rounded-full bg-(--line)">
        <span
          className="bg-(--up) transition-[width] duration-300"
          style={{ width: `${normalizedBuyRatio}%` }}
        />
        <span className="flex-1 bg-(--down)" />
      </div>
    </footer>
  );
}

interface ViewButtonProps {
  view: OrderBookView;
  activeView: OrderBookView;
  onChange: (view: OrderBookView) => void;
}

function ViewButton({ view, activeView, onChange }: ViewButtonProps) {
  const labels: Record<OrderBookView, string> = {
    both: 'Show bids and asks',
    bids: 'Show bids only',
    asks: 'Show asks only',
  };

  return (
    <button
      type="button"
      onClick={() => onChange(view)}
      className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors ${
        activeView === view
          ? 'bg-(--selected) text-(--accent)'
          : 'text-(--muted) hover:bg-(--raised) hover:text-(--ink)'
      }`}
      aria-label={labels[view]}
      title={labels[view]}
      aria-pressed={activeView === view}
    >
      <BookViewIcon view={view} />
    </button>
  );
}

function BookViewIcon({ view }: { view: OrderBookView }) {
  return (
    <svg className="h-4 w-4" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      {[2, 5.5, 9, 12.5].map((y, index) => {
        const isAsk = view === 'asks' || (view === 'both' && index < 2);

        return (
          <g key={y}>
            <rect
              x="1.5"
              y={y}
              width="3"
              height="1.5"
              rx="0.5"
              fill={isAsk ? 'var(--down)' : 'var(--up)'}
            />
            <rect
              x="5.5"
              y={y}
              width={index % 2 === 0 ? 8.5 : 6.5}
              height="1.5"
              rx="0.5"
              fill="currentColor"
            />
          </g>
        );
      })}
    </svg>
  );
}

function VerticalArrowIcon({ direction }: { direction: 'up' | 'down' }) {
  return (
    <svg
      className={`h-3.5 w-3.5 shrink-0 ${direction === 'down' ? 'rotate-180' : ''}`}
      viewBox="0 0 14 14"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M7 11V3M3.8 6.2 7 3l3.2 3.2"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
