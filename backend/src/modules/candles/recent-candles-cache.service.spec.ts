import { RecentCandlesCacheService } from './recent-candles-cache.service';

describe('recent candle history', () => {
  const candle = {
    symbol: 'btcusdt',
    interval: '1m',
    timestamp: '2026-01-01T00:00:00.000Z',
    open: 10,
    high: 12,
    low: 9,
    close: 11,
    volume: 4,
  };

  it('keeps the final update in its symbol and interval room', () => {
    const cache = new RecentCandlesCacheService();
    cache.upsert({ ...candle, is_final: true });
    cache.upsert({ ...candle, close: 10, is_final: false });

    expect(cache.getKlineUpdates('BTCUSDT', '1m')).toEqual([
      { ...candle, symbol: 'BTCUSDT', is_final: true },
    ]);
    expect(cache.getKlineUpdates('BTCUSDT', '5m')).toEqual([]);
    expect(cache.getKlineUpdates('ETHUSDT', '1m')).toEqual([]);
  });

  it('replaces overlapping history and returns the latest candles in chronological order', () => {
    const cache = new RecentCandlesCacheService();
    const latest = { ...candle, timestamp: '2026-01-01T00:01:00.000Z' };
    cache.upsert({ ...latest, is_final: false });
    cache.upsert({ ...candle, is_final: true });
    const history = [
      { ...candle, timestamp: '2025-12-31T23:59:00.000Z' },
      { ...candle, close: 9 },
    ];

    expect(cache.mergeWithHistory(history, 'BTCUSDT', '1m', 2)).toEqual([
      { ...candle, symbol: 'BTCUSDT' },
      { ...latest, symbol: 'BTCUSDT' },
    ]);
  });
});
