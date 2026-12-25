import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';

// The Python services publish only counters, timestamps and fixed state labels.
// Expose a bounded schema even if a local status file has been edited.
const fields = {
  producer: [
    'frames',
    'framesAt',
    'trades',
    'tradesAt',
    'depth',
    'depthAt',
    'reconnects',
    'socketErrors',
    'errors',
    'errorsAt',
  ],
  processor: [
    'processed',
    'processedAt',
    'published',
    'publishedAt',
    'writes',
    'writesAt',
    'pollAt',
    'assigned',
    'kafkaRetries',
    'dbRetries',
  ],
  backfill: ['attempt', 'attempts', 'expected', 'cutover', 'symbols'],
};
const states = [
  'starting',
  'running',
  'waiting',
  'retrying',
  'failed',
  'stopped',
  'completed',
  'disabled',
  'dry-run',
];
const sockets = ['connecting', 'connected', 'disconnected', 'reconnecting'];

async function readService(service: keyof typeof fields) {
  const directory =
    process.env.PIPELINE_TELEMETRY_DIR || resolve(process.cwd(), '../data/telemetry');
  try {
    const data = JSON.parse(
      await readFile(resolve(directory, service + '.json'), 'utf8'),
    ) as Record<string, unknown>;
    if (
      typeof data.state !== 'string' ||
      !states.includes(data.state) ||
      typeof data.heartbeat !== 'number' ||
      !Number.isSafeInteger(data.heartbeat)
    ) {
      return null;
    }
    const numbers: Record<string, number> = {};
    for (const field of ['startedAt', ...fields[service]]) {
      const value = data[field];
      if (typeof value === 'number' && Number.isSafeInteger(value) && value >= 0) {
        numbers[field] = value;
      }
    }
    const socket =
      typeof data.socket === 'string' && sockets.includes(data.socket) ? data.socket : undefined;
    const terminal =
      ['stopped', 'failed'].includes(data.state) ||
      (service === 'backfill' && ['completed', 'disabled', 'dry-run'].includes(data.state));
    const stale = !terminal && Math.abs(Date.now() - data.heartbeat) > 10000;
    return {
      ...numbers,
      socket,
      heartbeat: data.heartbeat,
      state: stale ? 'stale' : data.state,
    };
  } catch {
    return null;
  }
}

export async function readTelemetry() {
  const [producer, processor, backfill] = await Promise.all([
    readService('producer'),
    readService('processor'),
    readService('backfill'),
  ]);
  return { producer, processor, backfill };
}
