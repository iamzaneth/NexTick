import { useEffect, useState } from 'react';
import { API_URL } from '../../../shared/services/api';
import { startPipelinePolling } from './pipelinePolling';
import type { Snapshot } from '../model/telemetry';

export function useTelemetry() {
  const [history, setHistory] = useState<Snapshot[]>([]);
  const [stale, setStale] = useState(false);
  const [generation, setGeneration] = useState(0);

  useEffect(
    () =>
      startPipelinePolling(
        async (signal): Promise<Snapshot> => {
          const response = await fetch(API_URL + '/pipeline', { cache: 'no-store', signal });
          if (!response.ok) {
            throw new Error('Pipeline unavailable');
          }
          return response.json();
        },
        (result) => {
          setHistory((prev) => [...prev.slice(-30), result]);
          setStale(false);
        },
        () => setStale(true),
        () => {
          setStale(true);
          setGeneration((previous) => previous + 1);
        },
      ),
    [],
  );
  return { history, stale, generation };
}
