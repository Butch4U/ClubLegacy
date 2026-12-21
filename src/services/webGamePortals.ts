// Web Game Portal SDK Integrations: CrazyGames SDK v3 & GameDistribution SDK
// Auto-activates when hosted on CrazyGames, GameDistribution, or configured via public env vars.
// Safe zero-overhead no-op on standalone web / GitHub Pages when not inside a portal.

import { musicEngine } from '../utils/musicEngine';

export type ActiveWebPortal = 'crazygames' | 'gamedistribution' | 'standalone';

interface CrazyGamesAdCallbacks {
  adStarted?: () => void;
  adFinished?: () => void;
  adError?: (error: unknown) => void;
}

interface CrazyGamesBannerOptions {
  id: string;
  width: number;
  height: number;
}

interface CrazyGamesSDKv3 {
  init?: () => Promise<void>;
  environment?: string;
  game?: {
    gameplayStart?: () => void;
    gameplayStop?: () => void;
    happytime?: () => void;
    loadingStart?: () => void;
    loadingStop?: () => void;
  };
  ad?: {
    requestAd?: (type: 'midgame' | 'rewarded', callbacks?: CrazyGamesAdCallbacks) => void;
  };
  banner?: {
    requestBanner?: (options: CrazyGamesBannerOptions) => Promise<void> | void;
    requestResponsiveBanner?: (containerId: string) => Promise<void> | void;
    clearBanner?: (containerId: string) => void;
  };
}

interface GameDistributionSDK {
  showAd?: (type?: 'interstitial' | 'rewarded') => Promise<void>;
  preloadAd?: (type?: 'interstitial' | 'rewarded') => Promise<void>;
}

declare global {
  interface Window {
    CrazyGames?: {
      SDK?: CrazyGamesSDKv3;
    };
    gdsdk?: GameDistributionSDK;
    GD_OPTIONS?: {
      gameId: string;
      onEvent?: (event: { name?: string; message?: string }) => void;
    };
  }
}

export const GAMEDISTRIBUTION_GAME_ID = (
  (import.meta.env.VITE_GAMEDISTRIBUTION_GAME_ID as string | undefined) || ''
).trim();

let portalInitStarted = false;
let crazyGamesReadyPromise: Promise<boolean> | null = null;
let gdReadyPromise: Promise<boolean> | null = null;
let gdRewardResolve: ((result: { handled: boolean; completed: boolean }) => void) | null = null;
let gdRewardedCompletedFlag = false;

function isCrazyGamesHost(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.CrazyGames?.SDK) return true;
  try {
    const host = window.location.hostname.toLowerCase();
    const ref = (document.referrer || '').toLowerCase();
    return (
      host.includes('crazygames') ||
      host.includes('1001juegos') ||
      ref.includes('crazygames') ||
      ref.includes('1001juegos')
    );
  } catch {
    return false;
  }
}

function isGameDistributionHost(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.gdsdk) return true;
  if (GAMEDISTRIBUTION_GAME_ID) return true;
  try {
    const host = window.location.hostname.toLowerCase();
    const ref = (document.referrer || '').toLowerCase();
    return host.includes('gamedistribution.com') || ref.includes('gamedistribution.com');
  } catch {
    return false;
  }
}

export function detectActiveWebPortal(): ActiveWebPortal {
  if (isCrazyGamesHost()) return 'crazygames';
  if (isGameDistributionHost()) return 'gamedistribution';
  return 'standalone';
}

function loadScriptOnce(id: string, src: string, timeoutMs = 8_000): Promise<boolean> {
  if (typeof document === 'undefined') return Promise.resolve(false);
  const existing = document.getElementById(id) as HTMLScriptElement | null;
  if (existing && existing.getAttribute('data-loaded') === '1') {
    return Promise.resolve(true);
  }

  return new Promise((resolve) => {
    let done = false;
    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      resolve(ok);
    };
    const timer = window.setTimeout(() => finish(false), timeoutMs);

    const script = existing || document.createElement('script');
    script.id = id;
    script.src = src;
    script.async = true;
    script.onload = () => {
      script.setAttribute('data-loaded', '1');
      finish(true);
    };
    script.onerror = () => finish(false);
    if (!existing) {
      document.head.appendChild(script);
    }
  });
}

export function initCrazyGamesSdk(): Promise<boolean> {
  if (typeof window === 'undefined' || !isCrazyGamesHost()) {
    return Promise.resolve(false);
  }
  if (crazyGamesReadyPromise) return crazyGamesReadyPromise;

  crazyGamesReadyPromise = (async () => {
    const loaded =
      Boolean(window.CrazyGames?.SDK) ||
      (await loadScriptOnce(
        'club-legacy-crazygames-sdk',
        'https://sdk.crazygames.com/crazygames-sdk-v3.js'
      ));
    if (!loaded || !window.CrazyGames?.SDK) return false;
    try {
      if (typeof window.CrazyGames.SDK.init === 'function') {
        await window.CrazyGames.SDK.init();
      }
      return true;
    } catch {
      return Boolean(window.CrazyGames?.SDK?.ad);
    }
  })();

  return crazyGamesReadyPromise;
}

export function initGameDistributionSdk(): Promise<boolean> {
  if (typeof window === 'undefined' || !isGameDistributionHost()) {
    return Promise.resolve(false);
  }
  if (gdReadyPromise) return gdReadyPromise;

  gdReadyPromise = (async () => {
    const gameId = GAMEDISTRIBUTION_GAME_ID;
    if (!window.gdsdk && !gameId) {
      return false;
    }

    if (!window.GD_OPTIONS && gameId) {
      window.GD_OPTIONS = {
        gameId,
        onEvent: (event) => {
          const name = event?.name || '';
          if (name === 'SDK_GAME_PAUSE') {
            musicEngine.setDucked(true);
          } else if (name === 'SDK_REWARDED_WATCH_COMPLETE') {
            gdRewardedCompletedFlag = true;
          } else if (name === 'SDK_GAME_START') {
            musicEngine.setDucked(false);
            if (gdRewardResolve) {
              const resolver = gdRewardResolve;
              const completed = gdRewardedCompletedFlag;
              gdRewardResolve = null;
              gdRewardedCompletedFlag = false;
              resolver({ handled: true, completed });
            }
          }
        },
      };
    }

    if (window.gdsdk) return true;

    const loaded = await loadScriptOnce(
      'club-legacy-gamedistribution-sdk',
      'https://html5.api.gamedistribution.com/main.min.js'
    );
    return loaded && Boolean(window.gdsdk);
  })();

  return gdReadyPromise;
}

export function initWebGamePortals(): void {
  if (portalInitStarted || typeof window === 'undefined') return;
  portalInitStarted = true;
  if (isCrazyGamesHost()) {
    void initCrazyGamesSdk();
  } else if (isGameDistributionHost()) {
    void initGameDistributionSdk();
  }
}

export function notifyPortalGameplayStart(): void {
  try {
    window.CrazyGames?.SDK?.game?.gameplayStart?.();
  } catch {
    // ignore outside CrazyGames
  }
}

export function notifyPortalGameplayStop(): void {
  try {
    window.CrazyGames?.SDK?.game?.gameplayStop?.();
  } catch {
    // ignore outside CrazyGames
  }
}

export function notifyPortalHappyTime(): void {
  try {
    window.CrazyGames?.SDK?.game?.happytime?.();
  } catch {
    // ignore outside CrazyGames
  }
}

export async function requestCrazyGamesRewardedAd(): Promise<{
  handled: boolean;
  completed: boolean;
}> {
  if (!isCrazyGamesHost()) return { handled: false, completed: false };
  const ready = await initCrazyGamesSdk();
  const sdk = window.CrazyGames?.SDK;
  if (!ready || !sdk?.ad?.requestAd) {
    return { handled: false, completed: false };
  }

  return new Promise((resolve) => {
    let settled = false;
    let watchdog: number | null = null;

    const finish = (handled: boolean, completed: boolean) => {
      if (settled) return;
      settled = true;
      if (watchdog !== null) window.clearTimeout(watchdog);
      musicEngine.setDucked(false);
      resolve({ handled, completed });
    };

    watchdog = window.setTimeout(() => finish(false, false), 10_000);

    try {
      sdk.ad!.requestAd!('rewarded', {
        adStarted: () => {
          musicEngine.setDucked(true);
          if (watchdog !== null) {
            window.clearTimeout(watchdog);
            watchdog = window.setTimeout(() => finish(false, false), 45_000);
          }
        },
        adFinished: () => finish(true, true),
        adError: () => finish(false, false),
      });
    } catch {
      finish(false, false);
    }
  });
}

export async function requestGameDistributionRewardedAd(): Promise<{
  handled: boolean;
  completed: boolean;
}> {
  if (!isGameDistributionHost()) return { handled: false, completed: false };
  const ready = await initGameDistributionSdk();
  if (!ready || !window.gdsdk?.showAd) {
    return { handled: false, completed: false };
  }

  return new Promise((resolve) => {
    let settled = false;
    const finish = (handled: boolean, completed: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(watchdog);
      if (gdRewardResolve) {
        gdRewardResolve = null;
      }
      gdRewardedCompletedFlag = false;
      musicEngine.setDucked(false);
      resolve({ handled, completed });
    };

    const watchdog = window.setTimeout(() => finish(false, false), 40_000);
    gdRewardedCompletedFlag = false;
    gdRewardResolve = (res) => finish(res.handled, res.completed);

    musicEngine.setDucked(true);
    void Promise.resolve(window.gdsdk!.showAd!('rewarded'))
      .then(() => {
        // Give SDK_REWARDED_WATCH_COMPLETE / SDK_GAME_START a brief tick to settle
        window.setTimeout(() => {
          if (!settled) {
            finish(true, gdRewardedCompletedFlag);
          }
        }, 400);
      })
      .catch(() => finish(false, false));
  });
}

export async function requestCrazyGamesSideBanner(containerId: string): Promise<boolean> {
  if (!isCrazyGamesHost()) return false;
  const ready = await initCrazyGamesSdk();
  const bannerApi = window.CrazyGames?.SDK?.banner;
  if (!ready || !bannerApi) return false;
  try {
    if (typeof bannerApi.requestResponsiveBanner === 'function') {
      await bannerApi.requestResponsiveBanner(containerId);
      return true;
    }
    if (typeof bannerApi.requestBanner === 'function') {
      await bannerApi.requestBanner({ id: containerId, width: 160, height: 600 });
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function clearCrazyGamesSideBanner(containerId: string): void {
  try {
    window.CrazyGames?.SDK?.banner?.clearBanner?.(containerId);
  } catch {
    // ignore
  }
}
