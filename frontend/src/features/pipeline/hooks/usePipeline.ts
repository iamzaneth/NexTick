import { useEffect, useState } from 'react';
import {
  socket,
  joinKlineRoom,
  leaveKlineRoom,
  subscribeToCandles,
  joinMarketTradesRoom,
  leaveMarketTradesRoom,
  subscribeToMarketTrades,
  joinOrderBookRoom,
  leaveOrderBookRoom,
  subscribeToOrderBookUpdates,
  subscribeToSocketStatus,
  type SocketConnectionStatus,
  type KlineUpdate,
  type MarketTradeUpdate,
  type OrderBookUpdate,
} from '../../../shared/services/socket';

import type { Stream } from '../model/telemetry';

type Event = MarketTradeUpdate | OrderBookUpdate | KlineUpdate;
type Delivery = { value: Event; received: number; count: number };

export function usePipeline(symbol: string, interval: string) {
  const [status, setStatus] = useState<SocketConnectionStatus>('connecting');
  const [events, setEvents] = useState<Partial<Record<Stream, Delivery>>>({});
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const latest: Partial<Record<Stream, Delivery>> = {};
    let pending = false;
    function receive(stream: Stream, value: Event) {
      if (value.symbol !== symbol) {
        return;
      }
      latest[stream] = { value, received: Date.now(), count: (latest[stream]?.count ?? 0) + 1 };
      pending = true;
    }
    let retry: number | undefined;
    function reconnect() {
      if (!document.hidden && navigator.onLine && !socket.connected) {
        socket.connect();
      }
    }
    const unsubscribe = [
      subscribeToSocketStatus((next) => {
        setStatus(next);
        window.clearTimeout(retry);
        if (next === 'offline') {
          retry = window.setTimeout(reconnect, 5000);
        }
      }),
      subscribeToMarketTrades((value) => receive('trades', value)),
      subscribeToOrderBookUpdates((value) => receive('depth', value)),
      subscribeToCandles((value) => {
        if (value.interval === interval) {
          receive('candles', value);
        }
      }),
    ];
    joinMarketTradesRoom(symbol);
    joinOrderBookRoom(symbol);
    joinKlineRoom(symbol, interval);
    // Bound rendering cost independently of the trade rate.
    function flush() {
      if (document.hidden) {
        return;
      }
      setNow(Date.now());
      if (pending) {
        setEvents({ ...latest });
      }
      pending = false;
    }
    function resume() {
      flush();
      reconnect();
    }
    const timer = window.setInterval(flush, 500);
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('pageshow', resume);
    window.addEventListener('online', reconnect);
    return () => {
      window.clearInterval(timer);
      window.clearTimeout(retry);
      document.removeEventListener('visibilitychange', resume);
      window.removeEventListener('pageshow', resume);
      window.removeEventListener('online', reconnect);
      unsubscribe.forEach((stop) => stop());
      leaveMarketTradesRoom(symbol);
      leaveOrderBookRoom(symbol);
      leaveKlineRoom(symbol, interval);
    };
  }, [symbol, interval]);

  return { status, events, now };
}
