import assert from 'node:assert/strict';
import test from 'node:test';
import {
  formatPrice,
  getPriceStepOptions,
  splitTradingSymbol,
} from '../src/shared/market/display.ts';

test('trades and depth use the same asset labels and fallback', () => {
  assert.deepEqual(splitTradingSymbol('ethusdt'), { baseAsset: 'ETH', quoteAsset: 'USDT' });
  assert.deepEqual(splitTradingSymbol('abc'), { baseAsset: 'ABC', quoteAsset: 'QUOTE' });
});

test('price steps retain the precision of small and large markets', () => {
  assert.equal(formatPrice(0.00000012, getPriceStepOptions(0.00000012)[0]), '0.00000012');
  assert.equal(formatPrice(12345, getPriceStepOptions(12345)[0]), '12,345.00');
});
