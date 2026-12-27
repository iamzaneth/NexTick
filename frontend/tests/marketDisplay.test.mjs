import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatCandleChange,
  formatIntervalLabel,
  formatLastPrice,
  formatPrice,
  formatSpread,
  getPriceStepOptions,
  splitTradingSymbol,
} from '../src/shared/market/display.ts';

test('trades and depth use the same asset labels and fallback', () => {
  assert.deepEqual(splitTradingSymbol('ethusdt'), { baseAsset: 'ETH', quoteAsset: 'USDT' });
  assert.deepEqual(splitTradingSymbol('abc'), { baseAsset: 'ABC', quoteAsset: 'QUOTE' });
});

test('interval dropdowns distinguish minutes from months and keep custom intervals', () => {
  assert.equal(formatIntervalLabel('1m'), '1 minute');
  assert.equal(formatIntervalLabel('1M'), '1 month');
  assert.equal(formatIntervalLabel('30m'), '30 minutes');
  assert.equal(formatIntervalLabel('4h'), '4 hours');
  assert.equal(formatIntervalLabel('15s'), '15s');
});

test('price steps retain the precision of small and large markets', () => {
  assert.equal(formatPrice(0.00000012, getPriceStepOptions(0.00000012)[0]), '0.00000012');
  assert.equal(formatPrice(12345, getPriceStepOptions(12345)[0]), '12,345.00');
});

test('the latest candle and trade tables agree on price formatting', () => {
  for (const price of [0.00000012, 0.054321, 3.9216, 4500.03, 89449.73]) {
    const step = getPriceStepOptions(price)[0];
    assert.equal(formatLastPrice(price), formatPrice(price, step));
    assert.equal(formatSpread(step, price), formatPrice(step, step));
  }
});

test('candle movements retain their sign and small changes stay visible', () => {
  assert.equal(formatCandleChange(100, 102), '+2.00%');
  assert.equal(formatCandleChange(100, 99), '-1.00%');
  assert.equal(formatCandleChange(100, 100), '0.00%');
  assert.equal(formatCandleChange(50000, 50000.01), '+0.000020%');
  assert.equal(formatCandleChange(0, 100), '—');
});
