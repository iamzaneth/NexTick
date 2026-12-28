import { useEffectEvent, useLayoutEffect, type RefObject } from 'react';

// Keep an inert element mounted until its transitions finish. With reduced motion
// there are no transitions to wait for. Reopening cancels the pending unmount.
export function useExitTransition(
  ref: RefObject<HTMLElement | null>,
  closing: boolean,
  onExited: () => void,
) {
  const finish = useEffectEvent(onExited);

  useLayoutEffect(() => {
    if (!closing) {
      return;
    }

    let cancelled = false;
    const transitions = ref.current?.getAnimations().map((animation) => animation.finished) ?? [];
    void Promise.allSettled(transitions).then(() => {
      if (!cancelled) {
        finish();
      }
    });
    return () => {
      cancelled = true;
    };
  }, [closing, ref]);
}
