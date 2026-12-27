import { useLayoutEffect, useRef, useState } from 'react';

// The data hooks keep the complete snapshot even when a panel is hidden or resized.
export function useVisibleRows(rowHeight: number) {
  const ref = useRef<HTMLDivElement>(null);
  const [count, setCount] = useState(0);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!element) {
      return;
    }

    const observer = new ResizeObserver(([entry]) => {
      setCount(Math.floor(entry.contentRect.height / rowHeight));
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [rowHeight]);

  return { ref, count };
}
