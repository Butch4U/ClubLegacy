import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '../firebase';
import { getLocalDateKey } from '../data/liveOpsCatalog';

export type RewardedAdProvider = 'admob_twa' | 'google_h5_ads' | 'sponsor_preview';

interface AndroidAdMobBridge {
  showRewardedAd: (unitId: string, callbackName: string) => void;
}

interface H5AdBreakOptions {
  type: 'reward';
  name: string;
  beforeReward: (showAdFn: () => void) => void;
  adViewed: () => void;
  adDismissed: () => void;
  adBreakDone?: (placementInfo: { breakStatus?: string }) => void;
}

declare global {
  interface Window {
    AndroidAdMob?: AndroidAdMobBridge;
    adBreak?: (opts: H5AdBreakOptions) => void;
    __clubLegacyAdCallback?: (completed: boolean) => void;
  }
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
 * Returns { handled: true, completed: boolean, provider } if a real ad network handled the placement,
 * or { handled: false, completed: false, provider: 'sponsor_preview' } so the modal runs the 5s interactive preview.
 */
export async function tryShowNativeRewardedAd(rewardMode: string): Promise<{
  handled: boolean;
  completed: boolean;
  provider: RewardedAdProvider;
}> {
  if (typeof window === 'undefined') {
    return { handled: false, completed: false, provider: 'sponsor_preview' };
  }

  // Layer 1: Android TWA native AdMob JS Bridge
  if (window.AndroidAdMob && typeof window.AndroidAdMob.showRewardedAd === 'function') {
    const unitId =
      (import.meta.env.VITE_ADMOB_REWARDED_UNIT_ID as string | undefined) ||
      'ca-app-pub-3940256099942544/5224354917';
    return new Promise((resolve) => {
      let settled = false;
      const finish = (completed: boolean) => {
        if (settled) return;
        settled = true;
        delete window.__clubLegacyAdCallback;
        resolve({ handled: true, completed, provider: 'admob_twa' });
      };

      window.__clubLegacyAdCallback = (completed: boolean) => finish(Boolean(completed));
      try {
        window.AndroidAdMob!.showRewardedAd(unitId, '__clubLegacyAdCallback');
      } catch {
        resolve({ handled: false, completed: false, provider: 'sponsor_preview' });
      }

      // Safety timeout if native bridge never replies
      window.setTimeout(() => {
        if (!settled) {
          settled = true;
          delete window.__clubLegacyAdCallback;
          resolve({ handled: false, completed: false, provider: 'sponsor_preview' });
        }
      }, 15_000);
    });
  }

  // Layer 2: Google H5 Games Ads (AdSense for Games `adBreak`)
  if (typeof window.adBreak === 'function') {
    return new Promise((resolve) => {
      let settled = false;
      const finish = (handled: boolean, completed: boolean) => {
        if (settled) return;
        settled = true;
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
          beforeReward: (showAdFn) => {
            showAdFn();
          },
          adViewed: () => finish(true, true),
          adDismissed: () => finish(true, false),
          adBreakDone: (info) => {
            if (
              info?.breakStatus === 'notReady' ||
              info?.breakStatus === 'frequencyCapped' ||
              info?.breakStatus === 'other'
            ) {
              finish(false, false);
            }
          },
        });
      } catch {
        finish(false, false);
      }

      window.setTimeout(() => finish(false, false), 4_000);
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
    const res = await fetch('/api/ads/verify-reward', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        uid,
        rewardMode: rewardMode.slice(0, 40),
        provider,
        dateKey,
      }),
    });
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
