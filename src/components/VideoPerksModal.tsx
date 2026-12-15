import React from 'react';
import {
  Activity,
  Banknote,
  Dumbbell,
  Flame,
  GraduationCap,
  PlayCircle,
  Search,
  Sparkles,
  X,
  Zap,
} from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export type VideoPerkKey =
  | 'physio'
  | 'double_xp'
  | 'academy'
  | 'morale'
  | 'free_scout'
  | 'cash'
  | 'boost'
  | 'stamina';

export interface VideoPerkStatus {
  physioLeft: number;
  doubleXpActive: boolean;
  academyLeft: number;
  moraleLeft: number;
  freeScoutLeft: number;
  cashLeft: number;
  boostLeft: number;
  staminaLeft: number;
}

interface VideoPerksModalProps {
  open: boolean;
  status: VideoPerkStatus;
  onClose: () => void;
  onSelectPerk: (perk: VideoPerkKey) => void;
}

export const VideoPerksModal: React.FC<VideoPerksModalProps> = ({
  open,
  status,
  onClose,
  onSelectPerk,
}) => {
  const { t } = useLanguage();
  if (!open) return null;

  const cards: {
    key: VideoPerkKey;
    title: string;
    effect: string;
    remainingLabel: string;
    available: boolean;
    accent: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    {
      key: 'physio',
      title: 'Instant Physio Clinic',
      effect: 'Clears injuries immediately & restores +18% stamina to your 3 most fatigued players.',
      remainingLabel: `${status.physioLeft}/3 today`,
      available: status.physioLeft > 0,
      accent: 'text-rose-400 border-rose-500/30',
      icon: Activity,
    },
    {
      key: 'double_xp',
      title: '2x Training XP Booster',
      effect: 'Doubles all player XP gained during your next training session for faster growth.',
      remainingLabel: status.doubleXpActive ? 'ACTIVE NOW' : 'Ready to activate',
      available: !status.doubleXpActive,
      accent: 'text-emerald-400 border-emerald-500/30',
      icon: Dumbbell,
    },
    {
      key: 'academy',
      title: 'Youth Academy Fast-Track',
      effect: 'Adds +2 training days to every Youth Academy trainee toward graduation.',
      remainingLabel: `${status.academyLeft}/2 today`,
      available: status.academyLeft > 0,
      accent: 'text-sky-400 border-sky-500/30',
      icon: GraduationCap,
    },
    {
      key: 'morale',
      title: 'Dressing Room Pep Talk',
      effect: 'Lifts entire squad morale by +15% and match sharpness by +1.0 before kickoff.',
      remainingLabel: `${status.moraleLeft}/2 today`,
      available: status.moraleLeft > 0,
      accent: 'text-amber-400 border-amber-500/30',
      icon: Flame,
    },
    {
      key: 'free_scout',
      title: 'Free Prodigy Scout Mission',
      effect: 'Instantly discovers a high-potential red Prodigy on the market (€350K fee waived!).',
      remainingLabel: `${status.freeScoutLeft}/2 today`,
      available: status.freeScoutLeft > 0,
      accent: 'text-violet-400 border-violet-500/30',
      icon: Search,
    },
    {
      key: 'cash',
      title: '+€650K Sponsor Cash Grant',
      effect: 'Adds €650,000 directly into your club treasury for transfers or grounds upgrades.',
      remainingLabel: `${status.cashLeft}/4 today`,
      available: status.cashLeft > 0,
      accent: 'text-emerald-300 border-emerald-500/30',
      icon: Banknote,
    },
    {
      key: 'boost',
      title: '+3 Dugout Boost Shots',
      effect: 'Restocks 3 Boost Shots for instant player stamina recovery or +4 OVR overdrive.',
      remainingLabel: `${status.boostLeft}/4 today`,
      available: status.boostLeft > 0,
      accent: 'text-cyan-400 border-cyan-500/30',
      icon: Zap,
    },
    {
      key: 'stamina',
      title: '+5% Full-Squad Stamina',
      effect: 'Applies an immediate +5% stamina recovery across every player in your squad.',
      remainingLabel: `${status.staminaLeft}/6 today`,
      available: status.staminaLeft > 0,
      accent: 'text-lime-400 border-lime-500/30',
      icon: Sparkles,
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.videoPerksTitle}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-hidden"
    >
      <div className="w-full max-w-4xl max-h-full rounded-xl border border-slate-800 bg-[#131B24] shadow-2xl flex flex-col overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-slate-800 flex items-center justify-between gap-4 shrink-0">
          <div className="min-w-0">
            <p className="text-[11px] font-mono text-emerald-400 uppercase">Sponsor Broadcast Rewards</p>
            <h3 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight truncate">
              {t.videoPerksTitle}
            </h3>
            <p className="text-xs text-slate-400">{t.videoPerksSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Exit video perks"
            className="px-2.5 py-1.5 rounded-lg border border-[#FF2800]/55 bg-[#FF2800]/15 text-[#FF7A63] hover:bg-[#FF2800]/25 text-xs font-bold flex items-center gap-1 shrink-0 transition-colors"
          >
            <X className="w-3.5 h-3.5 shrink-0" />
            <span>Exit</span>
          </button>
        </div>

        <div className="flex-1 min-h-0 p-4 overflow-y-auto modal-scroll-body grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {cards.map((card) => {
            const Icon = card.icon;
            return (
              <div
                key={card.key}
                className={`rounded-xl border bg-[#0B1117] p-3.5 flex flex-col justify-between gap-3 ${card.accent}`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Icon className="w-4 h-4 shrink-0" />
                    <span className="text-[10px] font-mono text-slate-400">{card.remainingLabel}</span>
                  </div>
                  <div className="text-sm font-semibold text-white leading-snug">{card.title}</div>
                  <p className="text-[11px] text-slate-400 leading-relaxed">{card.effect}</p>
                </div>

                <button
                  type="button"
                  disabled={!card.available}
                  onClick={() => onSelectPerk(card.key)}
                  className="w-full py-2 px-3 rounded-lg bg-emerald-500 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <PlayCircle className="w-3.5 h-3.5" />
                  <span>{card.available ? t.watchVideo : t.claimedToday}</span>
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
