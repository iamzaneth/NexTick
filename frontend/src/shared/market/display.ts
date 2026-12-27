import type { SocketConnectionStatus } from '../services/socket';

export const STATUS_LABELS: Record<SocketConnectionStatus, string> = {
  connecting: 'Connecting',
  live: 'Live',
  reconnecting: 'Reconnecting',
  offline: 'Offline',
};

const QUOTE_ASSETS = ['USDT', 'USDC', 'FDUSD', 'TUSD', 'BTC', 'ETH', 'BNB', 'EUR', 'TRY'];

export function splitTradingSymbol(symbol: string) {
  const normalizedSymbol = symbol.toUpperCase();
  const quoteAsset = QUOTE_ASSETS.find((asset) => normalizedSymbol.endsWith(asset)) ?? '';

  return {
    baseAsset: quoteAsset ? normalizedSymbol.slice(0, -quoteAsset.length) : normalizedSymbol,
    quoteAsset: quoteAsset || 'QUOTE',
  };
}

export function getPriceStepOptions(referencePrice: number | undefined): number[] {
  if (!referencePrice || referencePrice >= 10_000) {
    return [0.01, 0.1, 1, 10, 50, 100];
  }
  if (referencePrice >= 100) {
    return [0.01, 0.1, 1, 10];
  }
  if (referencePrice >= 1) {
    return [0.0001, 0.001, 0.01, 0.1];
  }
  if (referencePrice >= 0.01) {
    return [0.000001, 0.00001, 0.0001, 0.001];
  }

  return [0.00000001, 0.0000001, 0.000001, 0.00001];
}

export function getDecimalPlaces(value: number) {
  const valueString = value.toString();
  if (valueString.includes('e-')) {
    return Number(valueString.split('e-')[1]);
  }

  return valueString.split('.')[1]?.length ?? 0;
}

const priceFormats = new Map<number, Intl.NumberFormat>();

function fixedPrice(value: number, decimals: number) {
  let formatter = priceFormats.get(decimals);
  if (!formatter) {
    formatter = new Intl.NumberFormat('en-US', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals,
    });
    priceFormats.set(decimals, formatter);
  }
  return formatter.format(value);
}

export function formatPrice(value: number, priceStep: number) {
  return fixedPrice(value, getDecimalPlaces(priceStep));
}

export function formatLastPrice(value: number) {
  return fixedPrice(value, getMarketPriceDecimalPlaces(value));
}

export function formatSpread(value: number, referencePrice: number) {
  return fixedPrice(value, getMarketPriceDecimalPlaces(referencePrice));
}

export function formatCandleChange(open: number, close: number) {
  const change = ((close - open) / open) * 100;
  if (!Number.isFinite(change) || open <= 0) {
    return '—';
  }
  const decimals = change !== 0 && Math.abs(change) < 0.01 ? 6 : 2;
  return `${change > 0 ? '+' : ''}${change.toFixed(decimals)}%`;
}

export function formatSpreadPercent(value: number) {
  const absoluteValue = Math.abs(value);
  const decimalPlaces = absoluteValue > 0 && absoluteValue < 0.001 ? 6 : 3;

  return `${value.toFixed(decimalPlaces)}%`;
}

export function formatQuantity(value: number) {
  if (value >= 1_000) {
    return value.toLocaleString('en-US', { maximumFractionDigits: 2 });
  }
  if (value >= 1) {
    return value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  }

  return value.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 6 });
}

export function formatCompactQuote(value: number) {
  return new Intl.NumberFormat('en-US', {
    notation: value >= 1_000_000 ? 'compact' : 'standard',
    minimumFractionDigits: value < 1_000 ? 2 : 0,
    maximumFractionDigits: value < 1_000 ? 2 : 0,
  }).format(value);
}

function getMarketPriceDecimalPlaces(value: number) {
  return value >= 100 ? 2 : value >= 1 ? 4 : value >= 0.01 ? 6 : 8;
}

const INTERVAL_UNITS: Record<string, string> = {
  m: 'minute',
  h: 'hour',
  d: 'day',
  w: 'week',
  M: 'month',
};

export const formatIntervalLabel = (interval: string): string => {
  const match = interval.match(/^(\d+)([mhdwM])$/);

  if (!match) {
    return interval;
  }

  const [, rawValue, unitKey] = match;
  const value = Number(rawValue);
  const unit = INTERVAL_UNITS[unitKey];

  if (!unit || !Number.isFinite(value)) {
    return interval;
  }

  return `${value} ${unit}${value === 1 ? '' : 's'}`;
};
