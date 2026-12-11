import { useEffect, useRef } from 'react';
import { CareerState } from '../types/game';

/**
 * Persists saved careers to localStorage with debouncing so frequent UI ticks
 * never block the main thread with synchronous JSON.stringify writes every second.
 * Also flushes synchronously on tab unload / hide so progress is never lost.
 */
export function useDebouncedCareerStorage(
  storageKey: string,
  careers: CareerState[],
  delayMs = 800
): void {
  const latestRef = useRef(careers);
  const dirtyRef = useRef(false);

  useEffect(() => {
    latestRef.current = careers;
    dirtyRef.current = true;

    const timer = window.setTimeout(() => {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(latestRef.current));
        dirtyRef.current = false;
      } catch {
        // Ignore storage quota errors cleanly
      }
    }, delayMs);

    return () => window.clearTimeout(timer);
  }, [storageKey, careers, delayMs]);

  useEffect(() => {
    const flushIfDirty = () => {
      if (!dirtyRef.current) return;
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(latestRef.current));
        dirtyRef.current = false;
      } catch {
        // Ignore storage quota errors cleanly
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushIfDirty();
      }
    };

    window.addEventListener('beforeunload', flushIfDirty);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      flushIfDirty();
      window.removeEventListener('beforeunload', flushIfDirty);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [storageKey]);
}
