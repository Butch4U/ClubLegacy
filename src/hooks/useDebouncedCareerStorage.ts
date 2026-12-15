import { useEffect, useRef } from 'react';
import { CareerState } from '../types/game';
import { encryptLocalData } from '../utils/cryptoVault';

/**
 * Persists saved careers to localStorage encrypted with AES-256-GCM (Web Crypto API)
 * using debouncing so frequent UI ticks never block the main thread.
 * Maintains the latest encrypted envelope in memory so unload/visibility flushes
 * write ciphertext synchronously without ever storing plaintext user data.
 */
export function useDebouncedCareerStorage(
  storageKey: string,
  careers: CareerState[],
  delayMs = 1200,
  enabled = true
): void {
  const latestCipherRef = useRef<string | null>(null);
  const lastSerializedRef = useRef<string | null>(null);
  const dirtyRef = useRef(false);

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;

    const timer = window.setTimeout(() => {
      const serialized = JSON.stringify(careers);
      if (serialized === lastSerializedRef.current) {
        return;
      }
      dirtyRef.current = true;
      void encryptLocalData(serialized, 'career')
        .then((cipher) => {
          if (cancelled) return;
          latestCipherRef.current = cipher;
          lastSerializedRef.current = serialized;
          try {
            window.localStorage.setItem(storageKey, cipher);
            dirtyRef.current = false;
          } catch {
            // Ignore storage quota errors cleanly
          }
        })
        .catch(() => {
          // If SubtleCrypto is unavailable in a non-secure context, avoid throwing
        });
    }, delayMs);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [storageKey, careers, delayMs, enabled]);

  useEffect(() => {
    const flushEncryptedIfDirty = () => {
      if (!enabled || !dirtyRef.current || !latestCipherRef.current) return;
      try {
        window.localStorage.setItem(storageKey, latestCipherRef.current);
        dirtyRef.current = false;
      } catch {
        // Ignore storage quota errors cleanly
      }
    };

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushEncryptedIfDirty();
      }
    };

    window.addEventListener('beforeunload', flushEncryptedIfDirty);
    window.addEventListener('pagehide', flushEncryptedIfDirty);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      flushEncryptedIfDirty();
      window.removeEventListener('beforeunload', flushEncryptedIfDirty);
      window.removeEventListener('pagehide', flushEncryptedIfDirty);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [storageKey, enabled]);
}
