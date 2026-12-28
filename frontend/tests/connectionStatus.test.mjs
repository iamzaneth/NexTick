import assert from 'node:assert/strict';
import test from 'node:test';
import { getConnectionStatus } from '../src/app/layout/connectionStatus.ts';
import {
  getSocketStatus,
  publishSocketStatus,
  subscribeToSocketRecovery,
  subscribeToSocketStatus,
} from '../src/shared/services/socketStatus.ts';

test('the footer reports both services and distinguishes startup from retries', () => {
  const expected = {
    connecting: ['connecting', 'connecting', 'degraded'],
    live: ['connecting', 'connected', 'degraded'],
    reconnecting: ['reconnecting', 'reconnecting', 'reconnecting'],
    offline: ['degraded', 'degraded', 'offline'],
  };
  for (const [socket, states] of Object.entries(expected)) {
    const actual = ['checking', 'online', 'offline'].map((api) => getConnectionStatus(socket, api));
    assert.deepEqual(actual, states, socket);
  }
});

test('socket observers share the latest status and unsubscribe independently', () => {
  assert.equal(getSocketStatus(), null);
  const footer = [];
  const chart = [];
  const stopFooter = subscribeToSocketStatus((status) => footer.push(status));
  assert.deepEqual(footer, []);
  publishSocketStatus('connecting');
  publishSocketStatus('live');
  const stopChart = subscribeToSocketStatus((status) => chart.push(status));
  publishSocketStatus('reconnecting');
  publishSocketStatus('live');
  stopChart();
  publishSocketStatus('offline');
  stopFooter();
  assert.equal(getSocketStatus(), 'offline');
  assert.deepEqual(footer, ['connecting', 'live', 'reconnecting', 'live', 'offline']);
  assert.deepEqual(chart, ['live', 'reconnecting', 'live']);
});

test('only a recovery requests another history refresh, never the first connection', () => {
  let refreshes = 0;
  publishSocketStatus('connecting');
  const stop = subscribeToSocketRecovery(() => refreshes++);
  publishSocketStatus('live');
  assert.equal(refreshes, 0);
  publishSocketStatus('reconnecting');
  publishSocketStatus('offline');
  publishSocketStatus('live');
  publishSocketStatus('live');
  assert.equal(refreshes, 1);
  stop();
  publishSocketStatus('reconnecting');
  publishSocketStatus('live');
  assert.equal(refreshes, 1);
});
