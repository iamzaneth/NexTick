import type { FormattedCandle } from '../../../shared/market/candles';
import type { SocketConnectionStatus } from '../../../shared/services/socket';
import {
  formatCandleChange,
  formatIntervalLabel,
  formatLastPrice,
  formatQuantity,
  splitTradingSymbol,
  STATUS_LABELS,
} from '../../../shared/market/display';
import { SymbolPicker } from '../../../shared/market/MarketPickers';

interface MarketSummaryProps {
  symbol: string;
  interval: string;
  candle: FormattedCandle | null;
  status: SocketConnectionStatus;
  onSymbolChange: (symbol: string) => void;
}

function MiniCandle({ candle }: { candle: FormattedCandle }) {
  const { high, low, open, close } = candle;
  const range = high - low;
  const scale = range > 0 ? 40 / range : 0;
  // Keep a doji visible, even when it sits at the top or bottom of the wick.
  const height = Math.min(40, Math.max(2, Math.abs(close - open) * scale));
  const center = range > 0 ? (high - (open + close) / 2) * scale : 20;
  const y = Math.max(0, Math.min(40 - height, center - height / 2));

  return (
    <svg className="mini-candle" viewBox="0 0 14 40" aria-hidden="true">
      {range > 0 && <path d="M7 1v38" />}
      <rect y={y} width="14" height={height} rx="1.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

export default function MarketSummary({
  symbol,
  interval,
  candle,
  status,
  onSymbolChange,
}: MarketSummaryProps) {
  const { baseAsset } = splitTradingSymbol(symbol);
  const direction =
    !candle || candle.open === candle.close ? 'flat' : candle.close > candle.open ? 'up' : 'down';

  return (
    <section className="market-strip" aria-label="Latest candle" data-direction={direction}>
      <div className="market-pair">
        <SymbolPicker
          className="symbol-select"
          label="Symbol"
          value={symbol}
          onChange={onSymbolChange}
        />
        <span className="candle-interval" title={formatIntervalLabel(interval)}>
          {interval}
        </span>
      </div>
      <div className="quote-price" title={interval + ' candle close and change from open'}>
        <strong>{candle ? formatLastPrice(candle.close) : '—'}</strong>
        {candle && <span>{formatCandleChange(candle.open, candle.close)}</span>}
      </div>
      <div className="candle-summary">
        {candle && <MiniCandle candle={candle} />}
        <dl className="candle-stats">
          <div>
            <dt>Open</dt>
            <dd>{candle ? formatLastPrice(candle.open) : '—'}</dd>
          </div>
          <div>
            <dt>High</dt>
            <dd>{candle ? formatLastPrice(candle.high) : '—'}</dd>
          </div>
          <div>
            <dt>Low</dt>
            <dd>{candle ? formatLastPrice(candle.low) : '—'}</dd>
          </div>
        </dl>
      </div>
      <dl className="candle-volume">
        <dt>Volume</dt>
        <dd>
          {candle ? formatQuantity(candle.volume) : '—'} <small>{baseAsset}</small>
        </dd>
      </dl>
      <span className="connection" data-status={status} title="Socket.IO connection">
        <span>
          <span className="hidden sm:inline">Socket </span>
          {STATUS_LABELS[status]}
        </span>
      </span>
    </section>
  );
}
