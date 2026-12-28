import assert from 'node:assert/strict';
import test from 'node:test';
import {
  mergeCandleHistories,
  mergeRealtimeCandle,
} from '../src/features/chart/model/candleHistory.ts';

const candle = (time) => ({ time, open: 10, high: 12, low: 8, close: 11, volume: 123 });

test('a full socket replay matching REST history needs no chart updates', () => {
  const history = Array.from({ length: 2000 }, (_, i) => candle((i + 1) * 60));
  for (const replay of history.slice(-500)) {
    assert.equal(mergeRealtimeCandle(history, { ...replay }), null);
  }
});

test('a change to any OHLCV field is applied even when the timestamp matches', () => {
  const history = [candle(60), candle(120)];
  for (const field of ['open', 'high', 'low', 'close', 'volume']) {
    const update = { ...history[1], [field]: history[1][field] + 1 };
    const result = mergeRealtimeCandle(history, update);
    assert.deepEqual(result.history, [candle(60), update]);
    assert.equal(result.requiresFullSeriesSync, false);
  }
  assert.deepEqual(history, [candle(60), candle(120)]);
});

test('a late correction or missing bar resyncs the chart, a new bar appends', () => {
  const history = mergeCandleHistories([candle(180)], [candle(60), candle(180)]);
  const correction = { ...candle(60), volume: 130 };
  const corrected = mergeRealtimeCandle(history, correction);
  assert.equal(corrected.requiresFullSeriesSync, true);
  const repaired = mergeRealtimeCandle(corrected.history, candle(120));
  assert.equal(repaired.requiresFullSeriesSync, true);
  assert.deepEqual(repaired.history, [correction, candle(120), candle(180)]);
  const appended = mergeRealtimeCandle(repaired.history, candle(240));
  assert.equal(appended.requiresFullSeriesSync, false);
  assert.deepEqual(appended.history.at(-1), candle(240));
});
