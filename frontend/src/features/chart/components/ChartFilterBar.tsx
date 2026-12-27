import { formatIntervalLabel } from '../../../shared/market/display';
import { IntervalPicker } from '../../../shared/market/MarketPickers';
import { SUPPORTED_INTERVALS } from '../../../shared/market/markets';

interface ChartFilterBarProps {
  interval: string;
  onIntervalChange: (interval: string) => void;
  onOpenIndicatorSettings: () => void;
  expanded: boolean;
  onToggleExpand: () => void;
}

const shortcuts = ['1m', '3m', '5m', '15m', '1h', '4h', '1d'].filter((item) =>
  SUPPORTED_INTERVALS.includes(item),
);

export default function ChartFilterBar({
  interval,
  onIntervalChange,
  onOpenIndicatorSettings,
  expanded,
  onToggleExpand,
}: ChartFilterBarProps) {
  return (
    <div className="chart-tools">
      <div className="intervals" role="group" aria-label="Quick intervals">
        {shortcuts.map((item) => (
          <button
            key={item}
            title={formatIntervalLabel(item)}
            aria-pressed={item === interval}
            onClick={() => onIntervalChange(item)}
          >
            {item}
          </button>
        ))}
      </div>
      <IntervalPicker
        className={
          shortcuts.includes(interval) ? 'interval-picker interval-shortcut' : 'interval-picker'
        }
        label="Interval"
        value={interval}
        onChange={onIntervalChange}
      />
      <button
        className="indicator-button"
        aria-label="Indicator settings"
        title="Indicator settings"
        onClick={onOpenIndicatorSettings}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M3 4v16h18M6 15l4-5 4 3 6-8M16 5h4v4" />
        </svg>
        <span>Indicators</span>
      </button>
      <button
        className="chart-expand"
        onClick={onToggleExpand}
        title={expanded ? 'Restore layout' : 'Expand chart'}
        aria-pressed={expanded}
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d={
              expanded
                ? 'M9 3v6H3m12-6v6h6M9 21v-6H3m12 6v-6h6'
                : 'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6'
            }
          />
        </svg>
      </button>
    </div>
  );
}
