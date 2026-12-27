import type { FormattedCandle } from '../../shared/market/candles';

export interface Market {
  symbol: string;
  interval: string;
}

interface PendingMarket {
  target: Market;
  history?: FormattedCandle[];
  bookReady: boolean;
  tradesReady: boolean;
}

export interface MarketSelection {
  current: Market & { history?: FormattedCandle[] };
  pending?: PendingMarket;
  failed?: Market;
}

type Action =
  | { type: 'select'; target: Market }
  | { type: 'history'; target: Market; history: FormattedCandle[] }
  | { type: 'book' | 'trades' | 'timeout' | 'failed'; target: Market }
  | { type: 'dismiss' };

export function updateMarketSelection(state: MarketSelection, action: Action): MarketSelection {
  const { current, pending } = state;
  if (action.type === 'dismiss') {
    return state.failed ? { current } : state;
  }

  const { target } = action;
  if (action.type === 'select') {
    const sameSymbol = target.symbol === current.symbol;
    if (sameSymbol && target.interval === current.interval) {
      return { current };
    }

    if (pending?.target.symbol === target.symbol && pending.target.interval === target.interval) {
      return state;
    }

    return { current, pending: { target, bookReady: sameSymbol, tradesReady: sameSymbol } };
  }

  // Each selection owns its target object, even when the same pair is requested twice.
  if (!pending || pending.target !== target) {
    return state;
  }
  if (action.type === 'failed' || (action.type === 'history' && !action.history.length)) {
    return { current, failed: target };
  }

  const history = action.type === 'history' ? action.history : pending.history;
  const bookReady = pending.bookReady || action.type === 'book' || action.type === 'timeout';
  const tradesReady = pending.tradesReady || action.type === 'trades' || action.type === 'timeout';
  if (history && bookReady && tradesReady) {
    return { current: { ...target, history } };
  }

  return { current, pending: { target, history, bookReady, tradesReady } };
}
