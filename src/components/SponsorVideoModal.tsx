import React, { useEffect, useRef, useState } from 'react';
import { CheckCircle2, PlayCircle, Radio, X } from 'lucide-react';
import { ASSETS } from '../data/assets';
import {
  detectActiveAdProvider,
  getAdProviderLabel,
  RewardedAdProvider,
  tryShowNativeRewardedAd,
} from '../services/rewardedAds';

export interface SponsorVideoConfig {
  partnerLabel: string;
  title: string;
  headlineRunning: string;
  headlineDone: string;
  descRunning: string;
  descDone: string;
  claimLabel: string;
  image?: string;
}

interface SponsorVideoModalProps {
  open: boolean;
  rewardMode?: string;
  config?: SponsorVideoConfig;
  onClose: () => void;
  onClaimReward: (provider?: RewardedAdProvider) => void;
}

const DEFAULT_CONFIG: SponsorVideoConfig = {
  partnerLabel: 'Club Recovery Partner · Sponsored Spot',
  title: 'Squad Recovery Boost (+5% Stamina)',
  headlineRunning: 'Hydrate. Recover. Dominate.',
  headlineDone: 'Recovery Boost Ready',
  descRunning: 'Watch until the timer finishes to unlock +5% stamina for your entire squad.',
  descDone: 'Every player in your squad is ready to receive +5% stamina.',
  claimLabel: 'Claim +5% Squad Stamina',
  image: ASSETS.campusAerial,
};

const VIDEO_DURATION_SEC = 5;

export const SponsorVideoModal: React.FC<SponsorVideoModalProps> = ({
  open,
  rewardMode = 'stamina',
  config,
  onClose,
  onClaimReward,
}) => {
  const [elapsedMs, setElapsedMs] = useState(0);
  const [activeProvider, setActiveProvider] = useState<RewardedAdProvider>('sponsor_preview');
  const [nativeDismissed, setNativeDismissed] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const copy = config ?? DEFAULT_CONFIG;

  // Keep latest callbacks in refs so parent 1s ticks NEVER tear down or restart the ad timer
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  const onClaimRef = useRef(onClaimReward);
  onClaimRef.current = onClaimReward;

  useEffect(() => {
    if (!open) {
      setElapsedMs(0);
      setNativeDismissed(false);
      setClaiming(false);
      return;
    }

    let cancelled = false;
    let intervalId: number | null = null;
    let fallbackStarted = false;
    let fallbackStartWallMs = 0;
    const totalMs = VIDEO_DURATION_SEC * 1000;
    const initialProvider = detectActiveAdProvider();
    setActiveProvider(initialProvider);
    setElapsedMs(0);
    setNativeDismissed(false);
    setClaiming(false);

    const stopTimer = () => {
      if (intervalId !== null) {
        window.clearInterval(intervalId);
        intervalId = null;
      }
    };

    const tickFallback = () => {
      if (cancelled || !fallbackStarted) return;
      const diff = Math.min(totalMs, Math.max(0, Date.now() - fallbackStartWallMs));
      setElapsedMs(diff);
      if (diff >= totalMs) {
        stopTimer();
      }
    };

    const startFallbackTimer = () => {
      if (cancelled || fallbackStarted) return;
      fallbackStarted = true;
      fallbackStartWallMs = Date.now();
      setActiveProvider('sponsor_preview');
      tickFallback();
      intervalId = window.setInterval(tickFallback, 100);
    };

    // Catch up immediately if browser throttled timers while tab was backgrounded
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        tickFallback();
      }
    };

    if (initialProvider !== 'sponsor_preview') {
      void tryShowNativeRewardedAd(rewardMode)
        .then((result) => {
          if (cancelled) return;
          setActiveProvider(result.provider);
          if (result.handled) {
            if (result.completed) {
              setElapsedMs(totalMs);
            } else {
              setNativeDismissed(true);
            }
          } else {
            startFallbackTimer();
          }
        })
        .catch(() => {
          if (!cancelled) {
            startFallbackTimer();
          }
        });
    } else {
      startFallbackTimer();
    }

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseRef.current();
    };
    window.addEventListener('keydown', handleKey);
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      cancelled = true;
      stopTimer();
      window.removeEventListener('keydown', handleKey);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [open, rewardMode]);

  if (!open) return null;

  const totalMs = VIDEO_DURATION_SEC * 1000;
  const progressPct = Math.min(100, (elapsedMs / totalMs) * 100);
  const secondsLeft = Math.max(0, Math.ceil((totalMs - elapsedMs) / 1000));
  const finished = elapsedMs >= totalMs && !nativeDismissed;

  const handleClaimClick = () => {
    if (!finished || claiming) return;
    setClaiming(true);
    onClaimRef.current(activeProvider);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="sponsor-video-title"
      className="fixed inset-0 z-[60] bg-black/85 backdrop-blur-sm flex items-center justify-center p-2 sm:p-3 overflow-hidden"
    >
      <div className="w-full max-w-xl max-h-full flex flex-col overflow-hidden rounded-xl border-2 border-[#0088FF]/60 bg-[#0D1629] shadow-2xl shadow-[#0088FF]/20">
        {/* Header */}
        <div className="px-4 sm:px-5 py-2.5 sm:py-3.5 border-b border-[#1B2D52] flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-xs font-mono text-[#38BDF8]">{copy.partnerLabel}</p>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#0088FF]/20 border border-[#0088FF]/40 text-[10px] font-mono text-[#38BDF8]">
                <Radio className="w-3 h-3" />
                {getAdProviderLabel(activeProvider)}
              </span>
            </div>
            <h3 id="sponsor-video-title" className="font-display text-lg sm:text-2xl font-bold text-white leading-tight mt-0.5 truncate">
              {copy.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close video player"
            className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-[#1B2D52] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Rewarded Ad / Broadcast Sponsor Video Viewport */}
        <div className="flex-1 min-h-0 overflow-y-auto modal-scroll-body">
          <div className="relative h-44 sm:h-64 bg-[#060B16] overflow-hidden">
            <img
              src={copy.image ?? ASSETS.campusAerial}
              alt="Club matchday partner showcase"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover transition-transform duration-500"
              style={{ transform: `scale(${1 + progressPct * 0.0008})` }}
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#060B16] via-[#060B16]/50 to-transparent" />

            <div className="absolute inset-0 p-4 sm:p-6 flex flex-col justify-between">
              <div className="flex items-center justify-between text-xs font-mono text-slate-200">
                <span>{getAdProviderLabel(activeProvider)}</span>
                <span className="tabular-nums">
                  {nativeDismissed
                    ? 'Dismissed early'
                    : finished
                    ? 'Completed'
                    : `${secondsLeft}s remaining`}
                </span>
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center gap-3">
                  {finished ? (
                    <CheckCircle2 className="w-7 h-7 sm:w-8 sm:h-8 text-[#38BDF8] shrink-0" />
                  ) : (
                    <PlayCircle className="w-7 h-7 sm:w-8 sm:h-8 text-[#FF5733] shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div className="font-display text-xl sm:text-3xl font-bold text-white leading-none truncate">
                      {nativeDismissed
                        ? 'Video Closed Early'
                        : finished
                        ? copy.headlineDone
                        : copy.headlineRunning}
                    </div>
                    <p className="text-xs text-slate-300 mt-1 line-clamp-2">
                      {nativeDismissed
                        ? 'Watch the full rewarded video to claim your bonus.'
                        : finished
                        ? copy.descDone
                        : copy.descRunning}
                    </p>
                  </div>
                </div>

                {/* Video Progress Bar */}
                <div className="w-full h-1.5 bg-slate-800/90 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#0088FF] to-[#FF2800] transition-[width] duration-100"
                    style={{ width: `${progressPct}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-4 sm:px-5 py-3 border-t border-[#1B2D52] flex items-center justify-between gap-3 shrink-0">
          <span className="text-xs text-slate-400">
            {nativeDismissed
              ? 'No reward granted.'
              : finished
              ? 'Reward verified and ready to claim.'
              : 'Closing early will forfeit this reward.'}
          </span>
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-[#1B2D52] text-slate-300 hover:bg-[#1B2D52] transition-colors"
            >
              {finished || nativeDismissed ? 'Close' : 'Cancel'}
            </button>
            <button
              type="button"
              disabled={!finished || claiming}
              onClick={handleClaimClick}
              className="px-4 py-2 text-xs font-bold rounded-lg bg-gradient-to-r from-[#0088FF] to-[#FF2800] text-white hover:brightness-110 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed transition-all whitespace-nowrap"
            >
              {finished
                ? claiming
                  ? 'Claiming...'
                  : copy.claimLabel
                : nativeDismissed
                ? 'Unavailable'
                : `Wait ${secondsLeft}s...`}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
