export const streams = ['trades', 'depth', 'candles'] as const;
export type Stream = (typeof streams)[number];
type Traffic = { count: number; lastAt: number | null; name: string };
type Heartbeat = { startedAt: number; heartbeat: number; state: string };
type Producer = Heartbeat & {
  socket?: string;
  frames?: number;
  framesAt?: number;
  socketErrors?: number;
  reconnects?: number;
  trades?: number;
  tradesAt?: number;
  depth?: number;
  depthAt?: number;
  errors?: number;
  errorsAt?: number;
};
type Processor = Heartbeat & {
  pollAt?: number;
  assigned?: number;
  processed?: number;
  processedAt?: number;
  published?: number;
  publishedAt?: number;
  writes?: number;
  writesAt?: number;
  kafkaRetries?: number;
  dbRetries?: number;
};
type Backfill = Heartbeat & {
  attempt?: number;
  attempts?: number;
  cutover?: number;
  expected?: number;
  symbols?: number;
};
export type Snapshot = {
  services: { producer: Producer | null; processor: Processor | null; backfill: Backfill | null };
  timestamp: string;
  dependencies: { kafka: boolean; questdb: boolean };
  topics: Record<Stream, Traffic>;
};
