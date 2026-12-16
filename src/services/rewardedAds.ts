import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { getLocalDateKey } from '../data/liveOpsCatalog';
import { musicEngine } from '../utils/musicEngine';

export type RewardedAdProvider = 'admob_twa' | 'google_h5_ads' | 'sponsor_preview';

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
  }
}

let h5PreloadInitialized = false;
let h5AdsReady = false;

export function initRewardedAds(): void {
  if (typeof window === 'undefined' || h5PreloadInitialized) return;
  h5PreloadInitialized = true;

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
    case 'admob_twa':
      return 'Google AdMob (Android Live)';
    case 'google_h5_ads':
      return 'Google H5 Games Ads (Live)';
    default:
      return 'Sponsor Broadcast Preview';
  }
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
    try {
      await setDoc(doc(db, 'adRewardLogs', logId), {
        uid: currentUser.uid,
        rewardMode: rewardMode.slice(0, 40),
        provider,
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
