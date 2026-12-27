import { useCallback, useEffect, useReducer } from 'react';

import { formatValidCandles } from '../../shared/market/candles';
import { SUPPORTED_INTERVALS, SUPPORTED_SYMBOLS } from '../../shared/market/markets';
import { getHistoricalCandles } from '../../shared/services/api';
import { updateMarketSelection } from './marketSelection';

export function useMarketSelection() {
  const [{ current, pending, failed }, dispatch] = useReducer(updateMarketSelection, {
    current: { symbol: SUPPORTED_SYMBOLS[0], interval: SUPPORTED_INTERVALS[0] },
  });
  const target = pending?.target;

  useEffect(() => {
    if (!target) {
      return;
    }

    const { symbol, interval } = target;
    const controller = new AbortController();
    const timeout = window.setTimeout(() => {
      controller.abort();
      dispatch({ type: 'failed', target });
    }, 8000);

    void getHistoricalCandles(symbol, interval, 2000, controller.signal)
      .then((candles) => {
        const matching = candles.filter(
          (candle) =>
            (!candle?.symbol || candle.symbol.toUpperCase() === symbol.toUpperCase()) &&
            (!candle?.interval || candle.interval === interval),
        );
        dispatch({ type: 'history', target, history: formatValidCandles(matching) });
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          dispatch({ type: 'failed', target });
        }
      })
      .finally(() => window.clearTimeout(timeout));

    // An unavailable socket must not block a chart that already has valid history.
    const tablesTimeout = window.setTimeout(() => dispatch({ type: 'timeout', target }), 450);
    return () => {
      controller.abort();
      window.clearTimeout(timeout);
      window.clearTimeout(tablesTimeout);
    };
  }, [target]);

  useEffect(() => {
    if (failed) {
      const timer = window.setTimeout(() => dispatch({ type: 'dismiss' }), 3500);
      return () => window.clearTimeout(timer);
    }
  }, [failed]);

  const onBookReady = useCallback(() => {
    if (target) {
      dispatch({ type: 'book', target });
    }
  }, [target]);
  const onTradesReady = useCallback(() => {
    if (target) {
      dispatch({ type: 'trades', target });
    }
  }, [target]);

  return {
    current,
    target,
    failed,
    onBookReady,
    onTradesReady,
    selectSymbol: (symbol: string) =>
      dispatch({ type: 'select', target: { symbol, interval: current.interval } }),
    selectInterval: (interval: string) =>
      dispatch({ type: 'select', target: { symbol: target?.symbol ?? current.symbol, interval } }),
  };
}
