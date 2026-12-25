import type { Snapshot, Stream } from './telemetry';
import type { usePipeline } from '../hooks/usePipeline';

export type Id =
  | Stream
  | 'source'
  | 'producer'
  | 'processor'
  | 'backfill'
  | 'db'
  | 'api'
  | 'client';
type Details = Record<string, string | number | undefined>;
export type Reading = {
  label: string;
  tone: 'good' | 'quiet' | 'bad' | 'unknown';
  details: Details;
};
export const time = (ms?: number | null) => (ms ? new Date(ms).toLocaleTimeString('en-GB') : '—');
const date = (ms?: number) => (ms ? new Date(ms).toLocaleString('en-GB') : '—');
const missing: Reading = { label: 'No signal', tone: 'unknown', details: {} };
const up = (label: string, details: Details): Reading => ({ label, tone: 'good', details });
const down = (label: string, details: Details): Reading => ({ label, tone: 'bad', details });
const warn = (label: string, details: Details): Reading => ({ label, tone: 'quiet', details });
const processState = (state: string, details: Details) =>
  ['failed', 'stopped', 'stale'].includes(state)
    ? down(state === 'stale' ? 'Heartbeat lost' : state, details)
    : warn(state, details);

export function readings(snapshot: Snapshot | undefined, live: ReturnType<typeof usePipeline>) {
  const { producer: p, processor: c, backfill: b } = snapshot?.services ?? {};
  const deps = snapshot?.dependencies;
  const now = Date.parse(snapshot?.timestamp ?? '');
  const recent = (at?: number | null) => !!at && Math.abs(now - at) < 10000;
  const ws = {
    'Last frame': time(p?.framesAt),
    Frames: p?.frames ?? 0,
    Reconnects: p?.reconnects ?? 0,
    'Socket errors': p?.socketErrors ?? 0,
    Heartbeat: time(p?.heartbeat),
  };
  const sent = {
    'Trade ACKs': p?.trades ?? 0,
    'Depth ACKs': p?.depth ?? 0,
    'Publish errors': p?.errors ?? 0,
    'Last error': time(p?.errorsAt),
    Heartbeat: time(p?.heartbeat),
  };
  const retries = (c?.dbRetries ?? 0) + (c?.kafkaRetries ?? 0);
  const agg = {
    'Trades processed': c?.processed ?? 0,
    'Candle ACKs': c?.published ?? 0,
    '1m upserts': c?.writes ?? 0,
    'Retries pending': retries,
    Partitions: c?.assigned,
    'Last poll': time(c?.pollAt),
    Heartbeat: time(c?.heartbeat),
  };
  const job = {
    Started: date(b?.startedAt),
    Attempt: b?.attempt && b.attempt + '/' + b.attempts,
    Symbols: b?.symbols,
    'Expected candles': b?.expected,
    Cutover: date(b?.cutover),
    'Last report': date(b?.heartbeat),
  };
  const topic = (id: Stream): Reading => {
    const t = snapshot?.topics[id];
    if (!t) {
      return missing;
    }
    const detail = { Topic: t.name, Accepted: t.count, 'Last accepted': time(t.lastAt) };
    if (!deps?.kafka) {
      return down('Disconnected', detail);
    }
    return recent(t.lastAt)
      ? up(t.count.toLocaleString() + ' accepted', detail)
      : warn(t.lastAt ? 'Idle ≥ 10s' : 'Awaiting data', detail);
  };
  const delivered = Object.values(live.events);
  const total = delivered.reduce((s, e) => s + e.count, 0);
  const last = Math.max(0, ...delivered.map((e) => e.received));
  const browser = { 'Socket.IO': live.status, Received: total, 'Last delivery': time(last) };
  const nodes: Record<Id, Reading> = {
    source: !p
      ? missing
      : p.state !== 'running'
        ? processState(p.state, ws)
        : p.socket !== 'connected'
          ? warn(p.socket ?? 'Connecting', ws)
          : recent(p.framesAt)
            ? up('Streaming', ws)
            : warn('No recent frames', ws),
    producer: !p
      ? missing
      : p.state !== 'running'
        ? processState(p.state, sent)
        : recent(p.errorsAt)
          ? warn('Publish errors', sent)
          : recent(p.tradesAt) || recent(p.depthAt)
            ? up('Publishing', sent)
            : warn('Awaiting ACK', sent),
    processor: !c
      ? missing
      : c.state !== 'running'
        ? processState(c.state, agg)
        : !recent(c.pollAt)
          ? warn('Poll delayed', agg)
          : !c.assigned
            ? warn('No partitions', agg)
            : retries
              ? warn(retries + ' pending', agg)
              : recent(c.processedAt)
                ? up('Aggregating', agg)
                : warn('Idle ≥ 10s', agg),
    backfill: !b
      ? missing
      : b.state === 'completed'
        ? up('Completed', job)
        : b.state === 'disabled' || b.state === 'dry-run'
          ? { label: b.state, tone: 'unknown', details: job }
          : processState(b.state, job),
    db: !deps
      ? missing
      : deps.questdb
        ? up('Connected', {
            'Last upsert': time(c?.writesAt),
            '1m upserts': c ? (c.writes ?? 0) : undefined,
          })
        : down('Offline', {}),
    api: !deps
      ? missing
      : deps.kafka
        ? up('Kafka connected', { 'Last check': time(now) })
        : down('Kafka offline', { 'Last check': time(now) }),
    client:
      live.status === 'live'
        ? up(total.toLocaleString() + ' received', browser)
        : processState(live.status === 'offline' ? 'stopped' : live.status, browser),
    trades: topic('trades'),
    depth: topic('depth'),
    candles: topic('candles'),
  };
  // Animate only measured activity. A completed job is not ongoing traffic.
  const active: Record<string, boolean> = {
    'source-producer': nodes.source.tone === 'good',
    'producer-trades': p?.state === 'running' && recent(p.tradesAt),
    'producer-depth': p?.state === 'running' && recent(p.depthAt),
    'trades-processor': c?.state === 'running' && recent(c.processedAt),
    'processor-candles': c?.state === 'running' && recent(c.publishedAt),
    'processor-db': c?.state === 'running' && recent(c.writesAt),
    'trades-api': nodes.trades.tone === 'good',
    'depth-api': nodes.depth.tone === 'good',
    'candles-api': nodes.candles.tone === 'good',
    'api-client': live.status === 'live' && Math.abs(live.now - last) < 10000,
  };
  return { nodes, active };
}

// Use worker heartbeats as sample boundaries. Duplicate polls and restarts
// cannot be treated as zero throughput or negative samples.
export function rates(history: Snapshot[], key: 'frames' | 'acks' | 'processed') {
  const points: number[] = [];
  let previous: { startedAt: number; at: number; count: number } | undefined;
  for (const sample of history) {
    const { producer: p, processor: c } = sample.services;
    const worker = key === 'processed' ? c : p;
    if (!worker || worker.state !== 'running') {
      previous = undefined;
      points.length = 0;
      continue;
    }
    const count =
      key === 'processed'
        ? (c?.processed ?? 0)
        : key === 'frames'
          ? (p?.frames ?? 0)
          : (p?.trades ?? 0) + (p?.depth ?? 0);
    const at = worker.heartbeat;
    if (previous && previous.startedAt === worker.startedAt && count >= previous.count) {
      if (at <= previous.at) {
        continue;
      }
      points.push(((count - previous.count) * 1000) / (at - previous.at));
    } else {
      points.length = 0;
    }
    previous = { startedAt: worker.startedAt, at, count };
  }
  return points;
}
