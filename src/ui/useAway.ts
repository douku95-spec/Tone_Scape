import { useEffect, useRef } from 'react';

/** Calls back when the phone is locked or another app is opened. */
export function useAway(onAway: () => void) {
  const latest = useRef(onAway);
  latest.current = onAway;
  useEffect(() => {
    const onHide = () => {
      if (document.hidden) latest.current();
    };
    document.addEventListener('visibilitychange', onHide);
    return () => document.removeEventListener('visibilitychange', onHide);
  }, []);
}
