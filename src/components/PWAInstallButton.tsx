import React, { useState, useSyncExternalStore } from 'react';
import { Download, RefreshCw, Smartphone, WifiOff, X } from 'lucide-react';
import {
  applyPwaUpdate,
  dismissPwaUpdate,
  getPwaState,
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

export const PWAInstallButton: React.FC = () => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        title="Install Club Legacy App"
        className="px-2.5 py-1.5 rounded-md border border-[#0088FF]/55 bg-[#0088FF]/20 hover:bg-[#0088FF]/30 text-[#38BDF8] text-[11px] font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden sm:inline">Install App</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          title="Install on iPhone / iPad"
          className="px-2.5 py-1.5 rounded-md border border-[#0088FF]/50 bg-[#0D1629] hover:border-[#0088FF] text-[#38BDF8] text-[11px] font-semibold flex items-center gap-1.5 whitespace-nowrap transition-colors"
        >
          <Smartphone className="w-3.5 h-3.5 shrink-0" />
          <span className="hidden sm:inline">Install</span>
        </button>

        {showIOSGuide && (
          <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/80 p-4">
            <div className="w-full max-w-sm rounded-xl border border-[#0088FF]/50 bg-[#0D1629] p-5 shadow-2xl space-y-3">
              <h3 className="font-display text-xl font-bold text-white">Install Club Legacy</h3>
              <p className="text-xs text-slate-300 leading-relaxed">
                1. Tap the <strong>Share</strong> icon in Safari&apos;s toolbar.
                <br />
                2. Scroll down and tap <strong>Add to Home Screen</strong>.
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full py-2 rounded-lg bg-[#0088FF] text-white text-xs font-bold hover:bg-[#1A9BFF] transition-colors"
              >
                Close
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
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

export const PWAStatusBanner: React.FC = () => {
  const { isOnline, needRefresh } = usePWAInstall();

  if (isOnline && !needRefresh) return null;

  return (
    <div className="fixed bottom-3 left-3 z-[65] flex flex-col gap-2 max-w-xs">
      {!isOnline && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-xl border border-[#FF2800]/55 bg-[#0D1629]/95 backdrop-blur px-3 py-2 text-xs text-slate-100 shadow-xl"
        >
          <span className="h-2 w-2 rounded-full bg-[#FF5733] animate-pulse shrink-0" />
          <span className="leading-snug">
            Offline mode — saved career data is active.
          </span>
        </div>
      )}

      {needRefresh && (
        <div
          role="status"
          className="flex items-center gap-2.5 rounded-xl border border-[#0088FF]/60 bg-[#0D1629]/95 backdrop-blur px-3 py-2 text-xs text-slate-100 shadow-xl"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
          <span className="flex-1 leading-snug">New version ready</span>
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
