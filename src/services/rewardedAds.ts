import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { getLocalDateKey } from '../data/liveOpsCatalog';
import { musicEngine } from '../utils/musicEngine';
import {
  detectActiveWebPortal,
  initWebGamePortals,
  requestCrazyGamesRewardedAd,
  requestGameDistributionRewardedAd,
} from './webGamePortals';

export type RewardedAdProvider =
  | 'crazygames_sdk'
  | 'gamedistribution_sdk'
  | 'applixir_web'
  | 'admob_twa'
  | 'google_h5_ads'
  | 'sponsor_preview';

interface AndroidAdMobBridge {
  showRewardedAd: (unitId: string, callbackName: string) => void;
}

interface H5AdBreakOptions {
  type: 'reward' | 'next' | 'browse' | 'pause' | 'start';
  name: string;
  beforeAd?: () => void;
  afterAd?: () => void;
  beforeReward?: (showAdFn: () => void) => void;
  adViewed?: () => void;
  adDismissed?: () => void;
  adBreakDone?: (placementInfo: { breakStatus?: string }) => void;
}

export const GOOGLE_PUBLISHER_ID = 'pub-6347791058416680';
export const GOOGLE_ADSENSE_CLIENT_ID =
  (import.meta.env.VITE_GOOGLE_ADSENSE_CLIENT as string | undefined) ||
  'ca-pub-6347791058416680';
export const GOOGLE_ADSENSE_BANNER_SLOT =
  (import.meta.env.VITE_GOOGLE_ADSENSE_BANNER_SLOT as string | undefined) || '5209922932';
export const ADSTERRA_BANNER_KEY = (
  (import.meta.env.VITE_ADSTERRA_BANNER_KEY as string | undefined) || ''
).trim();
export const ADSTERRA_BANNER_HOST = (
  (import.meta.env.VITE_ADSTERRA_BANNER_HOST as string | undefined) ||
  'www.highperformanceformat.com'
).trim();
export const MONETAG_ZONE_ID = (
  (import.meta.env.VITE_MONETAG_ZONE_ID as string | undefined) || ''
).trim();
export const MONETAG_SCRIPT_SRC = (
  (import.meta.env.VITE_MONETAG_SCRIPT_SRC as string | undefined) || ''
).trim();
export const APPLIXIR_ZONE_ID = (
  (import.meta.env.VITE_APPLIXIR_ZONE_ID as string | undefined) || ''
).trim();
export const APPLIXIR_GAME_ID = (
  (import.meta.env.VITE_APPLIXIR_GAME_ID as string | undefined) || ''
).trim();
export const APPLIXIR_DEV_ID = (
  (import.meta.env.VITE_APPLIXIR_DEV_ID as string | undefined) || ''
).trim();

interface H5AdConfigOptions {
  preloadAdBreaks?: 'on' | 'auto';
  sound?: 'on' | 'off';
  onReady?: () => void;
}

declare global {
  interface Window {
    AndroidAdMob?: AndroidAdMobBridge;
    adBreak?: (opts: H5AdBreakOptions) => void;
    adConfig?: (opts: H5AdConfigOptions) => void;
    adsbygoogle?: unknown[] & { loaded?: boolean };
    __clubLegacyAdCallback?: (completed: boolean) => void;
    invokeApplixirVideoUnit?: (options: {
      zoneId: number;
      devId?: number;
      gameId?: number;
      dMode?: number;
      adStatusCb?: (status: string) => void;
    }) => void;
  }
}

let h5PreloadInitialized = false;
let h5AdsReady = false;

export function initRewardedAds(): void {
  if (typeof window === 'undefined' || h5PreloadInitialized) return;
  h5PreloadInitialized = true;
  initWebGamePortals();

  // Ensure the global adsbygoogle queue & H5 shims always exist
  window.adsbygoogle = window.adsbygoogle || [];
  if (typeof window.adConfig !== 'function') {
    window.adBreak = window.adConfig = function (o: unknown) {
      try {
        window.adsbygoogle?.push(o);
      } catch {
        // Safe no-op when offline or blocked
      }
    };
  }

  try {
    window.adConfig({
      preloadAdBreaks: 'on',
      sound: 'on',
      onReady: () => {
        h5AdsReady = true;
      },
    });
  } catch {
    // Safe no-op if ad script is unavailable
  }
}

/**
 * Safely triggers a single Google AdSense display unit render for a visible <ins class="adsbygoogle"> element.
 */
export function pushDisplayAdSlot(insEl: HTMLElement | null): boolean {
  if (typeof window === 'undefined' || !insEl) return false;
  if (insEl.getAttribute('data-club-ad-pushed') === '1') return false;
  if (insEl.getAttribute('data-adsbygoogle-status')) return false;
  if (insEl.offsetWidth < 110) return false;

  insEl.setAttribute('data-club-ad-pushed', '1');
  try {
    window.adsbygoogle = window.adsbygoogle || [];
    window.adsbygoogle.push({});
    return true;
  } catch {
    return false;
  }
}

if (typeof window !== 'undefined') {
  initRewardedAds();
}

export function detectActiveAdProvider(): RewardedAdProvider {
  if (typeof window !== 'undefined') {
    const portal = detectActiveWebPortal();
    if (portal === 'crazygames') return 'crazygames_sdk';
    if (portal === 'gamedistribution') return 'gamedistribution_sdk';
    if (APPLIXIR_ZONE_ID) return 'applixir_web';
    if (window.AndroidAdMob && typeof window.AndroidAdMob.showRewardedAd === 'function') {
      return 'admob_twa';
    }
    if (typeof window.adBreak === 'function') {
      return 'google_h5_ads';
    }
  }
  return 'sponsor_preview';
}

export function getAdProviderLabel(provider: RewardedAdProvider): string {
  switch (provider) {
    case 'crazygames_sdk':
      return 'CrazyGames Rewarded Video';
    case 'gamedistribution_sdk':
      return 'GameDistribution Rewarded Video';
    case 'applixir_web':
      return 'Web Rewarded Video (AppLixir)';
    case 'admob_twa':
      return 'Google AdMob (Android Live)';
    case 'google_h5_ads':
      return 'Web Rewarded Video';
    default:
      return 'Sponsor Broadcast Preview';
  }
}

let applixirLoadPromise: Promise<boolean> | null = null;

function loadApplixirSdk(): Promise<boolean> {
  if (typeof window === 'undefined' || !APPLIXIR_ZONE_ID) return Promise.resolve(false);
  if (typeof window.invokeApplixirVideoUnit === 'function') return Promise.resolve(true);
  if (applixirLoadPromise) return applixirLoadPromise;

  applixirLoadPromise = new Promise((resolve) => {
    let done = false;
    const finish = (ok: boolean) => {
      if (done) return;
      done = true;
      window.clearTimeout(timer);
      resolve(ok);
    };
    const timer = window.setTimeout(() => finish(false), 8_000);
    const script = document.createElement('script');
    script.id = 'club-legacy-applixir-sdk';
    script.src = 'https://cdn.applixir.com/applixir.sdk3.0m.js';
    script.async = true;
    script.onload = () => finish(typeof window.invokeApplixirVideoUnit === 'function');
    script.onerror = () => finish(false);
    document.head.appendChild(script);
  });

  return applixirLoadPromise;
}

async function tryShowApplixirRewardedAd(): Promise<{ handled: boolean; completed: boolean }> {
  const zoneId = Number(APPLIXIR_ZONE_ID);
  if (!Number.isFinite(zoneId) || zoneId <= 0) return { handled: false, completed: false };
  const ready = await loadApplixirSdk();
  if (!ready || typeof window.invokeApplixirVideoUnit !== 'function') {
    return { handled: false, completed: false };
  }

  // Ensure the AppLixir overlay anchor exists cleanly inside body
  let container = document.getElementById('applixir_vanishing_div');
  if (!container && typeof document !== 'undefined') {
    container = document.createElement('div');
    container.id = 'applixir_vanishing_div';
    container.style.display = 'none';
    const iframe = document.createElement('iframe');
    iframe.id = 'applixir_parent';
    iframe.allow = 'autoplay; fullscreen';
    container.appendChild(iframe);
    document.body.appendChild(container);
  }

  return new Promise((resolve) => {
    let settled = false;
    let rewarded = false;
    const finish = (handled: boolean, completed: boolean) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(watchdog);
      musicEngine.setDucked(false);
      resolve({ handled, completed });
    };
    const watchdog = window.setTimeout(() => finish(false, false), 45_000);

    try {
      musicEngine.setDucked(true);
      const devId = Number(APPLIXIR_DEV_ID);
      const gameId = Number(APPLIXIR_GAME_ID);
      window.invokeApplixirVideoUnit!({
        zoneId,
        ...(Number.isFinite(devId) && devId > 0 ? { devId } : {}),
        ...(Number.isFinite(gameId) && gameId > 0 ? { gameId } : {}),
        dMode: 1,
        adStatusCb: (status: string) => {
          const normalized = String(status || '').toLowerCase();
          if (normalized === 'ad-watched' || normalized === 'fb-watched') {
            rewarded = true;
          } else if (normalized === 'sys-closing') {
            finish(true, rewarded);
          } else if (
            normalized === 'ad-blocker' ||
            normalized === 'network-error' ||
            normalized === 'cors-error' ||
            normalized === 'no-zoneid' ||
            normalized === 'ad-interrupted'
          ) {
            finish(false, false);
          }
        },
      });
    } catch {
      finish(false, false);
    }
  });
}

/**
 * Attempts to trigger a native Android AdMob or Google H5 Games Ads rewarded placement.
 * Includes strict startup & playback watchdogs + audio ducking so an ad placement can never hang or overlap audio.
 * Falls back smoothly to { handled: false, provider: 'sponsor_preview' } so the 5s interactive preview runs.
 */
export async function tryShowNativeRewardedAd(rewardMode: string): Promise<{
  handled: boolean;
  completed: boolean;
  provider: RewardedAdProvider;
}> {
  if (typeof window === 'undefined') {
    return { handled: false, completed: false, provider: 'sponsor_preview' };
  }

  initRewardedAds();

  // Layer 0A: CrazyGames SDK v3 Rewarded Video
  const portal = detectActiveWebPortal();
  if (portal === 'crazygames') {
    const cg = await requestCrazyGamesRewardedAd();
    if (cg.handled) {
      return { handled: true, completed: cg.completed, provider: 'crazygames_sdk' };
    }
  }

  // Layer 0B: GameDistribution SDK Rewarded Video
  if (portal === 'gamedistribution') {
    const gd = await requestGameDistributionRewardedAd();
    if (gd.handled) {
      return { handled: true, completed: gd.completed, provider: 'gamedistribution_sdk' };
    }
  }

  // Layer 0C: AppLixir HTML5 Web Rewarded Video (works on standalone github.io)
  if (portal === 'standalone' && APPLIXIR_ZONE_ID) {
    const applixir = await tryShowApplixirRewardedAd();
    if (applixir.handled) {
      return { handled: true, completed: applixir.completed, provider: 'applixir_web' };
    }
  }

  // Layer 1: Android TWA native AdMob JS Bridge
  if (window.AndroidAdMob && typeof window.AndroidAdMob.showRewardedAd === 'function') {
    const unitId =
      (import.meta.env.VITE_ADMOB_REWARDED_UNIT_ID as string | undefined) ||
      'ca-app-pub-3940256099942544/5224354917';
    return new Promise((resolve) => {
      let settled = false;
      let timerId: number | null = null;
      musicEngine.setDucked(true);
      const finish = (handled: boolean, completed: boolean) => {
        if (settled) return;
        settled = true;
        if (timerId !== null) window.clearTimeout(timerId);
        delete window.__clubLegacyAdCallback;
        musicEngine.setDucked(false);
        resolve({
          handled,
          completed,
          provider: handled ? 'admob_twa' : 'sponsor_preview',
        });
      };

      window.__clubLegacyAdCallback = (completed: boolean) => finish(true, Boolean(completed));
      try {
        window.AndroidAdMob!.showRewardedAd(unitId, '__clubLegacyAdCallback');
      } catch {
        finish(false, false);
        return;
      }

      // Safety watchdog if native bridge never replies
      timerId = window.setTimeout(() => finish(false, false), 15_000);
    });
  }

  // Layer 2: Google H5 Games Ads (AdSense for Games `adBreak`)
  if (typeof window.adBreak === 'function') {
    return new Promise((resolve) => {
      let settled = false;
      let startupTimerId: number | null = null;
      let playbackWatchdogId: number | null = null;

      const finish = (handled: boolean, completed: boolean) => {
        if (settled) return;
        settled = true;
        if (startupTimerId !== null) window.clearTimeout(startupTimerId);
        if (playbackWatchdogId !== null) window.clearTimeout(playbackWatchdogId);
        musicEngine.setDucked(false);
        resolve({
          handled,
          completed,
          provider: handled ? 'google_h5_ads' : 'sponsor_preview',
        });
      };

      try {
        window.adBreak!({
          type: 'reward',
          name: `club_legacy_${rewardMode}`,
          beforeAd: () => {
            musicEngine.setDucked(true);
          },
          afterAd: () => {
            musicEngine.setDucked(false);
          },
          beforeReward: (showAdFn) => {
            // Ad is ready and opening — switch from startup timeout to playback watchdog
            if (startupTimerId !== null) {
              window.clearTimeout(startupTimerId);
              startupTimerId = null;
            }
            playbackWatchdogId = window.setTimeout(() => finish(false, false), 30_000);
            try {
              showAdFn();
            } catch {
              finish(false, false);
            }
          },
          adViewed: () => finish(true, true),
          adDismissed: () => finish(true, false),
          adBreakDone: (info) => {
            const status = info?.breakStatus;
            if (status === 'viewed') {
              finish(true, true);
            } else if (status === 'dismissed') {
              finish(true, false);
            } else {
              // notReady, frequencyCapped, ignored, timeout, error, other -> fallback smoothly
              finish(false, false);
            }
          },
        });
      } catch {
        finish(false, false);
        return;
      }

      // If H5 SDK doesn't open an ad promptly (or is offline/blocked), fall back cleanly to 5s Sponsor Preview
      const sdkLoaded = h5AdsReady || Boolean(window.adsbygoogle?.loaded);
      startupTimerId = window.setTimeout(() => finish(false, false), sdkLoaded ? 3_500 : 1_400);
    });
  }

  // Layer 3: Interactive 5s Sponsor Broadcast Preview inside SponsorVideoModal
  return { handled: false, completed: false, provider: 'sponsor_preview' };
}

export async function verifyAndLogAdReward(
  rewardMode: string,
  provider: RewardedAdProvider
): Promise<{ allowed: boolean; serverCountToday: number }> {
  const dateKey = getLocalDateKey();
  const uid = auth.currentUser?.uid || 'guest_local';

  let allowed = true;
  let serverCountToday = 0;

  try {
    const controller = new AbortController();
    const timeoutId = window.setTimeout(() => controller.abort(), 5_000);
    const res = await fetch('/api/ads/verify-reward', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        uid,
        rewardMode: rewardMode.slice(0, 40),
        provider,
        dateKey,
      }),
    });
    window.clearTimeout(timeoutId);
    const data = await res.json();
    if (res.status === 429) {
      return { allowed: false, serverCountToday: Number(data.countToday || 30) };
    }
    if (res.ok && data.ok) {
      allowed = Boolean(data.allowed);
      serverCountToday = Number(data.countToday || 1);
    }
  } catch (err) {
    console.warn('Ad reward verification notice:', err);
  }

  // Log immutable completion in Firestore /adRewardLogs when signed in
  const currentUser = auth.currentUser;
  if (allowed && currentUser) {
    const logId = `ad_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
    const firestoreProvider =
      provider === 'crazygames_sdk' ||
      provider === 'gamedistribution_sdk' ||
      provider === 'applixir_web'
        ? 'google_h5_ads'
        : provider;
    try {
      await setDoc(doc(db, 'adRewardLogs', logId), {
        uid: currentUser.uid,
        rewardMode: rewardMode.slice(0, 40),
        provider: firestoreProvider,
        dateKey,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.CREATE, `adRewardLogs/${logId}`);
      } catch {
        // Logged to console
      }
    }
  }

  return { allowed, serverCountToday };
}
