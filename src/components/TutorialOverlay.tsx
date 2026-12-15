import React, { useState } from 'react';
import {
  ArrowLeftRight,
  Building2,
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  Eye,
  LayoutDashboard,
  SkipForward,
  Trophy,
  Users,
  X,
} from 'lucide-react';
import { GameLogo } from './GameLogo';

export type TutorialTabId =
  | 'overview'
  | 'squad'
  | 'scouting'
  | 'transfers'
  | 'training'
  | 'campus'
  | 'competitions';

interface TutorialStep {
  tab: TutorialTabId;
  title: string;
  summary: string;
  tip: string;
  icon: React.FC<{ className?: string }>;
}

const TUTORIAL_STEPS: TutorialStep[] = [
  {
    tab: 'overview',
    title: 'Welcome to Your Club Hub',
    summary:
      'Your Club Hub shows your next match, league rank, budget, and manager inbox. Attending live matches on the touchline gives your team a real +6% possession edge.',
    tip: 'Look for small (?) icons across every screen whenever you want a quick explanation of how a feature works.',
    icon: LayoutDashboard,
  },
  {
    tab: 'squad',
    title: 'Squad, Lineup & Tactical Suggestions',
    summary:
      'Pick your formation, line instructions, mentality, passing, and pressing. Smart team settings can beat stronger opponents — tap "Suggest Team Settings" anytime for tailored coaching advice.',
    tip: 'Watch starter stamina and use Auto-Pick or manual swaps before kickoff so tired players do not fade late.',
    icon: Users,
  },
  {
    tab: 'scouting',
    title: 'Scout Rivals Before Kickoff',
    summary:
      'Analyze your next opponent’s formation, pace, and weak lines. Scouting unlocks a real matchday tactical boost and reveals counter-tactics.',
    tip: 'Even a free pre-match scout report gives a noticeable edge in tight away matches.',
    icon: Eye,
  },
  {
    tab: 'transfers',
    title: 'Live 4-Minute Transfer Auctions',
    summary:
      'Bid against other managers in real-time 4-minute auctions. Any bid placed in the final 10 seconds extends the clock so everyone gets a fair chance to respond.',
    tip: 'Watch for red PRODIGY tags — young talents with huge upside and faster XP growth.',
    icon: ArrowLeftRight,
  },
  {
    tab: 'training',
    title: 'Training Drills & Youth Academy',
    summary:
      'Choose daily training focus to level up players while protecting stamina, and promote Youth Academy stars with red special traits once they hit 100% readiness.',
    tip: 'Switch to Recovery & Light drills when your starters drop below 65% stamina.',
    icon: Dumbbell,
  },
  {
    tab: 'campus',
    title: 'Stadium, Tickets & Fan Power',
    summary:
      'Expand your stadium and tune your ticket price carefully. Fair ticket prices pack the stands — larger home crowds directly boost both matchday income and your home-ground win chance!',
    tip: 'Keep facilities maintained near 100% condition so you never lose training or revenue bonuses.',
    icon: Building2,
  },
  {
    tab: 'competitions',
    title: 'Leagues, Cups & GOAT Challenge',
    summary:
      'Fight for your 12-team league title, lift Knockout Cups, and compete in the monthly 100-team GOAT League for cash prizes, rare badges, and elite Stadium Sponsors.',
    tip: 'You are ready to manage! You can reopen this guide anytime from the sidebar.',
    icon: Trophy,
  },
];

interface TutorialOverlayProps {
  open: boolean;
  onNavigateTab: (tab: TutorialTabId) => void;
  onClose: (markCompleted: boolean) => void;
}

export const TutorialOverlay: React.FC<TutorialOverlayProps> = ({
  open,
  onNavigateTab,
  onClose,
}) => {
  const [stepIndex, setStepIndex] = useState(0);

  if (!open) return null;

  const current = TUTORIAL_STEPS[stepIndex] ?? TUTORIAL_STEPS[0];
  const Icon = current.icon;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === TUTORIAL_STEPS.length - 1;

  const goToStep = (nextIdx: number) => {
    const clamped = Math.max(0, Math.min(TUTORIAL_STEPS.length - 1, nextIdx));
    setStepIndex(clamped);
    onNavigateTab(TUTORIAL_STEPS[clamped].tab);
  };

  const handleSkip = () => {
    setStepIndex(0);
    onClose(true);
  };

  return (
    <div
      className="fixed inset-0 z-[75] bg-[#040812]/72 backdrop-blur-[2px] flex items-center justify-center p-2 sm:p-4 overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutorial-step-title"
    >
      <div className="w-full max-w-lg max-h-full flex flex-col rounded-2xl border border-[#0088FF]/60 bg-[#081122] text-slate-100 shadow-2xl shadow-black/80 overflow-hidden">
        {/* Top Bar with Skip Tutorial button */}
        <div className="px-4 sm:px-5 py-3 border-b border-[#1B2D52] bg-[#0B162C] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <GameLogo size={28} className="rounded-md shrink-0" />
            <div className="min-w-0">
              <div className="text-[11px] font-mono text-[#38BDF8] tabular-nums">
                Manager Guide · Step {stepIndex + 1} of {TUTORIAL_STEPS.length}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleSkip}
              className="px-2.5 py-1.5 rounded-lg border border-slate-700 hover:border-[#FF2800]/60 bg-[#101C36] hover:bg-[#FF2800]/15 text-xs font-semibold text-slate-200 hover:text-white transition-colors inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <SkipForward className="w-3.5 h-3.5 text-[#FF5733]" />
              <span>Skip</span>
            </button>
            <button
              type="button"
              onClick={handleSkip}
              aria-label="Exit tutorial"
              className="px-2.5 py-1.5 rounded-lg border border-[#FF2800]/55 bg-[#FF2800]/15 text-[#FF7A63] hover:bg-[#FF2800]/25 text-xs font-bold inline-flex items-center gap-1 transition-colors"
            >
              <X className="w-3.5 h-3.5 shrink-0" />
              <span>Exit</span>
            </button>
          </div>
        </div>

        {/* Step Content */}
        <div className="flex-1 min-h-0 overflow-y-auto modal-scroll-body p-4 sm:p-5 space-y-4">
          <div className="flex items-start gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-[#0088FF]/15 border border-[#0088FF]/45 flex items-center justify-center shrink-0">
              <Icon className="w-5 h-5 text-[#38BDF8]" />
            </div>
            <div className="space-y-1.5 min-w-0">
              <h2 id="tutorial-step-title" className="font-display text-xl font-bold text-white leading-snug">
                {current.title}
              </h2>
              <p className="text-sm text-slate-200 leading-relaxed">{current.summary}</p>
            </div>
          </div>

          <div className="rounded-xl border border-[#1B2D52] bg-[#0D1A33] px-3.5 py-2.5 text-xs text-slate-300 leading-relaxed">
            <strong className="text-[#38BDF8]">Coach Tip:</strong> {current.tip}
          </div>

          {/* Step Progress Bar */}
          <div className="flex items-center gap-1.5 pt-1" aria-hidden="true">
            {TUTORIAL_STEPS.map((s, idx) => (
              <button
                key={s.tab}
                type="button"
                onClick={() => goToStep(idx)}
                aria-label={`Jump to step ${idx + 1}: ${s.title}`}
                className={`h-1.5 flex-1 rounded-full transition-colors ${
                  idx === stepIndex
                    ? 'bg-[#FF2800]'
                    : idx < stepIndex
                    ? 'bg-[#0088FF]'
                    : 'bg-[#1B2D52]'
                }`}
              />
            ))}
          </div>
        </div>

        {/* Navigation Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-[#1B2D52] bg-[#060B16] flex items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            disabled={isFirst}
            onClick={() => goToStep(stepIndex - 1)}
            className="px-3.5 py-2 rounded-lg border border-[#1B2D52] text-xs font-semibold text-slate-300 hover:bg-[#101C36] disabled:opacity-35 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1 whitespace-nowrap"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-2">
            {!isLast && (
              <button
                type="button"
                onClick={handleSkip}
                className="px-3 py-2 rounded-lg text-xs font-medium text-slate-400 hover:text-white transition-colors whitespace-nowrap"
              >
                Skip
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isLast) {
                  setStepIndex(0);
                  onNavigateTab('overview');
                  onClose(true);
                } else {
                  goToStep(stepIndex + 1);
                }
              }}
              className="px-4 py-2 rounded-lg bg-[#0088FF] hover:bg-[#1A9BFF] text-white text-xs font-bold transition-colors inline-flex items-center gap-1 whitespace-nowrap"
            >
              <span>{isLast ? 'Start Managing' : 'Next'}</span>
              {!isLast && <ChevronRight className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
