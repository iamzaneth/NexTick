import type { IndicatorSetting } from './chartTypes';

export const DEFAULT_INDICATOR_SETTINGS: IndicatorSetting[] = [
  {
    id: 'ema-7',
    group: 'ema',
    label: 'EMA',
    visible: true,
    period: 7,
    source: 'close',
    lineWidth: 1,
    color: '#ffc75a',
  },
  {
    id: 'ema-25',
    group: 'ema',
    label: 'EMA',
    visible: true,
    period: 25,
    source: 'close',
    lineWidth: 1,
    color: '#c397ff',
  },
  {
    id: 'ema-99',
    group: 'ema',
    label: 'EMA',
    visible: true,
    period: 99,
    source: 'close',
    lineWidth: 1,
    color: '#61b4ff',
  },
  {
    id: 'ma-7',
    group: 'ma',
    label: 'MA',
    visible: true,
    period: 7,
    source: 'close',
    lineWidth: 1,
    color: '#22c55e',
  },
  {
    id: 'ma-25',
    group: 'ma',
    label: 'MA',
    visible: true,
    period: 25,
    source: 'close',
    lineWidth: 1,
    color: '#fb923c',
  },
  {
    id: 'ma-99',
    group: 'ma',
    label: 'MA',
    visible: true,
    period: 99,
    source: 'close',
    lineWidth: 1,
    color: '#c084fc',
  },
  {
    id: 'volume-ma-20',
    group: 'volume-ma',
    label: 'Vol MA',
    visible: true,
    period: 20,
    source: 'close',
    lineWidth: 1,
    color: '#f59e0b',
  },
  {
    id: 'rsi-14',
    group: 'rsi',
    label: 'RSI',
    visible: false,
    period: 14,
    source: 'close',
    lineWidth: 1,
    color: '#a78bfa',
  },
  {
    id: 'macd',
    group: 'macd',
    label: 'MACD',
    visible: false,
    fastPeriod: 12,
    slowPeriod: 26,
    signalPeriod: 9,
    source: 'close',
    lineWidth: 1,
    macdColor: '#38bdf8',
    signalColor: '#f97316',
  },
];

export const MAIN_CHART_DEFAULT_STRETCH_FACTOR = 70;
export const VOLUME_CHART_DEFAULT_STRETCH_FACTOR = 30;

export const CHART_UP_COLOR = '#21bd98';
export const CHART_DOWN_COLOR = '#fa5e76';
export const CHART_DEFAULT_BAR_SPACING = 12;
export const CHART_MIN_BAR_SPACING = 4;
export const CHART_MAX_BAR_SPACING = 80;
