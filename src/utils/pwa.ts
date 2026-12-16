import { registerSW } from 'virtual:pwa-register';

export interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

export interface PwaState {
  deferredPrompt: BeforeInstallPromptEvent | null;
  isInstalled: boolean;
  isIOS: boolean;
  isOnline: boolean;
  needRefresh: boolean;
  offlineReady: boolean;
}

type Listener = () => void;

const listeners = new Set<Listener>();
let initialized = false;
let updateSwFn: ((reloadPage?: boolean) => Promise<void>) | null = null;

export const OFFICIAL_DOWNLOAD_ORIGINS = [
  'https://club-legacy.ai.studio',
  'https://butch4u.github.io',
] as const;

export const OFFICIAL_DOWNLOAD_ORIGIN = OFFICIAL_DOWNLOAD_ORIGINS[0];

export function isOfficialClubLegacyDownloadHost(originOverride?: string): boolean {
  const origin = (
    originOverride ?? (typeof window !== 'undefined' ? window.location.origin : '')
  )
    .trim()
    .toLowerCase();
  return OFFICIAL_DOWNLOAD_ORIGINS.includes(origin as (typeof OFFICIAL_DOWNLOAD_ORIGINS)[number]);
}

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true ||
    document.referrer.startsWith('android-app://')
  );
}

function detectIOS(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = window.navigator.userAgent.toLowerCase();
  const isAppleMobile = /iphone|ipad|ipod/.test(ua);
  const isIPadOS = window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1;
  return isAppleMobile || isIPadOS;
}

let state: PwaState = {
  deferredPrompt: null,
  isInstalled: detectStandalone(),
  isIOS: detectIOS(),
  isOnline: typeof navigator !== 'undefined' ? navigator.onLine : true,
  needRefresh: false,
  offlineReady: false,
};

function emit(patch: Partial<PwaState>) {
  state = { ...state, ...patch };
  listeners.forEach((listener) => listener());
}

export function getPwaState(): PwaState {
  return state;
}

export function subscribePwaState(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function initPwaSupport(): void {
  if (initialized || typeof window === 'undefined') return;
  initialized = true;

  window.addEventListener('beforeinstallprompt', (event: Event) => {
    event.preventDefault();
    emit({ deferredPrompt: event as BeforeInstallPromptEvent });
  });

  window.addEventListener('appinstalled', () => {
    emit({ isInstalled: true, deferredPrompt: null });
  });

  window.addEventListener('online', () => emit({ isOnline: true }));
  window.addEventListener('offline', () => emit({ isOnline: false }));

  const displayModeQuery = window.matchMedia('(display-mode: standalone)');
  displayModeQuery.addEventListener?.('change', () => {
    emit({ isInstalled: detectStandalone() });
  });
  const fullscreenModeQuery = window.matchMedia('(display-mode: fullscreen)');
  fullscreenModeQuery.addEventListener?.('change', () => {
    emit({ isInstalled: detectStandalone() });
  });

  if ('serviceWorker' in navigator) {
    const baseUrl = import.meta.env.BASE_URL || '/';
    const registerFallbackSw = () => {
      navigator.serviceWorker
        .register(`${baseUrl}sw.js`, { scope: baseUrl, updateViaCache: 'none' })
        .then((reg) => {
          if (reg.active) emit({ offlineReady: true });
        })
        .catch(() => {});
    };

    if (import.meta.env.PROD) {
      try {
        updateSwFn = registerSW({
          immediate: false,
          onNeedRefresh() {
            emit({ needRefresh: true });
          },
          onOfflineReady() {
            emit({ offlineReady: true });
          },
          onRegisteredSW(_swUrl, registration) {
            if (!registration) {
              registerFallbackSw();
              return;
            }
            // Check for fresh app builds every 60 minutes while online & visible
            window.setInterval(() => {
              if (navigator.onLine && document.visibilityState === 'visible') {
                void registration.update().catch(() => {});
              }
            }, 60 * 60 * 1000);
          },
          onRegisterError() {
            registerFallbackSw();
          },
        });
      } catch {
        registerFallbackSw();
      }
    } else {
      registerFallbackSw();
    }
  }
}

export async function triggerPwaInstall(): Promise<boolean> {
  const promptEvent = state.deferredPrompt;
  if (!promptEvent) return false;
  try {
    await promptEvent.prompt();
    const { outcome } = await promptEvent.userChoice;
    if (outcome === 'accepted') {
      emit({ isInstalled: true, deferredPrompt: null });
      return true;
    }
  } catch (err) {
    console.warn('Install prompt dismissed:', err);
  }
  return false;
}

export async function applyPwaUpdate(): Promise<void> {
  if (updateSwFn) {
    await updateSwFn(true);
  } else if (typeof window !== 'undefined') {
    window.location.reload();
  }
}

export function dismissPwaUpdate(): void {
  emit({ needRefresh: false });
}

export function dismissOfflineReady(): void {
  emit({ offlineReady: false });
}
