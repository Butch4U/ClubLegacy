import React, { useEffect, useRef, useState } from 'react';
import {
  GOOGLE_ADSENSE_BANNER_SLOT,
  GOOGLE_ADSENSE_CLIENT_ID,
  pushDisplayAdSlot,
} from '../services/rewardedAds';

interface AdBannerSlotProps {
  /** Unique key per placement context (e.g., "club-legacy-web-right-rail") */
  placementId?: string;
  /** Optional explicit AdSense ad unit slot ID */
  slotId?: string;
  /** Compact fixed right-hand vertical rail (120x240, smallest valid AdSense vertical unit) or horizontal banner */
  variant?: 'right-rail' | 'banner';
  /** When true, only renders in standard website browser sessions (never inside Android TWA / installed PWA app) */
  webOnly?: boolean;
}

/**
 * Detects whether the app is running as the website version in a browser tab,
 * excluding installed Google Play Android apps (TWA / WebView) and standalone installed PWAs.
 */
export function isWebsiteBrowserRuntime(): boolean {
  if (typeof window === 'undefined') return false;
  if (window.AndroidAdMob) return false;
  if (typeof document !== 'undefined' && document.referrer.startsWith('android-app://')) {
    return false;
  }
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent || '' : '';
  if (ua.includes('; wv)')) {
    return false;
  }
  const nav = navigator as Navigator & { standalone?: boolean };
  if (nav.standalone === true) return false;
  if (typeof window.matchMedia === 'function') {
    if (
      window.matchMedia('(display-mode: standalone)').matches ||
      window.matchMedia('(display-mode: minimal-ui)').matches ||
      window.matchMedia('(display-mode: window-controls-overlay)').matches
    ) {
      return false;
    }
  }
  return true;
}

/**
 * Policy-compliant fixed-dimension Google AdSense display unit for the website version.
 * - Uses `data-full-width-responsive="false"` and fixed dimensions (`120x240` smallest valid vertical
 *   unit on the right rail) so AdSense NEVER injects `height: auto !important` onto parent flex containers.
 * - NEVER conditionally unmounts or inserts siblings around `<ins>` after mount so React
 *   cannot hit NotFoundError (removeChild/insertBefore) if AdSense mutates the slot DOM.
 */
export const AdBannerSlot: React.FC<AdBannerSlotProps> = React.memo(
  ({
    placementId = 'club-legacy-web-right-rail',
    slotId,
    variant = 'right-rail',
    webOnly = false,
  }) => {
    const [isWebSession, setIsWebSession] = useState<boolean>(() => {
      if (typeof window !== 'undefined' && window.AndroidAdMob) return false;
      return webOnly ? isWebsiteBrowserRuntime() : true;
    });
    const resolvedSlot = (slotId || GOOGLE_ADSENSE_BANNER_SLOT || '').trim();
    const insRef = useRef<HTMLModElement | null>(null);
    const [adStatus, setAdStatus] = useState<'loading' | 'filled' | 'unfilled'>(() =>
      resolvedSlot ? 'loading' : 'unfilled'
    );

    useEffect(() => {
      if (typeof window !== 'undefined' && window.AndroidAdMob) {
        setIsWebSession(false);
        return;
      }
      if (!webOnly) {
        setIsWebSession(true);
        return;
      }
      const update = () => setIsWebSession(isWebsiteBrowserRuntime());
      update();
      const mqStandalone = window.matchMedia?.('(display-mode: standalone)');
      mqStandalone?.addEventListener?.('change', update);
      return () => {
        mqStandalone?.removeEventListener?.('change', update);
      };
    }, [webOnly]);

    useEffect(() => {
      if (!isWebSession || !resolvedSlot) {
        setAdStatus('unfilled');
        return;
      }
      const insEl = insRef.current;
      if (!insEl) return;

      let cancelled = false;
      let retryTimer: number | null = null;
      let watchdogTimer: number | null = null;

      const checkFilled = () => {
        if (cancelled || !insEl) return;
        const status = insEl.getAttribute('data-ad-status');
        if (status === 'filled') {
          setAdStatus('filled');
        } else if (status === 'unfilled') {
          setAdStatus('unfilled');
        }
      };

      const observer = new MutationObserver(checkFilled);
      observer.observe(insEl, {
        attributes: true,
        childList: true,
        attributeFilter: ['data-ad-status', 'data-adsbygoogle-status'],
      });

      const attemptPush = () => {
        if (cancelled || !insEl) return;
        const pushed = pushDisplayAdSlot(insEl);
        if (!pushed && insEl.offsetWidth < 110) {
          retryTimer = window.setTimeout(attemptPush, 500);
        }
      };

      const rafId = window.requestAnimationFrame(attemptPush);
      watchdogTimer = window.setTimeout(() => {
        if (cancelled || !insEl) return;
        const status = insEl.getAttribute('data-ad-status');
        if (status === 'filled') {
          setAdStatus('filled');
        } else {
          setAdStatus('unfilled');
        }
      }, 8_000);

      return () => {
        cancelled = true;
        observer.disconnect();
        window.cancelAnimationFrame(rafId);
        if (retryTimer !== null) window.clearTimeout(retryTimer);
        if (watchdogTimer !== null) window.clearTimeout(watchdogTimer);
      };
    }, [isWebSession, placementId, resolvedSlot, variant]);

    if (!isWebSession || !resolvedSlot) {
      return null;
    }

    const adFilled = adStatus === 'filled';
    const adCollapsed = adStatus === 'unfilled';

    if (variant === 'right-rail') {
      return (
        <aside
          aria-label="Football & Sports Advertisement"
          aria-hidden={adCollapsed}
          data-ad-placement={placementId}
          data-ad-topic="football soccer sports management game"
          className={`landscape-ad-rail shrink-0 h-full bg-[#070E1C] flex flex-col items-center justify-center select-none transition-all duration-300 ${
            adCollapsed
              ? 'w-0 px-0 py-0 border-0 opacity-0 pointer-events-none overflow-hidden'
              : adFilled
                ? 'w-[122px] px-[1px] py-1 border-l border-[#1B2D52] opacity-100'
                : 'w-[122px] px-[1px] py-1 border-l border-[#1B2D52] opacity-0 pointer-events-none'
          }`}
        >
          <span className="text-[8px] font-mono uppercase tracking-[0.14em] text-slate-500 mb-0.5 leading-none">
            Ad
          </span>
          <div className="relative w-[120px] h-[240px] max-h-[calc(100%-14px)] rounded border border-[#1B2D52]/70 bg-[#0B152A]/90 overflow-hidden flex items-center justify-center">
            <div className="relative z-10 w-[120px] h-[240px] max-h-full overflow-hidden">
              {/* Side */}
              <ins
                ref={insRef}
                className="adsbygoogle"
                style={{ display: 'inline-block', width: '120px', height: '240px' }}
                data-ad-client={GOOGLE_ADSENSE_CLIENT_ID}
                data-ad-slot={resolvedSlot}
                data-full-width-responsive="false"
              />
            </div>
          </div>
        </aside>
      );
    }

    if (!resolvedSlot) {
      return null;
    }

    return (
      <aside
        aria-label="Football & Sports Advertisement"
        data-ad-placement={placementId}
        className={`w-full overflow-hidden transition-all duration-300 ${
          adFilled ? 'mt-4 pt-3 border-t border-[#1B2D52]/60 opacity-100' : 'h-0 opacity-0 pointer-events-none'
        }`}
      >
        <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-1.5 text-center">
          Ad
        </div>
        <div className="w-full flex justify-center overflow-hidden">
          <ins
            ref={insRef}
            className="adsbygoogle"
            style={{ display: 'inline-block', width: '100%', maxWidth: '728px', height: '90px' }}
            data-ad-client={GOOGLE_ADSENSE_CLIENT_ID}
            data-ad-slot={resolvedSlot}
            data-full-width-responsive="false"
          />
        </div>
      </aside>
    );
  }
);

AdBannerSlot.displayName = 'AdBannerSlot';
