import {useCallback, useLayoutEffect, useRef} from 'react';

// Each caller owns its lifetime. A page may disappear while its session stays active.
export function useActive() {
  const active = useRef(false);
  useLayoutEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  return useCallback(() => active.current, []);
}
