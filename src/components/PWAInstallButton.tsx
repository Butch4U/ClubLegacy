import React, { useState, useSyncExternalStore } from 'react';
import { Download, RefreshCw, Smartphone, WifiOff, X } from 'lucide-react';
import {
  applyPwaUpdate,
  dismissPwaUpdate,
  getPwaState,
  isOfficialClubLegacyDownloadHost,
  subscribePwaState,
  triggerPwaInstall,
} from '../utils/pwa';

export function usePWAInstall() {
  const pwa = useSyncExternalStore(subscribePwaState, getPwaState, getPwaState);

  return {
    isInstallable: Boolean(pwa.deferredPrompt),
    isInstalled: pwa.isInstalled,
    isIOS: pwa.isIOS,
    isOnline: pwa.isOnline,
    needRefresh: pwa.needRefresh,
    offlineReady: pwa.offlineReady,
    install: triggerPwaInstall,
  };
}

export function useOnlineStatus(): boolean {
  const pwa = useSyncExternalStore(subscribePwaState, getPwaState, getPwaState);
  return pwa.isOnline;
}

/**
 * App Download button — strictly rendered on https://club-legacy.ai.studio ONLY.
 * Hidden on every other host/origin and when already running as an installed app.
 */
export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showInstallGuide, setShowInstallGuide] = useState(false);

  // Enforce strict official domain allowlist: https://club-legacy.ai.studio ONLY
  if (!isOfficialClubLegacyDownloadHost() || isInstalled) return null;

  const handleDownloadClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (!accepted) return;
      return;
    }
    setShowInstallGuide(true);
  };

  return (
    <>
      <button
        type="button"
        onClick={() => void handleDownloadClick()}
        title="Download Club Legacy App"
        className="px-2.5 py-1.5 rounded-md border border-[#0088FF]/60 bg-[#0088FF]/20 hover:bg-[#0088FF]/30 text-[#38BDF8] text-[11px] font-semibold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
      >
        {isIOS ? (
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
        ) : (
          <Download className="w-3.5 h-3.5 shrink-0" />
        )}
        <span>Download App</span>
      </button>

      {showInstallGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Download Club Legacy App"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowInstallGuide(false);
          }}
          className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-2 sm:p-4 overflow-hidden"
        >
          <div className="w-full max-w-sm max-h-full overflow-y-auto modal-scroll-body rounded-xl border border-[#0088FF]/50 bg-[#0D1629] p-4 sm:p-5 shadow-2xl space-y-3">
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-display text-xl font-bold text-white">Download Club Legacy</h3>
              <button
                type="button"
                onClick={() => setShowInstallGuide(false)}
                aria-label="Exit download guide"
                className="px-2 py-1 rounded-md border border-[#1B2D52] text-xs font-semibold text-slate-300 hover:text-white hover:bg-[#1B2D52] flex items-center gap-1 shrink-0"
              >
                <X className="w-3.5 h-3.5" />
                <span>Exit</span>
              </button>
            </div>
            {isIOS ? (
              <p className="text-xs text-slate-300 leading-relaxed">
                1. Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong> to install Club Legacy in full screen.
              </p>
            ) : (
              <p className="text-xs text-slate-300 leading-relaxed">
                1. Open your browser menu (<strong>⋮</strong> or <strong>Install</strong> icon in the address bar).
                <br />
                2. Select <strong>Install App</strong> or <strong>Add to Home Screen</strong> to launch Club Legacy in full screen.
              </p>
            )}
            <button
              type="button"
              onClick={() => setShowInstallGuide(false)}
              className="w-full py-2 rounded-lg bg-[#0088FF] text-white text-xs font-bold hover:bg-[#1A9BFF] transition-colors"
            >
              Exit
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      title="Offline Mode — Local career data active"
      className="inline-flex items-center gap-1.5 rounded-md border border-[#FF2800]/60 bg-[#FF2800]/15 px-2 py-1 text-[10px] font-semibold text-[#FF7A63] whitespace-nowrap shrink-0"
    >
      <WifiOff className="w-3 h-3 shrink-0" />
      <span className="hidden xl:inline">Offline</span>
    </div>
  );
};

/**
 * In-flow status banner (never floats over sidebar buttons or page controls).
 */
export const PWAStatusBanner: React.FC = () => {
  const { isOnline, needRefresh } = usePWAInstall();
  const [offlineDismissed, setOfflineDismissed] = useState(false);

  const showOffline = !isOnline && !offlineDismissed;
  if (!showOffline && !needRefresh) return null;

  return (
    <div className="w-full border-b border-[#1B2D52] bg-[#0A1326] px-3 sm:px-5 py-1.5 flex flex-wrap items-center justify-between gap-2 shrink-0 z-20">
      {showOffline && (
        <div role="status" className="flex items-center gap-2 text-xs text-slate-100 min-w-0">
          <span className="h-2 w-2 rounded-full bg-[#FF5733] animate-pulse shrink-0" />
          <span className="leading-snug truncate">
            Offline mode — saved career data is active.
          </span>
          <button
            type="button"
            onClick={() => setOfflineDismissed(true)}
            aria-label="Dismiss offline notice"
            className="p-1 rounded text-slate-400 hover:text-white shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {needRefresh && (
        <div role="status" className="flex items-center gap-2 text-xs text-slate-100 ml-auto">
          <RefreshCw className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
          <span className="leading-snug whitespace-nowrap">New version ready</span>
          <button
            type="button"
            onClick={() => void applyPwaUpdate()}
            className="px-2.5 py-1 rounded-md bg-[#0088FF] hover:bg-[#1A9BFF] text-white text-[11px] font-bold shrink-0 transition-colors"
          >
            Update
          </button>
          <button
            type="button"
            onClick={dismissPwaUpdate}
            aria-label="Dismiss update notice"
            className="p-1 rounded text-slate-400 hover:text-white shrink-0"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
