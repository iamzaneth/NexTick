import test from 'node:test';
import assert from 'node:assert/strict';
import { startPipelinePolling } from '../src/features/pipeline/hooks/pipelinePolling.ts';

function setup(t, hidden = false) {
  const timers = new Set();
  globalThis.window = Object.assign(new EventTarget(), {
    setTimeout: (fn) => {
      timers.add(fn);
      return fn;
    },
    clearTimeout: (fn) => timers.delete(fn),
  });
  globalThis.document = Object.assign(new EventTarget(), { hidden });
  const reads = [];
  const results = [];
  const stop = startPipelinePolling(
    (signal) => new Promise((resolve, reject) => reads.push({ signal, resolve, reject })),
    (value) => results.push(value),
    () => results.push('failed'),
    () => results.push('resume'),
  );
  t.after(() => {
    stop();
    delete globalThis.window;
    delete globalThis.document;
  });
  return { reads, results, timers, stop };
}

function visibility(hidden) {
  document.hidden = hidden;
  document.dispatchEvent(new Event('visibilitychange'));
}

test('returning to a tab supersedes a frozen request without starting duplicate timers', async (t) => {
  const { reads, results, timers, stop } = setup(t);
  visibility(true);
  assert.ok(reads[0].signal.aborted);
  visibility(false);
  window.dispatchEvent(new Event('focus'));
  window.dispatchEvent(new Event('pageshow'));
  assert.equal(reads.length, 2);
  reads[1].resolve('new');
  reads[0].resolve('old');
  await Promise.resolve();
  assert.deepEqual(results, ['resume', 'new']);
  assert.equal(timers.size, 1);
  stop();
  visibility(true);
  visibility(false);
  assert.equal(timers.size, 0);
  assert.equal(reads.length, 2);
});

test('background page waits for visibility and retries on restoration after failure', async (t) => {
  const { reads, results, timers } = setup(t, true);
  assert.equal(reads.length, 0);
  visibility(false);
  reads[0].reject(new Error('timeout'));
  await Promise.resolve();
  assert.equal(timers.size, 1);
  window.dispatchEvent(new Event('pagehide'));
  assert.equal(timers.size, 0);
  window.dispatchEvent(new Event('pageshow'));
  reads[1].resolve('fresh');
  await Promise.resolve();
  assert.deepEqual(results, ['resume', 'failed', 'resume', 'fresh']);
  assert.equal(timers.size, 1);
});
