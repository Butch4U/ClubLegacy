import React from 'react';
import {
  Activity,
  Award,
  Banknote,
  Building2,
  Clock,
  Crown,
  FastForward,
  Flame,
  GraduationCap,
  HeartPulse,
  PlayCircle,
  RotateCcw,
  Shield,
  Sparkles,
  TrendingUp,
  UserPlus,
  Wrench,
  X,
  Zap,
} from 'lucide-react';

export type AdminTestAction =
  | 'refill_stamina'
  | 'add_cash_10m'
  | 'add_cash_50m'
  | 'add_boost_10'
  | 'max_morale_readiness'
  | 'max_academy'
  | 'reset_video_limits'
  | 'boost_xi_ovr'
  | 'skip_to_finale'
  | 'toggle_double_xp'
  | 'finish_campus_builds'
  | 'wear_campus_test'
  | 'unlock_all_premium'
  | 'max_campus_all'
  | 'test_ad_modal'
  | 'simulate_referral_progress'
  | 'grant_collection_card'
  | 'test_auction_final_10s';

interface AdminTestModalProps {
  open: boolean;
  hasActiveCareer: boolean;
  clubName?: string;
  currentRound?: number;
  totalRounds?: number;
  doubleXpActive?: boolean;
  onClose: () => void;
  onRunAction: (action: AdminTestAction) => void;
}

export const AdminTestModal: React.FC<AdminTestModalProps> = ({
  open,
  hasActiveCareer,
  clubName,
  currentRound = 1,
  totalRounds = 22,
  doubleXpActive = false,
  onClose,
  onRunAction,
}) => {
  if (!open) return null;

  const actions: {
    id: AdminTestAction;
    title: string;
    desc: string;
    accent: string;
    icon: React.FC<{ className?: string }>;
  }[] = [
    {
      id: 'unlock_all_premium',
      title: 'Unlock All Premium Kits, Fonts & Scout Pass',
      desc: 'Unlocks all 4 Kit Add-ons, all Badge Fonts, all Rare GOAT Emblems & Full Season Scout Pass.',
      accent: 'border-amber-400/60 text-amber-300',
      icon: Crown,
    },
    {
      id: 'max_campus_all',
      title: 'Max All 8 Campus Buildings (Lv.10 · 100%)',
      desc: 'Upgrades Stadium, Training, Academy, Medical, Parking, Food, Merch & Museum to Lv.10.',
      accent: 'border-emerald-400/55 text-emerald-300',
      icon: Building2,
    },
    {
      id: 'test_ad_modal',
      title: 'Test Rewarded Video Ad Player',
      desc: 'Opens the sponsor video ad player immediately to verify countdown & reward claiming.',
      accent: 'border-sky-400/60 text-sky-300',
      icon: PlayCircle,
    },
    {
      id: 'test_auction_final_10s',
      title: 'Test 10s Auction Soft-Close (Set Lot to 00:09)',
      desc: 'Sets the top open transfer auction to 9 seconds left so you can bid and test the +10s extension.',
      accent: 'border-rose-400/60 text-rose-300',
      icon: Clock,
    },
    {
      id: 'simulate_referral_progress',
      title: 'Simulate Invited Friend Milestone (+1)',
      desc: 'Adds +1 referred friend (3 wins, campus Lv.15+, OVR 82+) to test Invite Rewards & Achievements.',
      accent: 'border-fuchsia-400/55 text-fuchsia-300',
      icon: UserPlus,
    },
    {
      id: 'grant_collection_card',
      title: 'Grant Collection Card & +25 Fan Loyalty',
      desc: 'Awards a Bi-Monthly Collection Card toward the Grand Album Jackpot & boosts fanbase.',
      accent: 'border-yellow-400/55 text-yellow-300',
      icon: Award,
    },
    {
      id: 'finish_campus_builds',
      title: 'Finish All Campus Timers Now',
      desc: 'Instantly completes all active building upgrades (2h–96h timers).',
      accent: 'border-[#0088FF]/55 text-[#38BDF8]',
      icon: Clock,
    },
    {
      id: 'wear_campus_test',
      title: 'Simulate Building Wear (-25%)',
      desc: 'Lowers building conditions to test individual Cash/Video 100% maintenance.',
      accent: 'border-[#FF2800]/55 text-[#FF5733]',
      icon: Wrench,
    },
    {
      id: 'refill_stamina',
      title: '100% Stamina & Heal All',
      desc: 'Sets every player to 100% stamina and clears all injuries.',
      accent: 'border-emerald-500/35 text-emerald-400',
      icon: HeartPulse,
    },
    {
      id: 'add_cash_10m',
      title: '+€10M Club Budget',
      desc: 'Adds €10,000,000 for quick transfers or campus testing.',
      accent: 'border-[#0088FF]/45 text-[#38BDF8]',
      icon: Banknote,
    },
    {
      id: 'add_cash_50m',
      title: '+€50M Club Budget',
      desc: 'Adds €50,000,000 to test Level 1–10 stadium, parking & grounds.',
      accent: 'border-amber-500/35 text-amber-300',
      icon: Banknote,
    },
    {
      id: 'add_boost_10',
      title: '+10 Boost Shots',
      desc: 'Restocks 10 Boost Shots for immediate dugout testing.',
      accent: 'border-cyan-500/35 text-cyan-400',
      icon: Zap,
    },
    {
      id: 'max_morale_readiness',
      title: 'Max Morale, Sharpness & Readiness',
      desc: 'Sets squad morale 100%, sharpness 5.0 & team readiness 100%.',
      accent: 'border-amber-500/35 text-amber-400',
      icon: Flame,
    },
    {
      id: 'max_academy',
      title: 'Academy Prospects 100%',
      desc: 'Makes all youth prospects immediately ready to promote.',
      accent: 'border-sky-500/35 text-sky-400',
      icon: GraduationCap,
    },
    {
      id: 'reset_video_limits',
      title: 'Reset All Video & Scout Limits',
      desc: 'Resets daily video perk counters, scout & training cooldowns.',
      accent: 'border-violet-500/35 text-violet-400',
      icon: RotateCcw,
    },
    {
      id: 'toggle_double_xp',
      title: doubleXpActive ? '2x Training XP (ACTIVE)' : 'Activate 2x Training XP',
      desc: 'Toggles the 2x Training XP booster for your next session.',
      accent: 'border-lime-500/35 text-lime-400',
      icon: Sparkles,
    },
    {
      id: 'boost_xi_ovr',
      title: '+1 OVR Starting XI',
      desc: 'Levels up Starting XI players by +1 OVR (respecting cap).',
      accent: 'border-[#FF2800]/45 text-[#FF5733]',
      icon: TrendingUp,
    },
    {
      id: 'skip_to_finale',
      title: `Jump to Final Round (R${totalRounds})`,
      desc: `Simulates remaining rounds up to R${totalRounds} to test retire-at-32 & re-seeding.`,
      accent: 'border-sky-500/35 text-sky-300',
      icon: FastForward,
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Admin Testing Panel"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-4 overflow-hidden"
    >
      <div className="w-full max-w-3xl max-h-full rounded-xl border border-[#0088FF]/50 bg-[#0D1629] shadow-2xl flex flex-col overflow-hidden">
        <div className="px-4 sm:px-5 py-3 border-b border-[#1B2D52] bg-[#081020] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-lg bg-[#FF2800]/15 border border-[#FF2800]/45 flex items-center justify-center shrink-0">
              <Shield className="w-4 h-4 text-[#FF5733]" />
            </div>
            <div className="min-w-0">
              <p className="text-[10px] font-mono uppercase tracking-wider text-[#38BDF8]">
                Developer Testing Mode
              </p>
              <h3 className="font-display text-xl sm:text-2xl font-bold text-white leading-none truncate">
                Admin Test Controls
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {hasActiveCareer && (
              <span className="hidden sm:inline text-xs font-mono text-slate-400">
                {clubName} · R{currentRound}/{totalRounds}
              </span>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Exit admin panel"
              className="px-2.5 py-1.5 rounded-lg border border-[#FF2800]/55 bg-[#FF2800]/15 text-[#FF7A63] hover:bg-[#FF2800]/25 text-xs font-bold flex items-center gap-1 transition-colors"
            >
              <X className="w-3.5 h-3.5 shrink-0" />
              <span>Exit</span>
            </button>
          </div>
        </div>

        <div className="flex-1 min-h-0 p-4 overflow-y-auto modal-scroll-body">
          {!hasActiveCareer ? (
            <div className="rounded-xl border border-[#1B2D52] bg-[#081020] p-6 text-center space-y-2">
              <Activity className="w-7 h-7 text-[#38BDF8] mx-auto" />
              <div className="text-sm font-semibold text-white">Start or resume a career first</div>
              <p className="text-xs text-slate-400">
                Once inside a club career, all 17 Admin test tools (premium unlocks, campus Lv.10, ads, referrals, cash, stamina, round skip) activate immediately.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {actions.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onRunAction(item.id)}
                    className={`text-left rounded-xl border bg-[#081020] hover:bg-[#12203D] p-3 flex items-start gap-3 transition-colors ${item.accent}`}
                  >
                    <Icon className="w-4 h-4 shrink-0 mt-0.5" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-white">{item.title}</div>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-snug">{item.desc}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
