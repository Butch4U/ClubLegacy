import React, { useMemo, useState } from 'react';
import {
  Activity,
  Award,
  Check,
  Clock,
  Flame,
  GraduationCap,
  HeartPulse,
  Layers,
  Play,
  PlaySquare,
  RotateCcw,
  Shield,
  Sparkles,
  Target,
  Users,
  X,
  Zap,
} from 'lucide-react';
import {
  DRILL_MAP,
  QUICK_TRAINING_PRESETS,
  TRAINING_CATEGORIES,
  TRAINING_DRILLS,
  TRAINING_PACKAGES,
  estimateSessionImpact,
  getClubReadiness,
  getSquadAverageSharpness,
  selectRecommendedPlayers,
} from '../data/trainingCatalog';
import {
  AcademyProspect,
  Club,
  DrillIntensity,
  TrainingCategory,
  TrainingDrill,
  TrainingFocus,
  TrainingPackage,
  TrainingSessionSummary,
} from '../types/game';
import { HelpTip } from './HelpTip';
import { SpecialPlayerTag } from './SpecialPlayerTag';

interface TrainingAcademyViewProps {
  club: Club;
  academy: AcademyProspect[];
  matchdayCoachAvailable: boolean;
  lastSessionSummary: TrainingSessionSummary | null;
  nextTickSeconds: number;
  videoRecoveriesRemaining: number;
  maxVideoRecoveries: number;
  onRunTrainingSession: (
    selectedPlayerIds: string[],
    drillIds: string[],
    sessionName: string,
    useMatchdayCoach: boolean
  ) => void;
  onPromoteProspect: (prospectId: string) => void;
  onOpenSponsorVideo: () => void;
}

function formatCountdown(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function getIntensityTextClass(intensity: DrillIntensity): string {
  switch (intensity) {
    case 'Recovery':
      return 'text-sky-400';
    case 'Very Easy':
      return 'text-emerald-400';
    case 'Easy':
      return 'text-emerald-300';
    case 'Medium':
      return 'text-amber-400';
    case 'Hard':
      return 'text-orange-400';
    case 'Very Hard':
      return 'text-rose-400';
  }
}

function getFocusIcon(focus: TrainingFocus) {
  switch (focus) {
    case 'attack':
      return Target;
    case 'defense':
      return Shield;
    case 'possession':
      return Zap;
    case 'physical':
      return Flame;
    case 'balanced':
      return Layers;
  }
}

const DrillDiagram: React.FC<{ diagram: TrainingDrill['diagram'] }> = ({ diagram }) => {
  return (
    <svg
      viewBox="0 0 44 32"
      className="w-11 h-8 rounded border border-emerald-900/70 shrink-0 bg-[#113D27]"
      aria-hidden="true"
    >
      {/* Subtle pitch stripe & outline */}
      <rect x="0" y="0" width="22" height="32" fill="#14492E" />
      <rect x="2" y="2" width="40" height="28" fill="none" stroke="rgba(255,255,255,0.28)" strokeWidth="0.9" />
      <line x1="22" y1="2" x2="22" y2="30" stroke="rgba(255,255,255,0.2)" strokeWidth="0.8" />

      {diagram === 'finishing' && (
        <>
          <rect x="36" y="10" width="6" height="12" fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="1" />
          <circle cx="14" cy="16" r="2.3" fill="#34D399" />
          <circle cx="35" cy="16" r="2.1" fill="#FBBF24" />
          <path d="M17 16 L32 13" stroke="#FFFFFF" strokeWidth="1.2" strokeDasharray="2 1.5" />
          <circle cx="29" cy="13.5" r="1.4" fill="#FFFFFF" />
        </>
      )}

      {diagram === 'passing' && (
        <>
          <circle cx="10" cy="22" r="2.2" fill="#34D399" />
          <circle cx="22" cy="10" r="2.2" fill="#34D399" />
          <circle cx="34" cy="20" r="2.2" fill="#34D399" />
          <path d="M12 20 L20 12 M24 12 L32 18" stroke="#F8FAFC" strokeWidth="1.2" />
        </>
      )}

      {diagram === 'wings' && (
        <>
          <circle cx="11" cy="7" r="2.2" fill="#34D399" />
          <circle cx="31" cy="17" r="2.2" fill="#FBBF24" />
          <path d="M13 7 Q28 5 34 10 Q32 15 31 15" fill="none" stroke="#F8FAFC" strokeWidth="1.2" strokeDasharray="2 1.2" />
        </>
      )}

      {diagram === 'counter' && (
        <>
          <circle cx="9" cy="16" r="2.2" fill="#34D399" />
          <path d="M12 16 L34 10 M12 16 L34 22" stroke="#FBBF24" strokeWidth="1.3" />
          <polygon points="36,10 32,8 32,12" fill="#FBBF24" />
          <polygon points="36,22 32,20 32,24" fill="#FBBF24" />
        </>
      )}

      {diagram === 'video' && (
        <>
          <rect x="9" y="7" width="26" height="18" rx="2" fill="#0B1117" stroke="#38BDF8" strokeWidth="1.2" />
          <polygon points="19,12 27,16 19,20" fill="#38BDF8" />
        </>
      )}

      {diagram === 'header' && (
        <>
          <circle cx="15" cy="21" r="2.3" fill="#34D399" />
          <circle cx="29" cy="21" r="2.3" fill="#F87171" />
          <path d="M9 10 Q22 4 22 15" fill="none" stroke="#FFFFFF" strokeWidth="1.2" strokeDasharray="2 1.2" />
          <circle cx="22" cy="15" r="1.7" fill="#FFFFFF" />
        </>
      )}

      {diagram === 'tackle' && (
        <>
          <circle cx="16" cy="16" r="2.4" fill="#38BDF8" />
          <circle cx="28" cy="16" r="2.4" fill="#F87171" />
          <line x1="19" y1="16" x2="25" y2="16" stroke="#FBBF24" strokeWidth="1.6" />
        </>
      )}

      {diagram === 'press' && (
        <>
          <circle cx="22" cy="16" r="2.2" fill="#F87171" />
          <circle cx="12" cy="10" r="2.1" fill="#34D399" />
          <circle cx="12" cy="22" r="2.1" fill="#34D399" />
          <circle cx="32" cy="16" r="2.1" fill="#34D399" />
          <path d="M14 11 L19 14 M14 21 L19 18 M30 16 L25 16" stroke="#F8FAFC" strokeWidth="1" />
        </>
      )}

      {diagram === 'gk' && (
        <>
          <rect x="3" y="8" width="7" height="16" fill="none" stroke="#FFFFFF" strokeWidth="1.1" />
          <circle cx="11" cy="16" r="2.5" fill="#FBBF24" />
          <path d="M32 10 L14 14 M32 22 L14 18" stroke="#FFFFFF" strokeWidth="1.1" strokeDasharray="2 1.2" />
        </>
      )}

      {diagram === 'rondo' && (
        <>
          <circle cx="22" cy="16" r="9.5" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1" strokeDasharray="2 2" />
          <circle cx="22" cy="6.5" r="2" fill="#34D399" />
          <circle cx="31.5" cy="16" r="2" fill="#34D399" />
          <circle cx="22" cy="25.5" r="2" fill="#34D399" />
          <circle cx="12.5" cy="16" r="2" fill="#34D399" />
          <circle cx="22" cy="16" r="2" fill="#F87171" />
        </>
      )}

      {diagram === 'switch' && (
        <>
          <circle cx="10" cy="25" r="2.2" fill="#34D399" />
          <circle cx="34" cy="7" r="2.2" fill="#34D399" />
          <path d="M12 24 Q22 14 32 8" fill="none" stroke="#38BDF8" strokeWidth="1.4" />
        </>
      )}

      {diagram === 'sprint' && (
        <>
          <path d="M8 10 L35 10 M8 16 L35 16 M8 22 L35 22" stroke="#FBBF24" strokeWidth="1.2" strokeDasharray="3 2" />
          <polygon points="37,16 33,13.5 33,18.5" fill="#FBBF24" />
        </>
      )}

      {diagram === 'ladder' && (
        <>
          <rect x="8" y="12" width="28" height="8" fill="none" stroke="#FBBF24" strokeWidth="1.1" />
          <line x1="15" y1="12" x2="15" y2="20" stroke="#FBBF24" strokeWidth="1" />
          <line x1="22" y1="12" x2="22" y2="20" stroke="#FBBF24" strokeWidth="1" />
          <line x1="29" y1="12" x2="29" y2="20" stroke="#FBBF24" strokeWidth="1" />
        </>
      )}

      {diagram === 'tactical' && (
        <>
          <circle cx="10" cy="11" r="2" fill="#34D399" />
          <circle cx="10" cy="21" r="2" fill="#34D399" />
          <circle cx="22" cy="16" r="2" fill="#34D399" />
          <circle cx="34" cy="11" r="2" fill="#34D399" />
          <circle cx="34" cy="21" r="2" fill="#34D399" />
          <path d="M12 11 L20 15 M12 21 L20 17 M24 15 L32 11 M24 17 L32 21" stroke="rgba(255,255,255,0.65)" strokeWidth="1" />
        </>
      )}

      {diagram === 'physio' && (
        <>
          <circle cx="22" cy="16" r="8" fill="#0B1117" stroke="#38BDF8" strokeWidth="1.2" />
          <line x1="22" y1="12" x2="22" y2="20" stroke="#38BDF8" strokeWidth="2" />
          <line x1="18" y1="16" x2="26" y2="16" stroke="#38BDF8" strokeWidth="2" />
        </>
      )}
    </svg>
  );
};

export const TrainingAcademyView: React.FC<TrainingAcademyViewProps> = ({
  club,
  academy,
  matchdayCoachAvailable,
  lastSessionSummary,
  nextTickSeconds,
  videoRecoveriesRemaining,
  maxVideoRecoveries,
  onRunTrainingSession,
  onPromoteProspect,
  onOpenSponsorVideo,
}) => {
  const [activeCategory, setActiveCategory] = useState<TrainingCategory>('attack');
  const [slottedDrillIds, setSlottedDrillIds] = useState<string[]>(TRAINING_PACKAGES[4].drillIds);
  const [selectedPlayerIds, setSelectedPlayerIds] = useState<string[]>(() =>
    selectRecommendedPlayers(club, 'starting_xi')
  );
  const [activePackageId, setActivePackageId] = useState<string | null>(TRAINING_PACKAGES[4].id);
  const [sessionLabel, setSessionLabel] = useState<string>(TRAINING_PACKAGES[4].name);
  const [useMatchdayCoach, setUseMatchdayCoach] = useState<boolean>(false);

  const teamReadiness = useMemo(() => getClubReadiness(club), [club]);
  const avgSharpness = useMemo(() => getSquadAverageSharpness(club), [club]);

  // Clean selected players in case squad changed (sold/promoted)
  const validSelectedIds = useMemo(
    () => selectedPlayerIds.filter((id) => club.squad.some((p) => p.id === id)),
    [selectedPlayerIds, club.squad]
  );

  const selectedPlayers = useMemo(
    () => club.squad.filter((p) => validSelectedIds.includes(p.id)),
    [club.squad, validSelectedIds]
  );

  const effectiveCoach = matchdayCoachAvailable && useMatchdayCoach;

  const estimate = useMemo(
    () =>
      estimateSessionImpact(
        slottedDrillIds,
        selectedPlayers,
        club.facilities.trainingLevel,
        effectiveCoach
      ),
    [slottedDrillIds, selectedPlayers, club.facilities.trainingLevel, effectiveCoach]
  );

  const drillsInCategory = useMemo(
    () => TRAINING_DRILLS.filter((d) => d.category === activeCategory),
    [activeCategory]
  );

  const drillSlotCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    slottedDrillIds.forEach((id) => {
      counts[id] = (counts[id] ?? 0) + 1;
    });
    return counts;
  }, [slottedDrillIds]);

  const handleAddDrill = (drillId: string) => {
    if (slottedDrillIds.length >= 6) return;
    setSlottedDrillIds((prev) => [...prev, drillId]);
    setActivePackageId(null);
    setSessionLabel('Custom Training Session');
  };

  const handleRemoveSlot = (slotIndex: number) => {
    setSlottedDrillIds((prev) => prev.filter((_, idx) => idx !== slotIndex));
    setActivePackageId(null);
    setSessionLabel('Custom Training Session');
  };

  const handleClearDrills = () => {
    setSlottedDrillIds([]);
    setActivePackageId(null);
    setSessionLabel('Custom Training Session');
  };

  const handleLoadPackage = (pkg: TrainingPackage) => {
    setSlottedDrillIds([...pkg.drillIds]);
    setSelectedPlayerIds(selectRecommendedPlayers(club, pkg.recommendedGroup));
    setActivePackageId(pkg.id);
    setSessionLabel(pkg.name);
  };

  const handleQuickTraining = (tier: 'easy' | 'medium' | 'hard') => {
    const preset = QUICK_TRAINING_PRESETS[tier];
    setSlottedDrillIds([...preset.drillIds]);
    const fitPool = club.squad.filter((p) => p.injuredMatches === 0 && p.stamina >= (tier === 'hard' ? 70 : 50));
    const chosen = fitPool.length >= 8 ? fitPool : club.squad.filter((p) => p.injuredMatches === 0 && p.stamina >= 35);
    setSelectedPlayerIds(chosen.map((p) => p.id));
    setActivePackageId(null);
    setSessionLabel(`Quick Training (${preset.label})`);
  };

  const togglePlayer = (playerId: string) => {
    setSelectedPlayerIds((prev) =>
      prev.includes(playerId) ? prev.filter((id) => id !== playerId) : [...prev, playerId]
    );
  };

  const handleQuickSelectPlayers = (
    mode: 'starting_xi' | 'fit' | 'attackers' | 'defenders' | 'midfielders' | 'all' | 'clear'
  ) => {
    if (mode === 'clear') {
      setSelectedPlayerIds([]);
      return;
    }
    if (mode === 'all') {
      setSelectedPlayerIds(club.squad.filter((p) => p.injuredMatches === 0).map((p) => p.id));
      return;
    }
    if (mode === 'fit') {
      setSelectedPlayerIds(
        club.squad.filter((p) => p.injuredMatches === 0 && p.stamina >= 75).map((p) => p.id)
      );
      return;
    }
    setSelectedPlayerIds(selectRecommendedPlayers(club, mode));
  };

  const exhaustedSelectedCount = useMemo(() => {
    if (estimate.netStaminaDelta >= 0) return 0;
    return selectedPlayers.filter((p) => p.stamina < 30).length;
  }, [selectedPlayers, estimate.netStaminaDelta]);

  const canStartSession =
    slottedDrillIds.length > 0 && validSelectedIds.length > 0 && exhaustedSelectedCount === 0;

  const handleLaunchSession = () => {
    if (!canStartSession) return;
    onRunTrainingSession(validSelectedIds, slottedDrillIds, sessionLabel, effectiveCoach);
    if (effectiveCoach) {
      setUseMatchdayCoach(false);
    }
  };

  const risingStars = [...club.squad]
    .filter((p) => p.rating < p.potential)
    .sort((a, b) => b.xp - a.xp)
    .slice(0, 6);

  const avgStamina = Math.round(
    club.squad.reduce((sum, p) => sum + p.stamina, 0) / Math.max(1, club.squad.length)
  );
  const lowestStamina = Math.min(...club.squad.map((p) => p.stamina));
  const everyoneFull = lowestStamina >= 100;
  const minutesToFull = Math.max(0, (100 - lowestStamina) * 12);
  const hoursToFull = Math.floor(minutesToFull / 60);
  const remMinsToFull = minutesToFull % 60;

  const ringRadius = 32;
  const ringCircumference = 2 * Math.PI * ringRadius;
  const ringOffset = ringCircumference * (1 - Math.min(100, teamReadiness) / 100);
  const projectedReadiness = Math.min(100, teamReadiness + estimate.readinessGain);
  const projectedSharpness = Math.min(5, Number((avgSharpness + estimate.sharpnessGain).toFixed(1)));

  return (
    <div className="space-y-6">
      {/* 1. Squad Fitness & 20-Hour Passive Recovery Strip */}
      <section className="rounded-xl border border-slate-800 bg-[#131B24] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 text-xs font-mono text-emerald-400">
            <Clock className="w-3.5 h-3.5" />
            <span>Passive Recovery · +5% / Hour (Full 100% in 20h)</span>
          </div>
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-none flex items-center gap-2">
            <span>Squad Fitness &amp; Instant Recovery</span>
            <HelpTip
              title="Training, Stamina & Readiness"
              text="Stamina recovers +5% per hour passively (100% in 20 hours) and faster with a higher Medical Wing. Choose lighter or recovery drills when players dip below 65% stamina, and hard drills when rested to build XP and match sharpness."
            />
          </h2>
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-300 font-mono tabular-nums">
            <span>
              Squad Avg:{' '}
              <strong className={avgStamina < 72 ? 'text-amber-400' : 'text-emerald-400'}>
                {avgStamina}%
              </strong>
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            <span>
              Lowest:{' '}
              <strong className={lowestStamina < 60 ? 'text-amber-400' : 'text-white'}>
                {lowestStamina}%
              </strong>
            </span>
            <span aria-hidden="true" className="text-slate-600">·</span>
            {everyoneFull ? (
              <span className="text-emerald-400">All players fully rested</span>
            ) : (
              <span>
                Next +1% in <strong className="text-white">{formatCountdown(nextTickSeconds)}</strong>{' '}
                (Full in {hoursToFull}h {remMinsToFull}m)
              </span>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3 shrink-0">
          <div className="text-xs text-slate-400 sm:text-right font-mono tabular-nums">
            <div>Sponsor Video Boost</div>
            <div className="text-slate-300">
              {videoRecoveriesRemaining} / {maxVideoRecoveries} available today
            </div>
          </div>
          <button
            type="button"
            disabled={everyoneFull || videoRecoveriesRemaining <= 0}
            onClick={onOpenSponsorVideo}
            className="px-4 py-2.5 rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-xs font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
          >
            <PlaySquare className="w-4 h-4" />
            {everyoneFull
              ? 'Squad at 100%'
              : videoRecoveriesRemaining <= 0
              ? 'Daily Limit Reached'
              : 'Watch Video (+5% Stamina)'}
          </button>
        </div>
      </section>

      {/* 2. Team Readiness & Match Sharpness + Quick Training + Matchday Coach */}
      <section className="rounded-xl border border-slate-800 bg-[#131B24] p-5 grid grid-cols-1 xl:grid-cols-12 gap-6 items-center">
        {/* Left: Team Readiness Ring & Match Sharpness Meters */}
        <div className="xl:col-span-7 flex flex-col sm:flex-row sm:items-center gap-5">
          <div className="flex items-center gap-4 shrink-0">
            <div className="relative w-20 h-20 flex items-center justify-center">
              <svg className="w-20 h-20 -rotate-90" viewBox="0 0 80 80">
                <circle
                  cx="40"
                  cy="40"
                  r={ringRadius}
                  fill="none"
                  stroke="#1E293B"
                  strokeWidth="6"
                />
                <circle
                  cx="40"
                  cy="40"
                  r={ringRadius}
                  fill="none"
                  stroke="#10B981"
                  strokeWidth="6"
                  strokeLinecap="round"
                  strokeDasharray={ringCircumference}
                  strokeDashoffset={ringOffset}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-display text-2xl font-bold text-white leading-none tabular-nums">
                  {teamReadiness}%
                </span>
                <span className="text-[10px] font-mono text-slate-400">READY</span>
              </div>
            </div>
            <div>
              <div className="text-xs font-mono uppercase tracking-wider text-emerald-400">
                Matchday Preparation
              </div>
              <h3 className="font-display text-2xl font-bold text-white leading-tight">
                Team Readiness & Sharpness
              </h3>
              <p className="text-xs text-slate-400 mt-0.5 max-w-[230px]">
                Higher readiness and player sharpness boost matchday performance and reduce fatigue.
              </p>
            </div>
          </div>

          <div className="flex-1 space-y-3">
            {/* Team Readiness Bar */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300 font-medium">Team Readiness</span>
                <span className="font-mono tabular-nums text-slate-200">
                  {teamReadiness}%
                  {estimate.readinessGain > 0 && teamReadiness < 100 && (
                    <span className="text-emerald-400 ml-1">+{estimate.readinessGain}%</span>
                  )}
                </span>
              </div>
              <div className="h-2 bg-slate-800 rounded-full overflow-hidden relative">
                {estimate.readinessGain > 0 && (
                  <div
                    className="absolute inset-y-0 left-0 bg-emerald-400/35"
                    style={{ width: `${projectedReadiness}%` }}
                  />
                )}
                <div
                  className="h-full bg-emerald-400 relative z-10 transition-all"
                  style={{ width: `${teamReadiness}%` }}
                />
              </div>
            </div>

            {/* Starting XI Avg Sharpness Bar */}
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-slate-300 font-medium">Starting XI Sharpness</span>
                <span className="font-mono tabular-nums text-slate-200">
                  {avgSharpness.toFixed(1)}
                  {estimate.sharpnessGain > 0 && avgSharpness < 5 && (
                    <span className="text-amber-400 ml-1">+{estimate.sharpnessGain.toFixed(1)}</span>
                  )}
                  <span className="text-slate-500"> / 5.0</span>
                </span>
              </div>
              <div className="h-2 bg-slate-800 rounded-full overflow-hidden relative">
                {estimate.sharpnessGain > 0 && (
                  <div
                    className="absolute inset-y-0 left-0 bg-amber-400/35"
                    style={{ width: `${(projectedSharpness / 5) * 100}%` }}
                  />
                )}
                <div
                  className="h-full bg-amber-400 relative z-10 transition-all"
                  style={{ width: `${(avgSharpness / 5) * 100}%` }}
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 tabular-nums pt-0.5">
              <span>Squad Cohesion: <strong className="text-slate-200">{club.teamCohesion}%</strong></span>
              <span>
                Match Boost:{' '}
                <strong className="text-emerald-400">
                  +{Math.max(0, (teamReadiness - 50) * 0.08 + (avgSharpness - 2) * 0.65).toFixed(1)} OVR
                </strong>
              </span>
            </div>
          </div>
        </div>

        {/* Right: Quick Training Presets + Matchday Coach Boost */}
        <div className="xl:col-span-5 border-t xl:border-t-0 xl:border-l border-slate-800 pt-4 xl:pt-0 xl:pl-6 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold text-white">Quick Training</div>
              <div className="text-[11px] text-slate-400">
                Auto-select fit players & 6 balanced drills in one click
              </div>
            </div>
            <button
              type="button"
              disabled={!matchdayCoachAvailable}
              onClick={() => setUseMatchdayCoach((v) => !v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                effectiveCoach
                  ? 'border-amber-400 bg-amber-400/15 text-amber-300'
                  : matchdayCoachAvailable
                  ? 'border-slate-700 text-slate-300 hover:border-amber-400/60 hover:text-amber-300'
                  : 'border-slate-800 text-slate-600 cursor-not-allowed'
              }`}
            >
              <Award className="w-3.5 h-3.5" />
              {!matchdayCoachAvailable
                ? 'Coach Used (Resets After Match)'
                : effectiveCoach
                ? 'Matchday Coach Active (1.75x)'
                : 'Assign Matchday Coach (1.75x)'}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-2">
            {(['easy', 'medium', 'hard'] as const).map((tier) => {
              const preset = QUICK_TRAINING_PRESETS[tier];
              const isSelected = sessionLabel === `Quick Training (${preset.label})`;
              return (
                <button
                  key={tier}
                  type="button"
                  onClick={() => handleQuickTraining(tier)}
                  className={`p-2.5 rounded-lg border text-left transition-colors ${
                    isSelected
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : 'border-slate-800 bg-[#0B1117] hover:border-slate-600'
                  }`}
                >
                  <div className="text-xs font-semibold text-white">{preset.label}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5 leading-snug">
                    {preset.subtitle}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3. Five Focused Training Packages */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="font-display text-2xl font-bold text-white leading-none">
              Focused Training Packages
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              5 specialized 6-drill programs targeting a specific tactical identity. Click any package to load its drills & squad group.
            </p>
          </div>
          <div className="text-xs font-mono text-slate-400">
            Training Center Lv.{club.facilities.trainingLevel} · +{club.facilities.trainingLevel * 10}% XP Bonus
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-3.5">
          {TRAINING_PACKAGES.map((pkg) => {
            const Icon = getFocusIcon(pkg.focus);
            const isLoaded = activePackageId === pkg.id;
            const totalSta = pkg.drillIds.reduce(
              (sum, id) => sum + (DRILL_MAP[id]?.staminaDelta ?? 0),
              0
            );
            return (
              <div
                key={pkg.id}
                className={`rounded-xl border p-4 flex flex-col justify-between gap-3.5 transition-colors ${
                  isLoaded
                    ? 'border-emerald-500 bg-emerald-500/[0.07]'
                    : 'border-slate-800 bg-[#131B24] hover:border-slate-700'
                }`}
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <Icon
                      className={`w-4 h-4 shrink-0 ${
                        pkg.focus === 'attack'
                          ? 'text-rose-400'
                          : pkg.focus === 'defense'
                          ? 'text-sky-400'
                          : pkg.focus === 'possession'
                          ? 'text-emerald-400'
                          : pkg.focus === 'physical'
                          ? 'text-amber-400'
                          : 'text-slate-200'
                      }`}
                    />
                    <span className="text-[11px] font-mono tabular-nums text-slate-400">
                      {totalSta >= 0 ? `+${totalSta.toFixed(0)}%` : `${totalSta.toFixed(1)}%`} STA
                    </span>
                  </div>

                  <div>
                    <div className="font-display text-xl font-bold text-white leading-tight">
                      {pkg.name}
                    </div>
                    <div className="text-xs font-medium text-emerald-400 mt-0.5">
                      {pkg.focusLabel} · {pkg.tagline}
                    </div>
                  </div>

                  <p className="text-xs text-slate-400 leading-relaxed">{pkg.description}</p>
                </div>

                <button
                  type="button"
                  onClick={() => handleLoadPackage(pkg)}
                  className={`w-full py-2 px-3 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    isLoaded
                      ? 'bg-emerald-500 text-slate-950'
                      : 'border border-slate-700 text-slate-200 hover:bg-slate-800'
                  }`}
                >
                  {isLoaded ? 'Loaded in Session' : 'Load 6-Drill Package'}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. Interactive 6-Slot Session Builder (Left: Drill Library 7 cols | Right: Active Session & Squad 5 cols) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left: Famous Training Drills Catalog */}
        <section className="xl:col-span-7 rounded-xl border border-slate-800 bg-[#131B24] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3.5">
            <div>
              <h3 className="font-display text-2xl font-bold text-white leading-none">
                Training Drill Catalog ({TRAINING_DRILLS.length} Drills)
              </h3>
              <p className="text-xs text-slate-400 mt-1">
                Tap any drill to add it to your 6-slot training session. Mix 4+ unique drills for a +15% readiness & sharpness variety bonus.
              </p>
            </div>
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              {slottedDrillIds.length} / 6 Slots Filled
            </span>
          </div>

          {/* Category Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
            {TRAINING_CATEGORIES.map((cat) => {
              const active = activeCategory === cat.id;
              const count = TRAINING_DRILLS.filter((d) => d.category === cat.id).length;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setActiveCategory(cat.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'bg-[#0B1117] border border-slate-800 text-slate-300 hover:text-white hover:border-slate-600'
                  }`}
                >
                  {cat.label} ({count})
                </button>
              );
            })}
          </div>

          {/* Drill Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {drillsInCategory.map((drill) => {
              const slottedCount = drillSlotCounts[drill.id] ?? 0;
              const full = slottedDrillIds.length >= 6;
              return (
                <button
                  key={drill.id}
                  type="button"
                  disabled={full}
                  onClick={() => handleAddDrill(drill.id)}
                  className={`text-left p-3.5 rounded-lg border transition-colors flex flex-col justify-between gap-2.5 ${
                    slottedCount > 0
                      ? 'border-emerald-500/60 bg-emerald-500/[0.05] hover:border-emerald-400'
                      : 'border-slate-800 bg-[#0B1117] hover:border-slate-600'
                  } ${full ? 'opacity-60 cursor-not-allowed' : ''}`}
                >
                  <div className="flex items-start gap-3">
                    <DrillDiagram diagram={drill.diagram} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-sm font-semibold text-white truncate">
                          {drill.name}
                        </span>
                        {slottedCount > 0 && (
                          <span className="font-mono text-xs font-semibold text-emerald-400 shrink-0 tabular-nums">
                            ×{slottedCount}
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2 text-[11px] font-mono mt-0.5 tabular-nums">
                        <span className={getIntensityTextClass(drill.intensity)}>
                          {drill.intensity}
                        </span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className={drill.staminaDelta > 0 ? 'text-sky-400' : 'text-slate-300'}>
                          {drill.staminaDelta > 0 ? `+${drill.staminaDelta}%` : `${drill.staminaDelta}%`} STA
                        </span>
                        <span aria-hidden="true" className="text-slate-600">·</span>
                        <span className="text-slate-400">+{drill.baseXp} XP</span>
                      </div>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-400 leading-snug">
                    {drill.summary}
                  </div>

                  <div className="text-[11px] text-slate-500 font-mono truncate">
                    {drill.attributes.join(' · ')}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Right: Active 6-Slot Session & Squad Selector */}
        <aside className="xl:col-span-5 rounded-xl border border-slate-800 bg-[#131B24] p-5 space-y-5">
          {/* Session Header & 6 Slots */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-3">
              <div className="min-w-0">
                <div className="text-[11px] font-mono uppercase tracking-wider text-emerald-400">
                  Active Session
                </div>
                <h3 className="font-display text-2xl font-bold text-white truncate">
                  {sessionLabel}
                </h3>
              </div>
              <button
                type="button"
                onClick={handleClearDrills}
                disabled={slottedDrillIds.length === 0}
                className="px-2.5 py-1.5 rounded-lg border border-slate-800 text-xs text-slate-400 hover:text-white hover:border-slate-600 disabled:opacity-40 flex items-center gap-1 whitespace-nowrap shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Clear
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-2 gap-2">
              {Array.from({ length: 6 }).map((_, slotIdx) => {
                const drillId = slottedDrillIds[slotIdx];
                const drill = drillId ? DRILL_MAP[drillId] : null;
                if (!drill) {
                  return (
                    <div
                      key={`empty_${slotIdx}`}
                      className="h-[58px] rounded-lg border border-dashed border-slate-800 bg-[#0B1117]/60 flex items-center justify-center text-xs font-mono text-slate-600"
                    >
                      Slot {slotIdx + 1}
                    </div>
                  );
                }
                return (
                  <div
                    key={`${drill.id}_${slotIdx}`}
                    className="h-[58px] px-2.5 rounded-lg border border-slate-700/80 bg-[#0B1117] flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-medium text-white truncate">{drill.name}</div>
                      <div className="text-[11px] font-mono tabular-nums flex items-center gap-1.5 mt-0.5">
                        <span className={getIntensityTextClass(drill.intensity)}>
                          {drill.intensity}
                        </span>
                        <span className="text-slate-600">·</span>
                        <span className={drill.staminaDelta > 0 ? 'text-sky-400' : 'text-slate-400'}>
                          {drill.staminaDelta > 0 ? `+${drill.staminaDelta}%` : `${drill.staminaDelta}%`}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveSlot(slotIdx)}
                      aria-label={`Remove ${drill.name}`}
                      className="p-1 text-slate-500 hover:text-rose-400 transition-colors shrink-0"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })}
            </div>

            {/* Live Impact Summary */}
            <div className="rounded-lg border border-slate-800 bg-[#0B1117] p-3.5 space-y-2">
              <div className="grid grid-cols-4 gap-2 text-center font-mono tabular-nums">
                <div>
                  <div className="text-[10px] text-slate-400 uppercase">Condition</div>
                  <div
                    className={`text-sm font-semibold mt-0.5 ${
                      estimate.netStaminaDelta >= 0
                        ? 'text-sky-400'
                        : estimate.netStaminaDelta <= -24
                        ? 'text-rose-400'
                        : 'text-amber-400'
                    }`}
                  >
                    {estimate.netStaminaDelta > 0
                      ? `+${estimate.netStaminaDelta}%`
                      : `${estimate.netStaminaDelta}%`}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 uppercase">Avg XP</div>
                  <div className="text-sm font-semibold text-emerald-400 mt-0.5">
                    +{estimate.estimatedAvgXp}
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 uppercase">Readiness</div>
                  <div className="text-sm font-semibold text-emerald-300 mt-0.5">
                    +{estimate.readinessGain}%
                  </div>
                </div>
                <div>
                  <div className="text-[10px] text-slate-400 uppercase">Sharpness</div>
                  <div className="text-sm font-semibold text-amber-300 mt-0.5">
                    +{estimate.sharpnessGain.toFixed(1)}
                  </div>
                </div>
              </div>

              {estimate.varietyBonus && (
                <div className="border-t border-slate-800/80 pt-2 flex items-center justify-between text-[11px] font-mono">
                  <span className="text-slate-400">Mixed Drill Variety</span>
                  <span className="text-amber-400">+15% Readiness & Sharpness</span>
                </div>
              )}
            </div>
          </div>

          {/* Squad Player Selector */}
          <div className="space-y-2.5 border-t border-slate-800 pt-4">
            <div className="flex items-center justify-between gap-2">
              <div className="text-xs font-semibold text-white flex items-center gap-1.5">
                <Users className="w-3.5 h-3.5 text-emerald-400" />
                Select Players ({validSelectedIds.length} / {club.squad.length})
              </div>
              <button
                type="button"
                onClick={() => handleQuickSelectPlayers('clear')}
                className="text-[11px] text-slate-400 hover:text-white"
              >
                Deselect All
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  { id: 'starting_xi', label: 'Starting XI' },
                  { id: 'fit', label: 'Fit 75%+' },
                  { id: 'attackers', label: 'Attackers' },
                  { id: 'defenders', label: 'Defenders' },
                  { id: 'midfielders', label: 'Midfielders' },
                  { id: 'all', label: 'Full Squad' },
                ] as const
              ).map((btn) => (
                <button
                  key={btn.id}
                  type="button"
                  onClick={() => handleQuickSelectPlayers(btn.id)}
                  className="px-2.5 py-1 rounded border border-slate-800 bg-[#0B1117] text-[11px] font-medium text-slate-300 hover:border-slate-600 hover:text-white transition-colors whitespace-nowrap"
                >
                  {btn.label}
                </button>
              ))}
            </div>

            <div className="max-h-[250px] overflow-y-auto pr-1 space-y-1">
              {club.squad.map((p) => {
                const selected = validSelectedIds.includes(p.id);
                const sharpness = p.sharpness ?? 2;
                const projectedSta = Math.min(
                  100,
                  Math.max(20, Math.round(p.stamina + estimate.netStaminaDelta))
                );
                const tooTired = p.stamina < 30 && estimate.netStaminaDelta < 0;
                const isStarter = club.startingIds.includes(p.id);

                return (
                  <button
                    key={p.id}
                    type="button"
                    disabled={p.injuredMatches > 0}
                    onClick={() => togglePlayer(p.id)}
                    className={`w-full px-2.5 py-2 rounded-lg border text-left flex items-center justify-between gap-2 transition-colors ${
                      selected
                        ? tooTired
                          ? 'border-rose-500/60 bg-rose-500/10'
                          : 'border-emerald-500/50 bg-emerald-500/10'
                        : 'border-slate-800/80 bg-[#0B1117] hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <span
                        className={`w-4 h-4 rounded flex items-center justify-center border shrink-0 ${
                          selected
                            ? 'bg-emerald-500 border-emerald-500 text-slate-950'
                            : 'border-slate-700'
                        }`}
                      >
                        {selected && <Check className="w-3 h-3 stroke-[3]" />}
                      </span>
                      <span className="font-mono text-[11px] text-emerald-400 w-7 shrink-0">
                        {p.position}
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-medium text-white truncate">
                          {p.name}
                          {isStarter && (
                            <span className="ml-1.5 text-[10px] font-mono text-slate-400">XI</span>
                          )}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 tabular-nums">
                          OVR {p.rating} · Sharpness {sharpness.toFixed(1)}/5
                        </div>
                      </div>
                    </div>

                    <div className="text-right font-mono text-xs tabular-nums shrink-0">
                      <span
                        className={
                          p.stamina < 45
                            ? 'text-rose-400'
                            : p.stamina < 70
                            ? 'text-amber-400'
                            : 'text-emerald-400'
                        }
                      >
                        {p.stamina}%
                      </span>
                      {selected && estimate.netStaminaDelta !== 0 && (
                        <span className="text-[10px] text-slate-400 ml-1">→ {projectedSta}%</span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {exhaustedSelectedCount > 0 && (
              <div className="text-xs text-rose-400 font-medium">
                {exhaustedSelectedCount} selected player(s) below 30% stamina. Deselect them or add Cryo & Active Physio first.
              </div>
            )}

            <button
              type="button"
              disabled={!canStartSession}
              onClick={handleLaunchSession}
              className="w-full py-3 rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-sm font-semibold transition-colors flex items-center justify-center gap-2"
            >
              <Play className="w-4 h-4 fill-current" />
              Start Training Session ({slottedDrillIds.length} Drills · {validSelectedIds.length} Players)
            </button>
          </div>

          {/* Last Completed Session Summary */}
          {lastSessionSummary && (
            <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/[0.06] p-3.5 space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-emerald-300 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5" />
                  Completed: {lastSessionSummary.sessionName}
                </span>
                <span className="font-mono text-slate-400 tabular-nums">
                  {lastSessionSummary.playersTrained} players
                </span>
              </div>
              <div className="text-xs font-mono text-slate-300 tabular-nums flex flex-wrap gap-x-3 gap-y-1">
                <span>Avg +{lastSessionSummary.avgXpGain} XP</span>
                <span className="text-emerald-300">Readiness +{lastSessionSummary.readinessGain}%</span>
                <span className="text-amber-300">Sharpness +{lastSessionSummary.sharpnessAvgGain.toFixed(1)}</span>
              </div>
              {lastSessionSummary.leveledUpPlayers.length > 0 && (
                <div className="text-xs font-semibold text-amber-300">
                  Rating Upgrade (+1 OVR): {lastSessionSummary.leveledUpPlayers.join(', ')}
                </div>
              )}
            </div>
          )}
        </aside>
      </div>

      {/* 5. Bottom Split: Youth Academy (7 cols) + Closest to Level Up (5 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 rounded-xl border border-slate-800 bg-[#131B24] p-5 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
            <div className="flex items-center gap-2.5">
              <GraduationCap className="w-5 h-5 text-amber-400" />
              <div>
                <h3 className="text-base font-semibold text-white flex items-center gap-1.5">
                  <span>Youth Academy Prospects</span>
                  <HelpTip
                    title="Youth Academy & Special Traits"
                    text="Upgrading your Youth Academy accelerates prospect development after each matchday. Once a prospect reaches 100%, promote them directly into your senior squad as a red PRODIGY with their signature trait."
                  />
                </h3>
                <p className="text-xs text-slate-400">
                  Academy Lv.{club.facilities.academyLevel} · Prospects advance after every matchday and can be promoted at 100%.
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            {academy.map((prospect) => {
              const ready = prospect.progress >= 100;
              return (
                <div
                  key={prospect.id}
                  className="p-4 rounded-lg border border-slate-800 bg-[#0B1117] flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-emerald-400 font-semibold">
                        {prospect.position}
                      </span>
                      <span className="text-sm font-semibold text-white">{prospect.name}</span>
                      <SpecialPlayerTag label={prospect.trait} />
                    </div>
                    <div className="text-xs text-slate-400 font-mono tabular-nums">
                      Age {prospect.age} · {prospect.nationality} · OVR {prospect.rating} / POT{' '}
                      {prospect.potential}
                    </div>
                    <div className="flex items-center gap-2.5 pt-1">
                      <div className="w-40 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${ready ? 'bg-amber-400' : 'bg-emerald-400'}`}
                          style={{ width: `${Math.min(100, prospect.progress)}%` }}
                        />
                      </div>
                      <span className="text-xs font-mono text-slate-400 tabular-nums">
                        {Math.min(100, prospect.progress)}% Ready
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={!ready}
                    onClick={() => onPromoteProspect(prospect.id)}
                    className={`px-4 py-2 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                      ready
                        ? 'bg-emerald-500 text-slate-950 hover:bg-emerald-400'
                        : 'border border-slate-800 text-slate-500 cursor-not-allowed'
                    }`}
                  >
                    {ready ? 'Promote to First Team' : 'Developing...'}
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Dynamic Growth Watchlist */}
        <section className="lg:col-span-5 rounded-xl border border-slate-800 bg-[#131B24] p-5 space-y-4">
          <div className="border-b border-slate-800 pb-3.5 flex items-center justify-between">
            <div>
              <h3 className="text-base font-semibold text-white">Closest to Rating Upgrade</h3>
              <p className="text-xs text-slate-400">
                Dynamic player growth reaches +1 OVR at 100 XP.
              </p>
            </div>
            <HeartPulse className="w-4 h-4 text-emerald-400 shrink-0" />
          </div>

          <div className="divide-y divide-slate-800/70">
            {risingStars.map((p) => (
              <div key={p.id} className="py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-white truncate">
                    {p.name}
                    <span className="ml-2 font-mono text-xs text-slate-400">
                      {p.rating} → {p.rating + 1}
                    </span>
                  </div>
                  <div className="text-xs text-slate-400 font-mono tabular-nums">
                    {p.position} · Age {p.age} · Ceiling {p.potential} · Sharp {(p.sharpness ?? 2).toFixed(1)}
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <div className="w-20 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-emerald-400"
                      style={{ width: `${Math.min(100, p.xp)}%` }}
                    />
                  </div>
                  <span className="font-mono text-xs text-emerald-400 w-9 text-right tabular-nums">
                    {p.xp}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
