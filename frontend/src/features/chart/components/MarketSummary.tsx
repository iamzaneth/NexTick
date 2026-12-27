import type { FormattedCandle } from '../../../shared/market/candles';
import type { SocketConnectionStatus } from '../../../shared/services/socket';
import {
  formatCandleChange,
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
    <section className="market-strip" aria-label="Latest candle">
      <SymbolPicker
        className="symbol-select"
        label="Symbol"
        value={symbol}
        onChange={onSymbolChange}
      />
      <div
        className="quote-price"
        data-direction={direction}
        title={interval + ' candle close and change from open'}
      >
        <strong>{candle ? formatLastPrice(candle.close) : '—'}</strong>
        {candle && <span>{formatCandleChange(candle.open, candle.close)}</span>}
      </div>
      <dl className="candle-stats">
        <div>
          <dt>{interval} open</dt>
          <dd>{candle ? formatLastPrice(candle.open) : '—'}</dd>
        </div>
        <div>
          <dt>{interval} high</dt>
          <dd>{candle ? formatLastPrice(candle.high) : '—'}</dd>
        </div>
        <div>
          <dt>{interval} low</dt>
          <dd>{candle ? formatLastPrice(candle.low) : '—'}</dd>
        </div>
        <div>
          <dt>
            {interval} vol ({baseAsset})
          </dt>
          <dd>{candle ? formatQuantity(candle.volume) : '—'}</dd>
        </div>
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
