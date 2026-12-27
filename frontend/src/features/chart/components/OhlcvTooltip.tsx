import { useLayoutEffect, useRef, useState } from 'react';

import { formatLastPrice, formatCandleChange } from '../../../shared/market/display';
import { formatChartValue, formatOhlcvLegendTime } from '../../../shared/market/candles';
import type { LegendData } from '../model/chartTypes';

const COLLAPSED_TOOLTIP_HEIGHT = 28;
const OHLCV_UP_COLOR = 'var(--up)';
const OHLCV_DOWN_COLOR = 'var(--down)';

interface OhlcvTooltipProps {
  defaultOpen: boolean;
  legendData: LegendData;
  onHeightChange?: (height: number) => void;
}

export default function OhlcvTooltip({
  defaultOpen,
  legendData,
  onHeightChange,
}: OhlcvTooltipProps) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const [reservesExpandedHeight, setReservesExpandedHeight] = useState(defaultOpen);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const candleColor = legendData.close >= legendData.open ? OHLCV_UP_COLOR : OHLCV_DOWN_COLOR;
  const rangePercent = calculatePercent(legendData.high - legendData.low, legendData.open);

  useLayoutEffect(() => {
    const tooltip = tooltipRef.current;
    if (!tooltip || !onHeightChange) {
      return;
    }

    const reportHeight = () =>
      onHeightChange(
        reservesExpandedHeight ? tooltip.getBoundingClientRect().height : COLLAPSED_TOOLTIP_HEIGHT,
      );
    const resizeObserver = new ResizeObserver(reportHeight);

    resizeObserver.observe(tooltip);
    reportHeight();

    return () => resizeObserver.disconnect();
  }, [onHeightChange, reservesExpandedHeight]);

  const handleToggle = () => {
    if (isOpen) {
      setIsOpen(false);
      return;
    }

    setReservesExpandedHeight(true);
    setIsOpen(true);
  };

  return (
    <div
      ref={tooltipRef}
      className="chart-legend-main pointer-events-none absolute left-1 right-20 top-1 z-20 flex items-start"
      style={{ containerType: 'inline-size' }}
    >
      <button
        type="button"
        onClick={handleToggle}
        aria-expanded={isOpen}
        className="chart-legend-toggle"
        title={isOpen ? 'Hide candle info' : 'Show candle info'}
      >
        <ChevronIcon isOpen={isOpen} />
      </button>

      <div
        inert={!isOpen}
        className={`min-w-0 overflow-hidden transition-[max-width] duration-200 ease-out ${
          isOpen ? 'max-w-[min(1100px,calc(100%-28px))]' : 'max-w-0'
        }`}
        onTransitionEnd={(event) => {
          if (event.propertyName === 'max-width' && !isOpen) {
            setReservesExpandedHeight(false);
          }
        }}
      >
        <div className="w-[min(1100px,calc(100cqw-28px))] pl-1">
          <div className="chart-legend-box flex-wrap gap-x-2 px-1.5 text-xs font-medium leading-5">
            <span className="whitespace-nowrap text-(--secondary)">
              {formatOhlcvLegendTime(legendData.time)}
            </span>
            <OhlcvLegendValue
              label="O"
              value={formatLastPrice(legendData.open)}
              color={candleColor}
            />
            <OhlcvLegendValue
              label="H"
              value={formatLastPrice(legendData.high)}
              color={candleColor}
            />
            <OhlcvLegendValue
              label="L"
              value={formatLastPrice(legendData.low)}
              color={candleColor}
            />
            <OhlcvLegendValue
              label="C"
              value={formatLastPrice(legendData.close)}
              color={candleColor}
            />
            <OhlcvLegendValue
              label="Vol"
              value={formatChartValue(legendData.volume)}
              color={candleColor}
            />
            <OhlcvLegendValue
              label="Δ"
              value={formatCandleChange(legendData.open, legendData.close)}
              color={candleColor}
            />
            <OhlcvLegendValue
              label="Range"
              value={formatPercent(rangePercent)}
              color={candleColor}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

function ChevronIcon({ isOpen }: { isOpen: boolean }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      className={`h-4 w-4 transition-transform duration-300 ease-out ${
        isOpen ? 'rotate-0' : '-rotate-90'
      }`}
      viewBox="0 0 20 20"
      fill="currentColor"
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        d="M5.23 7.21a.75.75 0 011.06.02L10 11.17l3.71-3.94a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
        clipRule="evenodd"
      />
    </svg>
  );
}

function OhlcvLegendValue({
  label,
  value,
  color,
}: {
  label: string;
  value: string;
  color: string;
}) {
  return (
    <span className="inline-flex whitespace-nowrap">
      <span className="text-(--muted)">{label}</span>
      <span className="ml-1 font-semibold" style={{ color }}>
        {value}
      </span>
    </span>
  );
}

function calculatePercent(value: number, base: number): number {
  if (!Number.isFinite(value) || !Number.isFinite(base) || base === 0) {
    return 0;
  }
  return (value / base) * 100;
}

function formatPercent(value: number): string {
  if (!Number.isFinite(value)) {
    return '0.00%';
  }
  return `${value.toFixed(2)}%`;
}
