import { useEffect, useEffectEvent, useRef, useState } from 'react';
import {
  Background,
  BaseEdge,
  ConnectionMode,
  Controls,
  getSmoothStepPath,
  Handle,
  MarkerType,
  Position,
  ReactFlow,
  useReactFlow,
  type FitViewOptions,
  type EdgeProps,
  type Node,
  type NodeProps,
  type Viewport,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import Dropdown from '../../shared/Dropdown';
import { IntervalPicker, SymbolPicker } from '../../shared/market/MarketPickers';
import { SUPPORTED_INTERVALS, SUPPORTED_SYMBOLS } from '../../shared/market/markets';
import { useCompactLayout } from '../../shared/useCompactLayout';
import { usePipeline } from './hooks/usePipeline';
import { useTelemetry } from './hooks/useTelemetry';
import { streams, type Snapshot, type Stream } from './model/telemetry';
import { readings, rates, time, type Id, type Reading } from './model/pipelineMetrics';
import './pipeline.css';

const stages = {
  source: [
    0,
    0,
    'Binance',
    'WebSocket',
    'Frames received by the producer from the combined Binance market stream.',
  ],
  producer: [
    1,
    0,
    'Producer',
    'Python',
    'Publishes trades and order books. ACKs count records confirmed by Kafka.',
  ],
  trades: [
    2,
    0,
    'Trades',
    'Kafka',
    'Normalized trades received by NestJS since startup, across all symbols.',
  ],
  processor: [
    3,
    0,
    'Processor',
    'Python',
    'Aggregates trades into candles, publishes updates and stores closed 1m candles.',
  ],
  backfill: [
    0,
    1,
    'Backfill',
    'Startup job',
    'Checks missing 1m history against Binance REST. The last result remains visible after exit.',
  ],
  depth: [
    1,
    1,
    'Order book',
    'Kafka',
    '20 levels per side. Counts validated snapshots received by NestJS since startup.',
  ],
  candles: [
    3,
    1,
    'Candles',
    'Kafka',
    'Open and final updates accepted by NestJS across all symbols and intervals since startup.',
  ],
  db: [
    1,
    2,
    'QuestDB',
    'Storage',
    'Historical 1m candles. Upserts count successful writes by this processor since startup.',
  ],
  api: [
    2,
    1,
    'NestJS',
    'Backend',
    'Consumes Kafka records, combines cached and stored history and serves Socket.IO rooms.',
  ],
  client: [
    3,
    2,
    'Browser',
    'Socket.IO',
    'Events in this view. Joining a candle room can also deliver cached candles.',
  ],
} as const;

const icons: Record<Id, string> = {
  source: 'M6 9l6-6 6 6 M6 15l6 6 6-6 M3 11l1 1-1 1-1-1z M21 11l1 1-1 1-1-1z M9 12l3-3 3 3-3 3z',
  producer: 'M3 6h8 M3 12h17 M3 18h8 M15 7l5 5-5 5',
  processor:
    'M5 5h14v14H5z M9 9h6v6H9z M9 2v3 M15 2v3 M9 19v3 M15 19v3 M2 9h3 M2 15h3 M19 9h3 M19 15h3',
  backfill: 'M3 11a9 9 0 1 1 2 7 M3 5v6h6 M12 7v5l3 2',
  trades: 'M3 8h17l-5-5 M21 16H4l5 5',
  depth: 'M3 5h8 M3 10h13 M3 15h18 M3 20h11',
  candles: 'M6 3v4m0 8v5 M4 7h4v8H4z M16 5v5m0 7v5 M14 10h4v7h-4z',
  db: 'M3 6a9 3.5 0 1 0 18 0a9 3.5 0 1 0-18 0v12a9 3.5 0 0 0 18 0V6 M3 12a9 3.5 0 0 0 18 0',
  api: 'M3 4h18v6H3z M3 14h18v6H3z M7 7h1 M7 17h1',
  client: 'M2 4h20v13H2z M12 17v4 M7 21h10 M6 12l4-4 4 3 4-4',
};
const ids = Object.keys(stages) as Id[];
const stageOptions = ids.map((id) => ({ value: id, label: stages[id][2] }));
const { Left: L, Right: R, Top: T, Bottom: B } = Position;
const links: [Id, Id, Position, string, string][] = [
  ['source', 'producer', R, L, 'WebSocket'],
  ['producer', 'trades', R, L, 'Raw trades'],
  ['trades', 'processor', R, L, 'Trade feed'],
  ['source', 'backfill', B, T, 'REST · 1m'],
  ['backfill', 'db', B, L, 'Backfilled 1m'],
  ['producer', 'depth', B, T, 'Depth 20'],
  ['processor', 'candles', B, T, 'OHLCV'],
  ['processor', 'db', R, B, 'Closed 1m candles'],
  ['db', 'api', R, 'history', 'History'],
  ['trades', 'api', B, T, 'Trades'],
  ['depth', 'api', R, L, 'Snapshots'],
  ['candles', 'api', L, R, 'Klines'],
  ['api', 'client', B, L, 'REST + WS'],
];
const targets: Record<string, Id> = {
  Trades: 'trades',
  Depth: 'depth',
  Candles: 'processor',
  History: 'backfill',
};
const paths: Record<string, Id[]> = {
  Trades: ['source', 'producer', 'trades', 'api', 'client'],
  Depth: ['source', 'producer', 'depth', 'api', 'client'],
  Candles: ['source', 'producer', 'trades', 'processor', 'candles', 'api', 'client'],
  History: ['source', 'backfill', 'db', 'api', 'client'],
};
const isStream = (id: Id): id is Stream => streams.some((s) => s === id);
const eventNames = { trades: 'market_trade', depth: 'order_book_update', candles: 'kline_update' };

type StageNode = Node<{ stage: Id; reading: Reading; chosen: boolean; faded: boolean }, 'stage'>;
function Icon({ id }: { id: Id }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width="32"
      height="32"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={icons[id]} />
    </svg>
  );
}
function Stage({ data }: NodeProps<StageNode>) {
  const { stage: id, reading, chosen, faded } = data;
  return (
    <div
      className={`stage ${reading.tone} ${chosen ? 'chosen' : ''} ${faded ? 'faded' : ''}`}
      data-stage={id}
    >
      <Handle id={T} position={T} type="source" />
      <Handle id={B} position={B} type="source" style={{ left: id === 'api' ? '65%' : '50%' }} />
      {id === 'api' && <Handle id="history" position={B} type="source" style={{ left: '35%' }} />}
      <Handle id={L} position={L} type="source" style={{ top: 37, left: 38 }} />
      <Handle id={R} position={R} type="source" style={{ top: 37, right: 38 }} />
      <div className="pipe-icon">
        <Icon id={id} />
        <i />
      </div>
      <strong>{stages[id][2]}</strong>
      <span>{reading.label}</span>
    </div>
  );
}

function PipelineEdge(props: EdgeProps) {
  const {
    id,
    sourceX: x,
    sourceY: y,
    targetX: end,
    targetY: bottom,
    markerEnd,
    style,
    label,
  } = props;
  const persistence = id === 'processor-db';
  const vertical = x === end;
  // Keep labels off the animated line, including the long write path below the graph.
  const path = persistence
    ? `M ${x} ${y} h53 q15 0 15 15 V${bottom + 10} q0 15 -15 15 H${end + 15} q-15 0 -15 -15 V${bottom}`
    : getSmoothStepPath(props)[0];
  const labelY = persistence
    ? bottom + 15
    : vertical
      ? (bottom + y) / 2 + 4
      : Math.max(y, bottom) - 10;
  return (
    <>
      <BaseEdge markerEnd={markerEnd} style={style} path={path} />
      {label && (
        <text
          className="pipe-edge-label"
          x={vertical ? x + 10 : (x + end) / 2}
          y={labelY}
          textAnchor={vertical ? 'start' : 'middle'}
        >
          {label}
        </text>
      )}
    </>
  );
}
const fitOptions: FitViewOptions = {
  padding: { top: 24, bottom: 56, left: '4%', right: '7%' },
  maxZoom: 1.4,
};

function FitOnResize({ container }: { container: React.RefObject<HTMLDivElement | null> }) {
  const { fitView } = useReactFlow();
  const refit = useEffectEvent(() => {
    void fitView(fitOptions);
  });
  useEffect(() => {
    const element = container.current;
    if (!element) {
      return;
    }
    let frame = 0;
    let width = element.clientWidth;
    let height = element.clientHeight;
    const observer = new ResizeObserver(() => {
      if (element.clientWidth === width && element.clientHeight === height) {
        return;
      }
      width = element.clientWidth;
      height = element.clientHeight;
      cancelAnimationFrame(frame);
      if (width && height) {
        frame = requestAnimationFrame(() => refit());
      }
    });
    observer.observe(element);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [container]);
  return null;
}

const nodeTypes = { stage: Stage };
const edgeTypes = { pipeline: PipelineEdge };
const tracks = { frames: 'Binance frames', acks: 'Producer ACKs', processed: 'Trades processed' };
function Activity({ history }: { history: Snapshot[] }) {
  return (
    <div className="pipe-activity">
      {(Object.keys(tracks) as (keyof typeof tracks)[]).map((key) => {
        const points = rates(history, key);
        const max = Math.max(1, ...points);
        const line = points
          .map((v, i) =>
            [(i * 100) / Math.max(points.length - 1, 1), 31 - (28 * v) / max].join(','),
          )
          .join(' ');
        return (
          <div key={key}>
            <span>{tracks[key]}</span>
            <strong>
              {points.at(-1)?.toFixed(1) ?? '—'} <small>/s</small>
            </strong>
            {points.length > 1 && (
              <svg
                width="100"
                height="34"
                viewBox="0 0 100 34"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <polygon points={'0,34 ' + line + ' 100,34'} fill="currentColor" opacity=".09" />
                <polyline
                  points={line}
                  stroke="currentColor"
                  strokeWidth="1.8"
                  fill="none"
                  vectorEffect="non-scaling-stroke"
                />
              </svg>
            )}
          </div>
        );
      })}
    </div>
  );
}

function useInspection() {
  const [selected, select] = useState<Id>('producer');
  const [stream, setStream] = useState<Stream>('trades');
  const [route, setRoute] = useState('All');
  const [labels, setLabels] = useState(true);
  function inspect(id: Id) {
    select(id);
    if (isStream(id)) {
      setStream(id);
    }
    if (id === 'processor') {
      setStream('candles');
    }
  }
  function highlight(name: string) {
    setRoute(name);
    if (targets[name]) {
      inspect(targets[name]);
    }
    if (name === 'History') {
      setStream('candles');
    }
  }
  return { selected, inspect, stream, setStream, route, highlight, labels, setLabels };
}

type MonitorProps = ReturnType<typeof useTelemetry> &
  ReturnType<typeof useInspection> & { symbol: string; interval: string };
function Monitor({
  symbol,
  interval,
  history,
  stale,
  generation,
  selected,
  inspect,
  stream,
  setStream,
  route,
  highlight,
  labels,
  setLabels,
}: MonitorProps) {
  const compact = useCompactLayout();
  const [showMap, setShowMap] = useState(false);
  const map = useRef<HTMLDivElement>(null);
  const inspector = useRef<HTMLElement>(null);
  const list = compact && !showMap;
  const live = usePipeline(symbol, interval);
  const snapshot = history.at(-1);
  const [viewport, setViewport] = useState<Viewport>();
  const { nodes: metrics, active } = readings(snapshot, live);
  const path = paths[route];
  const onRoute = (id: Id) =>
    !path || path.includes(id) || (route === 'History' && id === 'processor');
  const nodes: StageNode[] = ids.map((id) => {
    const [x, y] = stages[id];
    return {
      id,
      type: 'stage',
      position: { x: x * 195, y: y * 176 },
      data: {
        stage: id,
        reading: metrics[id],
        chosen: selected === id,
        faded: selected !== id && !onRoute(id),
      },
    };
  });
  const routeStream = route === 'Candles' ? 'candles' : targets[route];
  const lastDelivery = isStream(routeStream) ? live.events[routeStream]?.received : undefined;
  const edges = links.map(([source, target, sourceHandle, targetHandle, description]) => {
    const id = source + '-' + target;
    const label =
      id === 'api-client' && path
        ? route === 'History'
          ? 'GET /candles'
          : 'Socket.IO'
        : description;
    const focused =
      !path ||
      (path[path.indexOf(source) + 1] === target && path.includes(source)) ||
      (route === 'History' && id === 'processor-db');
    const moving =
      (!stale || id === 'api-client') &&
      focused &&
      active[id] &&
      (id !== 'api-client' ||
        !path ||
        (lastDelivery !== undefined && live.now - lastDelivery < 10000));
    const stroke = !focused
      ? 'var(--line)'
      : moving
        ? 'var(--up)'
        : path
          ? 'var(--accent)'
          : 'var(--edge)';
    return {
      id,
      source,
      target,
      sourceHandle,
      targetHandle,
      animated: !!moving,
      type: 'pipeline',
      label: labels && focused ? label : undefined,
      ariaLabel: `${stages[source][2]} → ${stages[target][2]} · ${label}`,
      style: { stroke, strokeWidth: moving ? 2.6 : 1.8 },
      markerEnd: { type: MarkerType.ArrowClosed, color: stroke, width: 14, height: 14 },
    };
  });
  const current = metrics[selected];
  const delivery = live.events[stream];
  return (
    <>
      <div data-list={list} className={stale ? 'pipe-map pipe-stale' : 'pipe-map'}>
        <Activity history={history} />
        <div className="pipe-caption">
          <div className="pipe-tabs" aria-label="Highlight route">
            {['All', ...Object.keys(paths)].map((name) => (
              <button key={name} aria-pressed={name === route} onClick={() => highlight(name)}>
                {name}
              </button>
            ))}
          </div>
          {compact && (
            <button className="pipe-view" onClick={() => setShowMap(!showMap)}>
              {list ? 'Show map' : 'Stage list'}
            </button>
          )}
          {!list && (
            <button
              className="pipe-label-toggle"
              aria-label="Edge labels"
              aria-pressed={labels}
              onClick={() => setLabels(!labels)}
            >
              Edge labels
            </button>
          )}
          <span role="status">
            {snapshot
              ? (stale ? 'Last known data · ' : 'All symbols · ') +
                time(Date.parse(snapshot.timestamp))
              : stale
                ? 'Telemetry unavailable'
                : 'Connecting…'}
          </span>
        </div>
        {list ? (
          <div className="pipe-list" aria-label="Pipeline stages">
            {(path ?? ids).map((id) => (
              <button
                key={id}
                aria-pressed={selected === id}
                onClick={() => {
                  inspect(id);
                  inspector.current?.scrollIntoView({ block: 'nearest' });
                }}
              >
                <Icon id={id} />
                {stages[id][2]}
                {stale && id !== 'client' ? (
                  <span className="quiet">Awaiting update</span>
                ) : (
                  <span className={metrics[id].tone}>{metrics[id].label}</span>
                )}
              </button>
            ))}
          </div>
        ) : (
          <div ref={map} className="pipe-flow">
            {/* Re-measure only the graph on return. Keep the inspector and live subscriptions mounted. */}
            <ReactFlow
              key={generation}
              nodes={nodes}
              edges={edges}
              nodeTypes={nodeTypes}
              edgeTypes={edgeTypes}
              className="dark"
              defaultViewport={viewport}
              fitView={!viewport}
              onMoveEnd={(_, next) => setViewport(next)}
              fitViewOptions={fitOptions}
              minZoom={0.22}
              nodesDraggable={false}
              nodesConnectable={false}
              connectionMode={ConnectionMode.Loose}
              onNodeClick={(_, node) => inspect(node.data.stage)}
            >
              <FitOnResize container={map} />
              <Background color="var(--control-line)" gap={23} size={1} />
              <Controls fitViewOptions={fitOptions} showInteractive={false} />
            </ReactFlow>
          </div>
        )}
        <div className="pipe-key">
          <span className="good">Healthy</span>
          <span className="quiet">Waiting / idle</span>
          <span className="bad">Fault / stale</span>
          <span>Unknown / inactive</span>
          {!list && (
            <div className="pipe-lines">
              <small className="recent">Activity within 10s</small>
              <small className={path ? undefined : 'muted'}>Data path</small>
              {path && <small className="muted">Outside route</small>}
            </div>
          )}
        </div>
      </div>
      <aside ref={inspector} className="pipe-inspector">
        <div className="pipe-caption">
          <b>{stages[selected][3]}</b>
          {stale && selected !== 'client' ? (
            <span className="pipe-state quiet">Awaiting update</span>
          ) : (
            <span className={'pipe-state ' + current.tone}>{current.label}</span>
          )}
        </div>
        <Dropdown
          label="Inspect stage"
          options={stageOptions}
          value={selected}
          onChange={inspect}
        />
        {!onRoute(selected) && <p className="pipe-outside">Outside the {route} route</p>}
        <p>{stages[selected][4]}</p>
        <dl>
          {Object.entries(current.details).map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v?.toLocaleString() ?? '—'}</dd>
            </div>
          ))}
        </dl>
        <hr />
        <div className="pipe-caption">
          <b>Socket.IO</b>
          <span className="connection" data-status={live.status}>
            {live.status}
          </span>
        </div>
        <div className="pipe-tabs">
          {streams.map((s) => (
            <button key={s} aria-pressed={s === stream} onClick={() => setStream(s)}>
              {s === 'depth' ? 'Depth' : stages[s][2]}
            </button>
          ))}
        </div>
        <b>{eventNames[stream]}</b>
        <p>
          {symbol} {stream === 'candles' && interval} · {delivery?.count ?? 0} received in this view
        </p>
        {delivery ? (
          <>
            <p>Last received {time(delivery.received)}</p>
            <pre>{JSON.stringify(delivery.value, null, 2)}</pre>
          </>
        ) : (
          <p>Waiting for an event…</p>
        )}
      </aside>
    </>
  );
}

export default function PipelinePage() {
  const telemetry = useTelemetry();
  const inspection = useInspection();
  const [symbol, setSymbol] = useState(SUPPORTED_SYMBOLS[0]);
  const [interval, setInterval] = useState(SUPPORTED_INTERVALS[0]);
  return (
    <div className="pipeline">
      <div className="pipe-toolbar">
        <h2>Pipeline monitor</h2>
        <label>
          Socket symbol
          <SymbolPicker label="Socket symbol" value={symbol} onChange={setSymbol} />
        </label>
        <label>
          Candles
          <IntervalPicker label="Candles" value={interval} onChange={setInterval} />
        </label>
      </div>
      <div className="pipe-content">
        <Monitor
          {...telemetry}
          {...inspection}
          key={symbol + ':' + interval}
          symbol={symbol}
          interval={interval}
        />
      </div>
    </div>
  );
}
