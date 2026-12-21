import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ADSTERRA_BANNER_HOST,
  ADSTERRA_BANNER_KEY,
  GOOGLE_ADSENSE_BANNER_SLOT,
  GOOGLE_ADSENSE_CLIENT_ID,
  MONETAG_SCRIPT_SRC,
  MONETAG_ZONE_ID,
  pushDisplayAdSlot,
} from '../services/rewardedAds';
import {
  clearCrazyGamesSideBanner,
  detectActiveWebPortal,
  requestCrazyGamesSideBanner,
} from '../services/webGamePortals';

interface AdBannerSlotProps {
  /** Unique key per placement context (e.g., "club-legacy-web-right-rail") */
  placementId?: string;
  /** Optional explicit AdSense ad unit slot ID */
  slotId?: string;
  /** Compact fixed right-hand vertical rail or horizontal banner */
  variant?: 'right-rail' | 'banner';
  /** When true, only renders in standard website browser sessions (never inside Android TWA / installed PWA app) */
  webOnly?: boolean;
}

const MONETAG_SCRIPT_ID = 'club-legacy-monetag-tag';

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

function sanitizeAdKey(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 64);
}

function sanitizeAdHost(raw: string): string {
  return raw.replace(/[^a-zA-Z0-9.-]/g, '').slice(0, 120) || 'www.highperformanceformat.com';
}

function buildAdsterraIframeHtml(bannerKey: string, host: string): string {
  const safeKey = sanitizeAdKey(bannerKey);
  const safeHost = sanitizeAdHost(host);
  return `<!doctype html><html><head><meta charset="utf-8"/><style>html,body{margin:0;padding:0;width:160px;height:300px;overflow:hidden;background:#0B152A;display:flex;align-items:center;justify-content:center;}</style></head><body><script type="text/javascript">atOptions={'key':'${safeKey}','format':'iframe','height':300,'width':160,'params':{}};</script><script type="text/javascript" src="https://${safeHost}/${safeKey}/invoke.js"></script></body></html>`;
}

/**
 * Multi-network compact right-rail display ad unit:
 * 1. CrazyGames Portal Banner (auto-active on CrazyGames)
 * 2. Adsterra compact 160x300 scaled to 120x225 inside a sandboxed iframe (works on github.io)
 * 3. Monetag lightweight async web tag (works on github.io)
 * 4. Google AdSense compact 120x240 display unit (auto-collapses to 0px if unfilled)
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
    const portal = useMemo(() => detectActiveWebPortal(), []);
    const safeAdsterraKey = sanitizeAdKey(ADSTERRA_BANNER_KEY);
    const safeAdsterraHost = sanitizeAdHost(ADSTERRA_BANNER_HOST);
    const resolvedSlot = (slotId || GOOGLE_ADSENSE_BANNER_SLOT || '').trim();
    const crazyBannerContainerId = 'club-legacy-cg-side-banner';

    const insRef = useRef<HTMLModElement | null>(null);
    const [adStatus, setAdStatus] = useState<'loading' | 'filled' | 'unfilled'>(() =>
      resolvedSlot ? 'loading' : 'unfilled'
    );
    const [crazyBannerReady, setCrazyBannerReady] = useState(false);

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

    // Optional Monetag web tag loader (works on github.io when VITE_MONETAG_ZONE_ID or VITE_MONETAG_SCRIPT_SRC is set)
    useEffect(() => {
      if (!isWebSession || variant !== 'right-rail') return;
      if (portal !== 'standalone') return;
      if (!MONETAG_ZONE_ID && !MONETAG_SCRIPT_SRC) return;
      if (typeof document === 'undefined' || document.getElementById(MONETAG_SCRIPT_ID)) return;

      const script = document.createElement('script');
      script.id = MONETAG_SCRIPT_ID;
      script.async = true;
      script.setAttribute('data-cfasync', 'false');
      if (MONETAG_SCRIPT_SRC && MONETAG_SCRIPT_SRC.startsWith('https://')) {
        script.src = MONETAG_SCRIPT_SRC;
      } else if (MONETAG_ZONE_ID) {
        const safeZone = sanitizeAdKey(MONETAG_ZONE_ID);
        if (!safeZone) return;
        script.src = 'https://alwingulla.com/88/tag.min.js';
        script.setAttribute('data-zone', safeZone);
      } else {
        return;
      }
      document.head.appendChild(script);
    }, [isWebSession, portal, variant]);

    // CrazyGames native portal side banner
    useEffect(() => {
      if (!isWebSession || variant !== 'right-rail' || portal !== 'crazygames') return;
      let active = true;
      void requestCrazyGamesSideBanner(crazyBannerContainerId).then((ok) => {
        if (active) setCrazyBannerReady(ok);
      });
      return () => {
        active = false;
        clearCrazyGamesSideBanner(crazyBannerContainerId);
      };
    }, [isWebSession, portal, variant]);

    // Google AdSense fallback (only when neither CrazyGames nor Adsterra banner is active)
    const shouldUseAdSense =
      isWebSession &&
      portal === 'standalone' &&
      !safeAdsterraKey &&
      Boolean(resolvedSlot);

    useEffect(() => {
      if (!shouldUseAdSense) {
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
    }, [shouldUseAdSense, placementId, resolvedSlot, variant]);

    const adsterraDoc = useMemo(
      () => (safeAdsterraKey ? buildAdsterraIframeHtml(safeAdsterraKey, safeAdsterraHost) : ''),
      [safeAdsterraKey, safeAdsterraHost]
    );

    if (!isWebSession) {
      return null;
    }

    // Mode 1: CrazyGames Side Banner (auto-active on CrazyGames portal)
    if (variant === 'right-rail' && portal === 'crazygames') {
      return (
        <aside
          aria-label="Advertisement"
          aria-hidden={!crazyBannerReady}
          data-ad-placement={`${placementId}-crazygames`}
          className={`landscape-ad-rail shrink-0 h-full bg-[#070E1C] flex flex-col items-center justify-center select-none transition-all duration-300 ${
            crazyBannerReady
              ? 'w-[126px] px-[3px] py-1 border-l border-[#1B2D52] opacity-100'
              : 'w-0 px-0 py-0 border-0 opacity-0 pointer-events-none overflow-hidden'
          }`}
        >
          <span className="text-[8px] font-mono uppercase tracking-[0.14em] text-slate-500 mb-0.5 leading-none">
            Ad
          </span>
          <div
            id={crazyBannerContainerId}
            className="w-[120px] h-[240px] max-h-[calc(100%-14px)] overflow-hidden rounded border border-[#1B2D52]/70 bg-[#0B152A]/90 flex items-center justify-center"
          />
        </aside>
      );
    }

    // Mode 2: Adsterra Compact Right-Rail Banner (works directly on github.io with 0 € cost)
    if (variant === 'right-rail' && safeAdsterraKey) {
      return (
        <aside
          aria-label="Advertisement"
          data-ad-placement={`${placementId}-adsterra`}
          className="landscape-ad-rail w-[122px] shrink-0 h-full px-[1px] py-1 border-l border-[#1B2D52] bg-[#070E1C] flex flex-col items-center justify-center select-none"
        >
          <span className="text-[8px] font-mono uppercase tracking-[0.14em] text-slate-500 mb-0.5 leading-none">
            Ad
          </span>
          <div className="relative w-[120px] h-[225px] max-h-[calc(100%-14px)] rounded border border-[#1B2D52]/70 bg-[#0B152A]/90 overflow-hidden">
            <iframe
              title="Sponsored Display"
              srcDoc={adsterraDoc}
              sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-top-navigation-by-user-activation"
              scrolling="no"
              frameBorder={0}
              width={160}
              height={300}
              style={{
                width: '160px',
                height: '300px',
                border: 0,
                transform: 'scale(0.75)',
                transformOrigin: 'top left',
                display: 'block',
              }}
            />
          </div>
        </aside>
      );
    }

    if (!shouldUseAdSense) {
      return null;
    }

    const adFilled = adStatus === 'filled';
    const adCollapsed = adStatus === 'unfilled';

    // Mode 3: Google AdSense Compact Right-Rail (auto-collapses to 0px if unfilled)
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
