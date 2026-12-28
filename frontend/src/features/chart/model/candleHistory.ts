import type { FormattedCandle } from '../../../shared/market/candles';

type RealtimeMergeResult = {
  history: FormattedCandle[];
  requiresFullSeriesSync: boolean;
};

const findCandleInsertIndex = (history: FormattedCandle[], time: number) => {
  let low = 0;
  let high = history.length;

  while (low < high) {
    const middle = Math.floor((low + high) / 2);

    if (history[middle].time < time) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }

  return low;
};

export const mergeRealtimeCandle = (
  history: FormattedCandle[],
  candle: FormattedCandle,
): RealtimeMergeResult | null => {
  const insertIndex = findCandleInsertIndex(history, candle.time);
  const existingCandle = history[insertIndex];

  if (existingCandle?.time === candle.time) {
    // Joining a room replays up to 500 candles, often already included in REST history.
    if (
      existingCandle.open === candle.open &&
      existingCandle.high === candle.high &&
      existingCandle.low === candle.low &&
      existingCandle.close === candle.close &&
      existingCandle.volume === candle.volume
    ) {
      return null;
    }

    return {
      history: [...history.slice(0, insertIndex), candle, ...history.slice(insertIndex + 1)],
      requiresFullSeriesSync: insertIndex !== history.length - 1,
    };
  }

  return {
    history: [...history.slice(0, insertIndex), candle, ...history.slice(insertIndex)],
    requiresFullSeriesSync: insertIndex !== history.length,
  };
};

export const mergeCandleHistories = (
  currentHistory: FormattedCandle[],
  incomingHistory: FormattedCandle[],
) => {
  const candlesByTime = new Map<number, FormattedCandle>();

  currentHistory.forEach((candle) => {
    candlesByTime.set(candle.time, candle);
  });
  incomingHistory.forEach((candle) => {
    candlesByTime.set(candle.time, candle);
  });

  return [...candlesByTime.values()].sort((left, right) => left.time - right.time);
};
