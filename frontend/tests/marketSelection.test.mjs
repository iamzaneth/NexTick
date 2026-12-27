import assert from 'node:assert/strict';
import test from 'node:test';
import { updateMarketSelection } from '../src/features/trading/marketSelection.ts';

const btc = { symbol: 'BTCUSDT', interval: '1m' };
const eth = { symbol: 'ETHUSDT', interval: '1m' };
const initial = { current: { ...btc, history: [{ time: 60, close: 89000 }] } };
const history = [{ time: 60, close: 4200 }];
const select = (state, target) => updateMarketSelection(state, { type: 'select', target });

test('a switch keeps all BTC panels together until ETH candles and both tables are ready', () => {
  for (const order of [
    ['history', 'book', 'trades'],
    ['trades', 'book', 'history'],
  ]) {
    let state = select(initial, eth);
    for (const type of order) {
      assert.equal(state.current, initial.current);
      state = updateMarketSelection(state, { type, target: eth, history });
    }
    assert.deepEqual(state, { current: { ...eth, history } });
  }
});

test('a late response from a cancelled request cannot win even after selecting the same coin again', () => {
  const cancelled = select(select(initial, eth), btc);
  assert.deepEqual(cancelled, initial);
  const next = select(cancelled, { ...eth });
  for (const type of ['book', 'trades', 'history', 'timeout', 'failed']) {
    assert.equal(updateMarketSelection(next, { type, target: eth, history }), next);
  }
});

test('missing data and request failures keep the working chart and allow retry', () => {
  for (const type of ['history', 'failed']) {
    const state = updateMarketSelection(select(initial, eth), { type, target: eth, history: [] });
    assert.deepEqual(state, { current: initial.current, failed: eth });
    assert.deepEqual(updateMarketSelection(state, { type: 'dismiss' }), initial);
    assert.equal(select(state, eth).pending.target, eth);
  }
});

test('an unavailable order book cannot block valid candles or switch before they arrive', () => {
  const waiting = updateMarketSelection(select(initial, eth), { type: 'timeout', target: eth });
  assert.equal(waiting.current, initial.current);
  const ready = updateMarketSelection(waiting, { type: 'history', target: eth, history });
  assert.deepEqual(ready.current, { ...eth, history });
});

test('an interval change reuses the same market tables', () => {
  const target = { ...btc, interval: '5m' };
  const state = select(initial, target);
  assert.equal(select(state, { ...target }), state);
  const ready = updateMarketSelection(state, { type: 'history', target, history });
  assert.deepEqual(ready, { current: { ...target, history } });
});
