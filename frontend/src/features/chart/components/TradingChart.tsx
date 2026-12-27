import { useCallback, useState } from 'react';

import { useMarketData } from '../hooks/useMarketData';
import IndicatorLegend from '../indicators/components/IndicatorLegend';
import MarketSummary from './MarketSummary';
import ChartFilterBar from './ChartFilterBar';
import OhlcvTooltip from './OhlcvTooltip';
import ScrollToLatestButton from './ScrollToLatestButton';
import VisibleExtremaOverlay from './VisibleExtremaOverlay';
import { DEFAULT_INDICATOR_SETTINGS } from '../model/chartConstants';
import { useCompactLayout } from '../../../shared/useCompactLayout';
import type { FormattedCandle } from '../../../shared/market/candles';
import { useTradingChartSetup } from '../hooks/useTradingChartSetup';
import { useTradingChartState } from '../hooks/useTradingChartState';

const COLLAPSED_LEGEND_HEIGHT = 28;
const OHLCV_LEGEND_TOP = 4;
const LEGEND_VERTICAL_GAP = 4;

interface TradingChartProps {
  expanded: boolean;
  onToggleExpand: () => void;
  symbol: string;
  interval: string;
  initialHistory?: FormattedCandle[];
  onSymbolChange: (symbol: string) => void;
  onIntervalChange: (interval: string) => void;
}

export default function TradingChart({
  expanded,
  onToggleExpand,
  symbol,
  interval,
  initialHistory,
  onSymbolChange,
  onIntervalChange,
}: TradingChartProps) {
  const [ohlcvLegendHeight, setOhlcvLegendHeight] = useState(COLLAPSED_LEGEND_HEIGHT);
  const compact = useCompactLayout();
  const chartState = useTradingChartState();
  const {
    chartContainerRef,
    chartInstanceRef,
    candlestickSeriesRef,
    volumeSeriesRef,
    indicatorSeriesRef,
    volumeByTimeRef,
    latestCandleRef,
    candleHistoryRef,
    isChartReady,
    legendData,
    latestCandle,
    visiblePriceExtrema,
    marketDataVersion,
    indicatorSettings,
    chartIndicatorSettings,
    chartViewSettings,
    visibleIndicatorValues,
    hiddenIndicatorGroups,
    paneLayouts,
    indicatorSettingsWindow,
    setIsChartReady,
    setLegendData,
    setHoverIndicatorValues,
    setPaneLayouts,
    setVisiblePriceExtrema,
    setIndicatorSettingsWindow,
    handleIndicatorValuesChange,
    handleCandleHistoryChange,
    handleToggleIndicatorGroupVisibility,
    handleApplyIndicatorSettings,
    handleDismissIndicatorGroup,
    handleOpenIndicatorSettingsWindow,
    handleChartViewSettingsChange,
  } = chartState;
  const closeSettings = useCallback(
    () => setIndicatorSettingsWindow(null),
    [setIndicatorSettingsWindow],
  );

  useTradingChartSetup({
    chartContainerRef,
    chartInstanceRef,
    candlestickSeriesRef,
    volumeSeriesRef,
    indicatorSeriesRef,
    volumeByTimeRef,
    latestCandleRef,
    candleHistoryRef,
    indicatorSettings: chartIndicatorSettings,
    chartViewSettings,
    marketDataVersion,
    marketKey: symbol + ':' + interval,
    setIsChartReady,
    setLegendData,
    setHoverIndicatorValues,
    setPaneLayouts,
    setVisiblePriceExtrema,
    onChartViewSettingsChange: handleChartViewSettingsChange,
  });

  const status = useMarketData(
    chartInstanceRef,
    candlestickSeriesRef,
    volumeSeriesRef,
    symbol,
    interval,
    volumeByTimeRef,
    latestCandleRef,
    candleHistoryRef,
    indicatorSeriesRef,
    indicatorSettings,
    chartIndicatorSettings,
    handleIndicatorValuesChange,
    handleCandleHistoryChange,
    isChartReady,
    initialHistory,
  );

  return (
    <>
      <MarketSummary
        symbol={symbol}
        interval={interval}
        candle={latestCandle}
        status={status}
        onSymbolChange={onSymbolChange}
      />
      <section data-panel="chart" aria-label={symbol + ' chart'}>
        <ChartFilterBar
          interval={interval}
          onIntervalChange={onIntervalChange}
          onOpenIndicatorSettings={() => handleOpenIndicatorSettingsWindow(null)}
          expanded={expanded}
          onToggleExpand={onToggleExpand}
        />
        <div className="chart-viewport relative min-h-0 flex-1 overflow-hidden">
          {!latestCandle && (
            <div className="empty-chart" role="status">
              <svg
                viewBox="0 0 40 40"
                width="40"
                height="40"
                stroke="currentColor"
                fill="none"
                strokeWidth="2"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <path d="M8 9v5m0 12v5M5 14h6v12H5zM20 3v4m0 12v6M17 7h6v12h-6zM32 12v6m0 12v5M29 18h6v12h-6z" />
              </svg>
              <strong>Waiting for candles</strong>
              <span>
                {symbol} · {interval}
              </span>
            </div>
          )}
          {legendData && (
            <OhlcvTooltip
              key={compact ? 'compact' : 'wide'}
              defaultOpen={!compact}
              legendData={legendData}
              onHeightChange={setOhlcvLegendHeight}
            />
          )}

          <div ref={chartContainerRef} className="nextick-chart w-full h-full" />

          {visiblePriceExtrema && <VisibleExtremaOverlay extrema={visiblePriceExtrema} />}

          <IndicatorLegend
            settings={latestCandle ? indicatorSettings : []}
            allSettings={indicatorSettings}
            allDefaultSettings={DEFAULT_INDICATOR_SETTINGS}
            values={visibleIndicatorValues}
            hiddenGroups={hiddenIndicatorGroups}
            paneLayouts={paneLayouts}
            mainPaneTopOffset={OHLCV_LEGEND_TOP + ohlcvLegendHeight + LEGEND_VERTICAL_GAP}
            settingsWindow={indicatorSettingsWindow}
            onToggleGroupVisibility={handleToggleIndicatorGroupVisibility}
            onDismissGroup={handleDismissIndicatorGroup}
            onOpenSettingsWindow={handleOpenIndicatorSettingsWindow}
            onCloseSettingsWindow={closeSettings}
            onApplySettings={handleApplyIndicatorSettings}
          />

          {latestCandle && (
            <ScrollToLatestButton
              onClick={() => {
                const scale = chartInstanceRef.current?.timeScale();
                scale?.scrollToPosition(scale.options().rightOffset, false);
              }}
            />
          )}
        </div>
      </section>
    </>
  );
}
