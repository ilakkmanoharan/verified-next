import { useState, useEffect, useCallback, useRef } from "react";
export function useSafeState<T>(initial: T): [T, (v: T | ((prev: T) => T)) => void] {
  const [state, setState] = useState(initial);
  const mounted = useRef(true);
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);
  const setSafe = useCallback((v: T | ((prev: T) => T)) => {
    if (mounted.current) setState(v);
  }, []);
  return [state, setSafe];
}
