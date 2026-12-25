// A tab can be frozen with a request in flight. Only the current request
// may commit a snapshot or schedule the next tick.
export function startPipelinePolling<T>(
  read: (signal: AbortSignal) => Promise<T>,
  publish: (value: T) => void,
  unavailable: () => void,
  resume: () => void,
) {
  let timer: number | undefined;
  let request: AbortController | undefined;
  let paused = document.hidden;
  let lastStart = 0;

  function cancel() {
    window.clearTimeout(timer);
    request?.abort();
  }

  async function poll() {
    if (paused || document.hidden) {
      return;
    }
    cancel();
    lastStart = Date.now();
    const controller = new AbortController();
    request = controller;
    const { signal } = controller;
    try {
      const value = await read(AbortSignal.any([signal, AbortSignal.timeout(4500)]));
      if (!signal.aborted) {
        publish(value);
      }
    } catch {
      if (!signal.aborted) {
        unavailable();
      }
    } finally {
      if (!signal.aborted) {
        timer = window.setTimeout(poll, 2000);
      }
    }
  }

  function pause() {
    paused = true;
    cancel();
  }

  function wake() {
    if (document.hidden) {
      return;
    }
    if (paused) {
      paused = false;
      resume();
      void poll();
    } else if (Date.now() - lastStart > 2000) {
      void poll();
    }
  }

  function visibility() {
    if (document.hidden) {
      pause();
    } else {
      wake();
    }
  }

  document.addEventListener('visibilitychange', visibility);
  window.addEventListener('pagehide', pause);
  window.addEventListener('pageshow', wake);
  window.addEventListener('focus', wake);
  window.addEventListener('online', wake);
  void poll();

  return () => {
    pause();
    document.removeEventListener('visibilitychange', visibility);
    window.removeEventListener('pagehide', pause);
    window.removeEventListener('pageshow', wake);
    window.removeEventListener('focus', wake);
    window.removeEventListener('online', wake);
  };
}
