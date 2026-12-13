import React, { useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  ChevronLeft,
  ChevronRight,
  Flame,
  Lightbulb,
  PlaySquare,
  RefreshCw,
  Shield,
  Sparkles,
  Target,
  UserMinus,
  Zap,
} from 'lucide-react';
import { FORMATION_SLOTS, formatMoney } from '../data/assets';
import { MAX_SELLABLE_AGE, RETIRE_AGE } from '../data/campusConfig';
import {
  getPlayerShirtNumber,
  getStaminaDotColor,
  getStaminaLabel,
} from '../data/clubExtras';
import { autoPickLineup } from '../data/clubGenerator';
import {
  LINE_TACTIC_LABELS,
  getPlayerScoutProfile,
  getResolvedLineTactics,
} from '../data/scoutAnalysis';
import {
  Club,
  DefenderLineTactic,
  Formation,
  ForwardLineTactic,
  MatchTempo,
  Mentality,
  MidfieldLineTactic,
  PassingStyle,
  Player,
  Position,
  PressingIntensity,
  Tactics,
} from '../types/game';
import { buildTeamSettingsSuggestion, TacticalSuggestion } from '../utils/tacticalAdvisor';
import { HelpTip } from './HelpTip';
import { SpecialPlayerTag } from './SpecialPlayerTag';

interface SquadTacticsViewProps {
  club: Club;
  nextOpponent?: Club | null;
  isNextMatchHome?: boolean;
  boostShots: number;
  videoRecoveriesRemaining: number;
  onUpdateTactics: (tactics: Tactics) => void;
  onSwapPlayers: (playerIdA: string, playerIdB: string) => void;
  onAutoPick: () => void;
  onSellPlayer: (playerId: string) => void;
  onRetirePlayerEarly: (playerId: string) => void;
  onOpenSponsorVideo: () => void;
  onOpenBoostShots: (playerId?: string) => void;
}

const FORMATIONS: Formation[] = ['4-3-3', '4-4-2', '4-2-3-1', '3-5-2', '5-3-2'];
const MENTALITIES: { id: Mentality; label: string }[] = [
  { id: 'defensive', label: 'Defensive' },
  { id: 'balanced', label: 'Balanced' },
  { id: 'attacking', label: 'Attacking' },
  { id: 'all_out', label: 'All-Out' },
];
const PASSING: { id: PassingStyle; label: string }[] = [
  { id: 'short', label: 'Short' },
  { id: 'mixed', label: 'Mixed' },
  { id: 'direct', label: 'Direct' },
];
const PRESSING: { id: PressingIntensity; label: string }[] = [
  { id: 'low', label: 'Low Block' },
  { id: 'mid', label: 'Mid Press' },
  { id: 'high', label: 'High Press' },
];
const TEMPOS: { id: MatchTempo; label: string }[] = [
  { id: 'patient', label: 'Patient' },
  { id: 'normal', label: 'Normal' },
  { id: 'fast', label: 'Fast' },
];

const FORWARD_LINE_ORDER: ForwardLineTactic[] = ['attack_only', 'support_midfield', 'drop_deep'];
const MIDFIELD_LINE_ORDER: MidfieldLineTactic[] = ['push_forward', 'stay_in_position', 'protect_defence'];
const DEFENDER_LINE_ORDER: DefenderLineTactic[] = ['attacking_fullbacks', 'support_midfield', 'defend_deep'];

const POSITION_ORDER: Record<Position, number> = {
  GK: 0,
  DEF: 1,
  MID: 2,
  FWD: 3,
};

function getLastName(name: string): string {
  const parts = name.trim().split(/\s+/);
  return parts[parts.length - 1] ?? name;
}

export const SquadTacticsView: React.FC<SquadTacticsViewProps> = ({
  club,
  nextOpponent = null,
  isNextMatchHome = true,
  boostShots,
  videoRecoveriesRemaining,
  onUpdateTactics,
  onSwapPlayers,
  onAutoPick,
  onSellPlayer,
  onRetirePlayerEarly,
  onOpenSponsorVideo,
  onOpenBoostShots,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [posFilter, setPosFilter] = useState<'ALL' | Position>('ALL');
  const [confirmSellId, setConfirmSellId] = useState<string | null>(null);
  const [confirmRetireId, setConfirmRetireId] = useState<string | null>(null);
  const [strategyTab, setStrategyTab] = useState<Mentality>(club.tactics.mentality);
  const [activeSuggestion, setActiveSuggestion] = useState<TacticalSuggestion | null>(null);
  const [appliedSuggestionNote, setAppliedSuggestionNote] = useState(false);

  const handleRequestSuggestion = () => {
    setAppliedSuggestionNote(false);
    setActiveSuggestion(buildTeamSettingsSuggestion(club, nextOpponent, isNextMatchHome));
  };

  const handleApplySuggestion = () => {
    if (!activeSuggestion) return;
    onUpdateTactics(activeSuggestion.tactics);
    onAutoPick();
    setAppliedSuggestionNote(true);
  };

  const playerIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    club.squad.forEach((p, idx) => map.set(p.id, idx));
    return map;
  }, [club.squad]);

  const playerMap = useMemo(() => {
    const map = new Map<string, Player>();
    club.squad.forEach((p) => map.set(p.id, p));
    return map;
  }, [club.squad]);

  const starters = club.startingIds
    .map((id) => playerMap.get(id))
    .filter((p): p is Player => Boolean(p));

  // Strictly sorted bench by playing position: GK -> DEF -> MID -> FWD, then rating descending
  const sortedBench = useMemo(() => {
    return club.benchIds
      .map((id) => playerMap.get(id))
      .filter((p): p is Player => Boolean(p))
      .sort((a, b) => POSITION_ORDER[a.position] - POSITION_ORDER[b.position] || b.rating - a.rating);
  }, [club.benchIds, playerMap]);

  const reserves = useMemo(() => {
    return club.squad
      .filter((p) => !club.startingIds.includes(p.id) && !club.benchIds.includes(p.id))
      .sort((a, b) => POSITION_ORDER[a.position] - POSITION_ORDER[b.position] || b.rating - a.rating);
  }, [club.squad, club.startingIds, club.benchIds]);

  const slots = FORMATION_SLOTS[club.tactics.formation];
  const resolvedLines = getResolvedLineTactics(club.tactics);

  const handleSelectPlayer = (playerId: string) => {
    if (!selectedId) {
      setSelectedId(playerId);
      return;
    }
    if (selectedId === playerId) {
      setSelectedId(null);
      return;
    }
    onSwapPlayers(selectedId, playerId);
    setSelectedId(null);
  };

  const handleFormationChange = (formation: Formation) => {
    onUpdateTactics({ ...club.tactics, formation });
    const ideal = autoPickLineup(club.squad, formation);
    if (club.startingIds.length !== 11 && ideal.startingIds.length === 11) {
      onAutoPick();
    }
  };

  const cycleLineTactic = <T extends string>(
    list: readonly T[],
    current: T,
    dir: -1 | 1,
    field: 'forwardLine' | 'midfieldLine' | 'defenderLine'
  ) => {
    const idx = list.indexOf(current);
    const nextIdx = (idx + dir + list.length) % list.length;
    onUpdateTactics({
      ...club.tactics,
      ...resolvedLines,
      [field]: list[nextIdx],
    });
  };

  const filteredSquad = useMemo(() => {
    return club.squad
      .filter((p) => (posFilter === 'ALL' ? true : p.position === posFilter))
      .sort((a, b) => POSITION_ORDER[a.position] - POSITION_ORDER[b.position] || b.rating - a.rating);
  }, [club.squad, posFilter]);

  return (
    <div className="space-y-6">
      {/* Top Grid: Horizontal Landscape Stadium Pitch + Position-Sorted Bench (7 cols) | Tactical Board & Line Tactics (5 cols) */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-start">
        {/* Left: Horizontal Sideways Pitch & Bench Strip Below */}
        <section className="md:col-span-7 rounded-xl border border-slate-800 bg-[#131B24] p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div>
              <h2 className="font-display text-2xl font-bold text-white leading-tight flex items-center gap-2">
                <span>Matchday Lineup · {club.tactics.formation}</span>
                <HelpTip
                  title="Matchday Lineup & Swaps"
                  text="Tap any starter or substitute to swap them instantly. Keep tired players fresh before kickoff — high starter stamina and natural positional fit boost match performance."
                />
              </h2>
              <p className="text-xs text-slate-400">
                {selectedId
                  ? `Select another player to swap with ${playerMap.get(selectedId)?.name ?? ''}.`
                  : 'Click any starter or substitute below to swap positions instantly.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => onOpenBoostShots()}
                className="px-2.5 py-1.5 text-xs font-semibold rounded-lg bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 hover:bg-emerald-500/25 transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <Zap className="w-3.5 h-3.5" />
                Boosts ({boostShots})
              </button>
              {club.squad.some((p) => p.stamina < 100) && videoRecoveriesRemaining > 0 && (
                <button
                  type="button"
                  onClick={onOpenSponsorVideo}
                  className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 transition-colors flex items-center gap-1.5 whitespace-nowrap"
                >
                  <PlaySquare className="w-3.5 h-3.5 text-emerald-400" />
                  +5% STA
                </button>
              )}
              <button
                type="button"
                onClick={onAutoPick}
                className="px-2.5 py-1.5 text-xs font-medium rounded-lg border border-slate-700 text-slate-200 hover:bg-slate-800 transition-colors flex items-center gap-1.5 whitespace-nowrap"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Best XI
              </button>
            </div>
          </div>

          {/* Stamina Dot Legend + Attack Direction (above pitch so it never overlaps player cards) */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[10px] font-mono text-emerald-100/85">
            <div className="flex items-center gap-2">
              <span>Stamina:</span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
                Max
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#EAB308]" />
                Mid
              </span>
              <span className="inline-flex items-center gap-1">
                <span className="w-2 h-2 rounded-full bg-[#EF4444]" />
                Low
              </span>
            </div>
            <span>Attack →</span>
          </div>

          {/* Horizontal Landscape Tactical Pitch (Attacking Left -> Right: GK on left, FWD on right) */}
          <div className="relative w-full aspect-[16/10] max-h-[430px] mx-auto rounded-xl overflow-hidden border border-emerald-900/80 bg-[#0E512E] select-none shadow-inner">
            {/* Vertical Mowed Grass Stripes (Landscape Pitch) */}
            <div
              className="absolute inset-0 opacity-30"
              style={{
                backgroundImage:
                  'repeating-linear-gradient(90deg, rgba(255,255,255,0.08) 0px, rgba(255,255,255,0.08) 10%, transparent 10%, transparent 20%)',
              }}
            />

            {/* Crisp Horizontal Pitch Chalk Lines SVG */}
            <svg
              viewBox="0 0 160 100"
              className="absolute inset-0 w-full h-full pointer-events-none"
              preserveAspectRatio="none"
            >
              {/* Outer Touchlines */}
              <rect x="3" y="3" width="154" height="94" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="0.55" />
              {/* Halfway Line & Center Circle */}
              <line x1="80" y1="3" x2="80" y2="97" stroke="rgba(255,255,255,0.4)" strokeWidth="0.55" />
              <circle cx="80" cy="50" r="13" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="0.55" />
              <circle cx="80" cy="50" r="0.9" fill="rgba(255,255,255,0.55)" />
              {/* Left (Own) Penalty Area */}
              <rect x="3" y="22" width="22" height="56" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="0.55" />
              <rect x="3" y="36" width="8" height="28" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="0.55" />
              <path d="M 25 40 A 12 12 0 0 1 25 60" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="0.55" />
              {/* Right (Opponent) Penalty Area */}
              <rect x="135" y="22" width="22" height="56" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="0.55" />
              <rect x="149" y="36" width="8" height="28" fill="none" stroke="rgba(255,255,255,0.4)" strokeWidth="0.55" />
              <path d="M 135 40 A 12 12 0 0 0 135 60" fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="0.55" />
            </svg>

            {/* 11 Ultra-Compact Starting Player Nodes: Shirt #, Position, Stamina Dot, Last Name, Form */}
            {slots.map((slot, idx) => {
              const player = starters[idx];
              if (!player) return null;
              const isSelected = selectedId === player.id;
              const outOfPos = player.position !== slot.role;
              const shirtNum = getPlayerShirtNumber(player, playerIndexMap.get(player.id) ?? idx);
              const dotColor = getStaminaDotColor(player.stamina);
              const staLabel = getStaminaLabel(player.stamina);

              // Horizontal layout: x=GK(left)..FWD(right), y=top wing..bottom wing
              const leftPct = 8 + (slot.x / 100) * 84;
              const topPct = 10 + (slot.y / 100) * 80;

              return (
                <button
                  key={player.id}
                  type="button"
                  title={`${player.name} (#${shirtNum} ${slot.label}) · Form ${player.form.toFixed(1)} · Stamina ${player.stamina}% (${staLabel})`}
                  onClick={() => handleSelectPlayer(player.id)}
                  style={{ left: `${leftPct}%`, top: `${topPct}%` }}
                  className={`absolute -translate-x-1/2 -translate-y-1/2 w-[68px] sm:w-[76px] rounded-md border text-left px-1.5 py-1 transition-all duration-150 focus:outline-none shadow-md ${
                    isSelected
                      ? 'bg-[#0B1117] border-emerald-400 ring-2 ring-emerald-400/50 scale-105 z-30'
                      : outOfPos
                      ? 'bg-[#1A140B]/95 border-amber-400/90 hover:scale-105 z-10'
                      : 'bg-[#0B1117]/92 border-slate-700/90 hover:border-emerald-400/80 hover:scale-105 z-10'
                  }`}
                >
                  {/* Row 1: Shirt # + Position + Stamina Color Dot */}
                  <div className="flex items-center justify-between gap-1 text-[9px] font-mono leading-none">
                    <div className="flex items-center gap-1 min-w-0">
                      <span className="font-bold text-white tabular-nums">#{shirtNum}</span>
                      <span className={outOfPos ? 'text-amber-400 font-semibold' : 'text-emerald-400 font-semibold'}>
                        {slot.label}
                      </span>
                    </div>
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/40"
                      style={{ backgroundColor: dotColor }}
                      aria-label={`Stamina ${player.stamina}%`}
                    />
                  </div>

                  {/* Row 2: Last Name + Form Rating */}
                  <div className="mt-1 flex items-center justify-between gap-1 leading-none">
                    <span className="text-[10px] font-semibold text-slate-100 truncate">
                      {getLastName(player.name)}
                    </span>
                    <span
                      className={`text-[9px] font-mono font-bold tabular-nums shrink-0 ${
                        player.form >= 7.5
                          ? 'text-emerald-300'
                          : player.form < 6.4
                          ? 'text-amber-300'
                          : 'text-slate-300'
                      }`}
                    >
                      {player.form.toFixed(1)}
                    </span>
                  </div>
                  {(player.matchBoost ?? 0) > 0 && (
                    <div className="mt-0.5 text-[8px] font-mono text-emerald-400 leading-none">
                      +{player.matchBoost} OVR
                    </div>
                  )}
                </button>
              );
            })}
          </div>

          {/* Substitutes Bench Strip Directly Below Pitch — Strictly Sorted by Position (GK -> DEF -> MID -> FWD) */}
          <div className="rounded-lg border border-slate-800 bg-[#0B1117] p-2.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="font-semibold text-slate-200">
                Substitutes Bench ({sortedBench.length})
              </div>
              <div className="text-[11px] font-mono text-slate-400">
                GK → DEF → MID → FWD
              </div>
            </div>

            <div className="grid grid-cols-4 sm:grid-cols-7 gap-1.5">
              {sortedBench.map((p) => {
                const isSelected = selectedId === p.id;
                const shirtNum = getPlayerShirtNumber(p, playerIndexMap.get(p.id) ?? 0);
                const dotColor = getStaminaDotColor(p.stamina);
                return (
                  <button
                    key={p.id}
                    type="button"
                    title={`${p.name} (#${shirtNum} ${p.position}) · Form ${p.form.toFixed(1)} · Stamina ${p.stamina}%`}
                    onClick={() => handleSelectPlayer(p.id)}
                    className={`px-2 py-1.5 rounded-md border text-left transition-colors ${
                      isSelected
                        ? 'border-emerald-400 bg-emerald-500/15'
                        : 'border-slate-800 bg-[#131B24] hover:border-slate-600'
                    }`}
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono leading-none">
                      <span className="flex items-center gap-1">
                        <span className="text-slate-200 font-bold tabular-nums">#{shirtNum}</span>
                        <span
                          className={`font-bold ${
                            p.position === 'GK'
                              ? 'text-amber-400'
                              : p.position === 'DEF'
                              ? 'text-sky-400'
                              : p.position === 'MID'
                              ? 'text-emerald-400'
                              : 'text-rose-400'
                          }`}
                        >
                          {p.position}
                        </span>
                      </span>
                      <span
                        className="w-2.5 h-2.5 rounded-full shrink-0 border border-black/40"
                        style={{ backgroundColor: dotColor }}
                      />
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-1">
                      <span className="text-[11px] text-slate-100 font-medium truncate">
                        {getLastName(p.name)}
                      </span>
                      <span className="text-[10px] font-mono text-slate-400 tabular-nums shrink-0">
                        {p.form.toFixed(1)}
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Reserves Squad Strip Directly Below Substitutes Bench (All Remaining Club Players) */}
          <div className="rounded-lg border border-slate-800/90 bg-[#080E18] p-2.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="font-semibold text-slate-300 flex items-center gap-1.5">
                <span>Reserves ({reserves.length})</span>
                <span className="text-[10px] font-mono text-slate-500">
                  · Click any Reserve to swap into XI or Bench
                </span>
              </div>
              <div className="text-[11px] font-mono text-slate-500">
                Outside Matchday 18
              </div>
            </div>

            {reserves.length === 0 ? (
              <div className="text-[11px] font-mono text-slate-500 py-2 text-center border border-dashed border-slate-800 rounded-md">
                All {club.squad.length} club players are currently in your Matchday 18 (11 Starters + 7 Subs).
              </div>
            ) : (
              <div className="grid grid-cols-3 sm:grid-cols-5 lg:grid-cols-6 gap-1.5">
                {reserves.map((p) => {
                  const isSelected = selectedId === p.id;
                  const shirtNum = getPlayerShirtNumber(p, playerIndexMap.get(p.id) ?? 0);
                  const dotColor = getStaminaDotColor(p.stamina);
                  return (
                    <button
                      key={p.id}
                      type="button"
                      title={`${p.name} (#${shirtNum} ${p.position}) · OVR ${p.rating} · Form ${p.form.toFixed(1)} · Stamina ${p.stamina}%`}
                      onClick={() => handleSelectPlayer(p.id)}
                      className={`px-2 py-1.5 rounded-md border text-left transition-colors ${
                        isSelected
                          ? 'border-[#0088FF] bg-[#0088FF]/20 ring-1 ring-[#0088FF]/50'
                          : 'border-slate-800/80 bg-[#0F1726] hover:border-[#0088FF]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono leading-none">
                        <span className="flex items-center gap-1">
                          <span className="text-slate-300 font-bold tabular-nums">#{shirtNum}</span>
                          <span
                            className={`font-bold ${
                              p.position === 'GK'
                                ? 'text-amber-400'
                                : p.position === 'DEF'
                                ? 'text-sky-400'
                                : p.position === 'MID'
                                ? 'text-emerald-400'
                                : 'text-rose-400'
                            }`}
                          >
                            {p.position}
                          </span>
                        </span>
                        <span
                          className="w-2 h-2 rounded-full shrink-0 border border-black/40"
                          style={{ backgroundColor: dotColor }}
                        />
                      </div>
                      <div className="mt-1 flex items-center justify-between gap-1">
                        <span className="text-[11px] text-slate-200 font-medium truncate">
                          {getLastName(p.name)}
                        </span>
                        <span className="text-[10px] font-mono font-bold text-[#38BDF8] tabular-nums shrink-0">
                          {p.rating}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* Right: Tactical Instructions + OSM Line Tactics Visual Control (5 cols) */}
        <section className="md:col-span-5 rounded-xl border border-slate-800 bg-[#131B24] p-4 space-y-4">
          <div className="border-b border-slate-800 pb-3.5 flex flex-wrap items-start justify-between gap-2.5">
            <div>
              <h2 className="font-display text-2xl font-bold text-white flex items-center gap-2">
                <span>Tactical Instructions</span>
                <HelpTip
                  title="Winning With Team Settings"
                  text="Matching your formation, mentality, passing, pressing, and line instructions to your squad stamina and opponent style makes a huge difference — disciplined settings can upset stronger teams."
                />
              </h2>
              <p className="text-xs text-slate-400 mt-0.5">
                Set your formation, line movement orders, mentality, and pressing intensity.
              </p>
            </div>
            <button
              type="button"
              onClick={handleRequestSuggestion}
              className="px-3 py-1.5 rounded-lg bg-[#0088FF]/20 hover:bg-[#0088FF]/30 border border-[#0088FF]/60 text-[#38BDF8] hover:text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0"
            >
              <Lightbulb className="w-3.5 h-3.5 text-amber-300" />
              <span>Suggest Team Settings</span>
            </button>
          </div>

          {/* On-Demand Coach Team Settings Advisor (only shown when asked) */}
          {activeSuggestion && (
            <div className="rounded-xl border border-[#0088FF]/55 bg-[#091529] p-3.5 space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-[11px] font-mono text-[#38BDF8]">
                    Coach Advisor · {activeSuggestion.venueLabel} · {activeSuggestion.styleTag}
                  </div>
                  <div className="text-sm font-bold text-white mt-0.5">{activeSuggestion.headline}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setActiveSuggestion(null)}
                  className="px-2.5 py-1 rounded-md border border-[#FF2800]/55 bg-[#FF2800]/15 text-[#FF7A63] hover:bg-[#FF2800]/25 text-[11px] font-bold shrink-0 transition-colors"
                >
                  Exit
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11px] font-mono text-emerald-300 bg-[#060E1C] rounded-lg px-2.5 py-2 border border-[#1B2D52]">
                <span>{activeSuggestion.tactics.formation}</span>
                <span className="text-slate-600">·</span>
                <span className="capitalize">{activeSuggestion.tactics.mentality.replace('_', ' ')}</span>
                <span className="text-slate-600">·</span>
                <span className="capitalize">{activeSuggestion.tactics.passing} Pass</span>
                <span className="text-slate-600">·</span>
                <span className="capitalize">{activeSuggestion.tactics.pressing} Press</span>
                <span className="text-slate-600">·</span>
                <span className="capitalize">{activeSuggestion.tactics.tempo} Tempo</span>
              </div>

              <ul className="list-disc pl-4 space-y-1 text-[11px] text-slate-300 leading-relaxed">
                {activeSuggestion.reasons.map((r, i) => (
                  <li key={i}>{r}</li>
                ))}
              </ul>

              <div className="flex items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={handleApplySuggestion}
                  className="px-3.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-bold transition-colors whitespace-nowrap"
                >
                  Apply Recommended Settings &amp; Best XI
                </button>
                {appliedSuggestionNote && (
                  <span className="text-[11px] font-semibold text-emerald-400">Settings applied!</span>
                )}
              </div>
            </div>
          )}

          {/* OSM-Style Line Tactics Module with Live Mini Pitch Arrows */}
          <div className="rounded-lg border border-slate-800 bg-[#0B1117] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-white inline-flex items-center gap-1.5">
                <span>Line Tactics</span>
                <HelpTip
                  title="Line Movement Orders"
                  text="Control how each unit moves off the ball. Pushing forwards and midfielders forward increases attacking threat; setting midfielders to Protect Defence and defenders to Defend Deep creates a rock-solid counter shell."
                />
              </div>
              <span className="text-[11px] font-mono text-slate-400">Live Match Impact</span>
            </div>

            <div className="grid grid-cols-12 gap-3.5 items-center">
              {/* Mini Tactical Arrow Pitch SVG */}
              <div className="col-span-5">
                <svg
                  viewBox="0 0 100 132"
                  className="w-full h-auto rounded-lg border border-emerald-900/80 bg-[#0E5A2E] block"
                >
                  {/* Grass stripes */}
                  <rect x="0" y="0" width="100" height="22" fill="rgba(255,255,255,0.05)" />
                  <rect x="0" y="44" width="100" height="22" fill="rgba(255,255,255,0.05)" />
                  <rect x="0" y="88" width="100" height="22" fill="rgba(255,255,255,0.05)" />

                  {/* Pitch Lines */}
                  <rect x="4" y="4" width="92" height="124" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
                  <line x1="4" y1="66" x2="96" y2="66" stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
                  <circle cx="50" cy="66" r="12" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
                  <rect x="26" y="4" width="48" height="18" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1" />
                  <rect x="26" y="110" width="48" height="18" fill="none" stroke="rgba(255,255,255,0.45)" strokeWidth="1" />

                  {/* FORWARDS ARROW (Sky Blue) */}
                  {resolvedLines.forwardLine === 'attack_only' && (
                    <g fill="#38BDF8" stroke="#0C4A6E" strokeWidth="1.2">
                      <path d="M 50 11 L 60 24 L 54 24 L 54 44 L 46 44 L 46 24 L 40 24 Z" />
                    </g>
                  )}
                  {resolvedLines.forwardLine === 'support_midfield' && (
                    <g fill="#38BDF8" stroke="#0C4A6E" strokeWidth="1.2">
                      <path d="M 50 14 L 58 24 L 53.5 24 L 53.5 40 L 58 40 L 50 50 L 42 40 L 46.5 40 L 46.5 24 L 42 24 Z" />
                    </g>
                  )}
                  {resolvedLines.forwardLine === 'drop_deep' && (
                    <g fill="#38BDF8" stroke="#0C4A6E" strokeWidth="1.2">
                      <path d="M 46 16 L 54 16 L 54 44 L 60 44 L 50 57 L 40 44 L 46 44 Z" />
                    </g>
                  )}

                  {/* MIDFIELDERS ARROWS (Amber Gold) */}
                  {resolvedLines.midfieldLine === 'push_forward' && (
                    <g fill="#FBBF24" stroke="#78350F" strokeWidth="1.1">
                      <path d="M 24 44 L 31 54 L 27 54 L 27 72 L 21 72 L 21 54 L 17 54 Z" />
                      <path d="M 76 44 L 83 54 L 79 54 L 79 72 L 73 72 L 73 54 L 69 54 Z" />
                    </g>
                  )}
                  {resolvedLines.midfieldLine === 'stay_in_position' && (
                    <g fill="#FBBF24" stroke="#78350F" strokeWidth="1">
                      {/* Left 4-way cross */}
                      <path d="M 24 54 L 28 60 L 25.5 60 L 25.5 64.5 L 30 64.5 L 30 62 L 36 66 L 30 70 L 30 67.5 L 25.5 67.5 L 25.5 72 L 28 72 L 24 78 L 20 72 L 22.5 72 L 22.5 67.5 L 18 67.5 L 18 70 L 12 66 L 18 62 L 18 64.5 L 22.5 64.5 L 22.5 60 L 20 60 Z" />
                      {/* Right 4-way cross */}
                      <path d="M 76 54 L 80 60 L 77.5 60 L 77.5 64.5 L 82 64.5 L 82 62 L 88 66 L 82 70 L 82 67.5 L 77.5 67.5 L 77.5 72 L 80 72 L 76 78 L 72 72 L 74.5 72 L 74.5 67.5 L 70 67.5 L 70 70 L 64 66 L 70 62 L 70 64.5 L 74.5 64.5 L 74.5 60 L 72 60 Z" />
                    </g>
                  )}
                  {resolvedLines.midfieldLine === 'protect_defence' && (
                    <g fill="#FBBF24" stroke="#78350F" strokeWidth="1.1">
                      <path d="M 21 58 L 27 58 L 27 78 L 31 78 L 24 88 L 17 78 L 21 78 Z" />
                      <path d="M 73 58 L 79 58 L 79 78 L 83 78 L 76 88 L 69 78 L 73 78 Z" />
                    </g>
                  )}

                  {/* DEFENDERS ARROWS (Coral Orange) */}
                  {resolvedLines.defenderLine === 'attacking_fullbacks' && (
                    <g fill="#FB7185" stroke="#881337" strokeWidth="1.1">
                      <path d="M 18 78 L 24 87 L 20.5 87 L 20.5 106 L 15.5 106 L 15.5 87 L 12 87 Z" />
                      <path d="M 82 78 L 88 87 L 84.5 87 L 84.5 106 L 79.5 106 L 79.5 87 L 76 87 Z" />
                      <rect x="44" y="100" width="12" height="6" rx="2" />
                    </g>
                  )}
                  {resolvedLines.defenderLine === 'support_midfield' && (
                    <g fill="#FB7185" stroke="#881337" strokeWidth="1.1">
                      <path d="M 50 82 L 59 93 L 53.5 93 L 53.5 108 L 46.5 108 L 46.5 93 L 41 93 Z" />
                    </g>
                  )}
                  {resolvedLines.defenderLine === 'defend_deep' && (
                    <g fill="#FB7185" stroke="#881337" strokeWidth="1">
                      <path d="M 50 92 L 55 99 L 52 99 L 52 104 L 59 104 L 59 101.5 L 66 105.5 L 59 109.5 L 59 107 L 41 107 L 41 109.5 L 34 105.5 L 41 101.5 L 41 104 L 48 104 L 48 99 L 45 99 Z" />
                    </g>
                  )}
                </svg>
              </div>

              {/* 3 Interactive OSM-Style Line Steppers */}
              <div className="col-span-7 space-y-3">
                {/* Forwards */}
                <div className="space-y-1">
                  <div className="text-[11px] font-semibold text-sky-400 text-center">Forwards</div>
                  <div className="flex items-center justify-between gap-1.5">
                    <button
                      type="button"
                      aria-label="Previous forward line tactic"
                      onClick={() =>
                        cycleLineTactic(FORWARD_LINE_ORDER, resolvedLines.forwardLine, -1, 'forwardLine')
                      }
                      className="w-7 h-7 rounded-full bg-[#131B24] border border-slate-700 text-sky-400 hover:bg-slate-800 flex items-center justify-center shrink-0"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <div className="text-xs font-semibold text-white text-center leading-tight">
                      {LINE_TACTIC_LABELS.forwardLine[resolvedLines.forwardLine]}
                    </div>
                    <button
                      type="button"
                      aria-label="Next forward line tactic"
                      onClick={() =>
                        cycleLineTactic(FORWARD_LINE_ORDER, resolvedLines.forwardLine, 1, 'forwardLine')
                      }
                      className="w-7 h-7 rounded-full bg-[#131B24] border border-slate-700 text-sky-400 hover:bg-slate-800 flex items-center justify-center shrink-0"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center justify-center gap-1.5 pt-0.5">
                    {FORWARD_LINE_ORDER.map((id) => (
                      <span
                        key={id}
                        className={`w-1.5 h-1.5 rounded-full ${
                          resolvedLines.forwardLine === id ? 'bg-sky-400' : 'bg-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Midfielders */}
                <div className="space-y-1 border-t border-slate-800/80 pt-2.5">
                  <div className="text-[11px] font-semibold text-amber-400 text-center">Midfielders</div>
                  <div className="flex items-center justify-between gap-1.5">
                    <button
                      type="button"
                      aria-label="Previous midfield line tactic"
                      onClick={() =>
                        cycleLineTactic(MIDFIELD_LINE_ORDER, resolvedLines.midfieldLine, -1, 'midfieldLine')
                      }
                      className="w-7 h-7 rounded-full bg-[#131B24] border border-slate-700 text-amber-400 hover:bg-slate-800 flex items-center justify-center shrink-0"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <div className="text-xs font-semibold text-white text-center leading-tight">
                      {LINE_TACTIC_LABELS.midfieldLine[resolvedLines.midfieldLine]}
                    </div>
                    <button
                      type="button"
                      aria-label="Next midfield line tactic"
                      onClick={() =>
                        cycleLineTactic(MIDFIELD_LINE_ORDER, resolvedLines.midfieldLine, 1, 'midfieldLine')
                      }
                      className="w-7 h-7 rounded-full bg-[#131B24] border border-slate-700 text-amber-400 hover:bg-slate-800 flex items-center justify-center shrink-0"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center justify-center gap-1.5 pt-0.5">
                    {MIDFIELD_LINE_ORDER.map((id) => (
                      <span
                        key={id}
                        className={`w-1.5 h-1.5 rounded-full ${
                          resolvedLines.midfieldLine === id ? 'bg-amber-400' : 'bg-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                {/* Defenders */}
                <div className="space-y-1 border-t border-slate-800/80 pt-2.5">
                  <div className="text-[11px] font-semibold text-rose-400 text-center">Defenders</div>
                  <div className="flex items-center justify-between gap-1.5">
                    <button
                      type="button"
                      aria-label="Previous defender line tactic"
                      onClick={() =>
                        cycleLineTactic(DEFENDER_LINE_ORDER, resolvedLines.defenderLine, -1, 'defenderLine')
                      }
                      className="w-7 h-7 rounded-full bg-[#131B24] border border-slate-700 text-rose-400 hover:bg-slate-800 flex items-center justify-center shrink-0"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <div className="text-xs font-semibold text-white text-center leading-tight">
                      {LINE_TACTIC_LABELS.defenderLine[resolvedLines.defenderLine]}
                    </div>
                    <button
                      type="button"
                      aria-label="Next defender line tactic"
                      onClick={() =>
                        cycleLineTactic(DEFENDER_LINE_ORDER, resolvedLines.defenderLine, 1, 'defenderLine')
                      }
                      className="w-7 h-7 rounded-full bg-[#131B24] border border-slate-700 text-rose-400 hover:bg-slate-800 flex items-center justify-center shrink-0"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="flex items-center justify-center gap-1.5 pt-0.5">
                    {DEFENDER_LINE_ORDER.map((id) => (
                      <span
                        key={id}
                        className={`w-1.5 h-1.5 rounded-full ${
                          resolvedLines.defenderLine === id ? 'bg-rose-400' : 'bg-slate-700'
                        }`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Formation Picker */}
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-300 inline-flex items-center gap-1.5">
              <span>Formation</span>
              <HelpTip
                title="Formation Selection"
                text="4-3-3 and 3-5-2 maximize attacking width; 4-2-3-1 controls midfield; 5-3-2 locks down dangerous opponents away from home."
              />
            </div>
            <div className="grid grid-cols-5 gap-1.5 p-1 rounded-lg bg-[#0B1117] border border-slate-800">
              {FORMATIONS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => handleFormationChange(f)}
                  className={`py-2 text-xs font-mono font-semibold rounded-md transition-colors whitespace-nowrap ${
                    club.tactics.formation === f
                      ? 'bg-emerald-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>
          </div>

          {/* Mentality */}
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-300 inline-flex items-center gap-1.5">
              <span>Match Mentality</span>
              <HelpTip
                title="Match Mentality"
                text="Defensive absorbs pressure and protects leads; Balanced adapts evenly; Attacking and All-Out commit extra players forward to chase goals."
              />
            </div>
            <div className="grid grid-cols-4 gap-1.5 p-1 rounded-lg bg-[#0B1117] border border-slate-800">
              {MENTALITIES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => onUpdateTactics({ ...club.tactics, mentality: m.id })}
                  className={`py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    club.tactics.mentality === m.id
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          </div>

          {/* Passing Style */}
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-300 inline-flex items-center gap-1.5">
              <span>Passing Style</span>
              <HelpTip
                title="Passing Style"
                text="Short passing increases possession control; Direct passing launches rapid counter-attacks behind high defensive lines."
              />
            </div>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-[#0B1117] border border-slate-800">
              {PASSING.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => onUpdateTactics({ ...club.tactics, passing: p.id })}
                  className={`py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    club.tactics.passing === p.id
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Pressing Intensity */}
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-300 inline-flex items-center gap-1.5">
              <span>Pressing Intensity</span>
              <HelpTip
                title="Pressing Intensity"
                text="High Press wins the ball high up the pitch and raises possession, but drains stamina faster. Low Block saves energy and stays compact."
              />
            </div>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-[#0B1117] border border-slate-800">
              {PRESSING.map((pr) => (
                <button
                  key={pr.id}
                  type="button"
                  onClick={() => onUpdateTactics({ ...club.tactics, pressing: pr.id })}
                  className={`py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    club.tactics.pressing === pr.id
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {pr.label}
                </button>
              ))}
            </div>
          </div>

          {/* Tempo */}
          <div className="space-y-2">
            <div className="text-xs font-medium text-slate-300">Match Tempo</div>
            <div className="grid grid-cols-3 gap-1.5 p-1 rounded-lg bg-[#0B1117] border border-slate-800">
              {TEMPOS.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => onUpdateTactics({ ...club.tactics, tempo: t.id })}
                  className={`py-2 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    club.tactics.tempo === t.id
                      ? 'bg-emerald-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Live Coach Synergy Check */}
          {(() => {
            const avgStarterSta = Math.round(
              starters.reduce((s, p) => s + p.stamina, 0) / Math.max(1, starters.length)
            );
            const outOfPosCount = starters.filter((p, idx) => slots[idx] && p.position !== slots[idx].role).length;
            const coachingAlerts: string[] = [];
            if (avgStarterSta < 72 && (club.tactics.pressing === 'high' || club.tactics.tempo === 'fast')) {
              coachingAlerts.push(
                `Avg starter stamina is ${avgStarterSta}%. Switch to Mid/Low Press or rotate fresh Reserves to avoid late-game fatigue penalties.`
              );
            }
            if (club.tactics.mentality === 'defensive' && resolvedLines.defenderLine === 'attacking_fullbacks') {
              coachingAlerts.push(
                'Defensive mentality clashes with Attacking Fullbacks — set Defenders to "Defend Deep" for a tighter counter-attack block.'
              );
            }
            if ((club.tactics.mentality === 'attacking' || club.tactics.mentality === 'all_out') && resolvedLines.midfieldLine === 'protect_defence') {
              coachingAlerts.push(
                'Attacking setup with "Protect Defence" starves your forwards. Push Midfielders forward or set Support Midfield for better link-up.'
              );
            }
            if (outOfPosCount > 0) {
              coachingAlerts.push(
                `${outOfPosCount} starter(s) are out of natural position. Use Auto-Pick or swap in a Reserve for cleaner tactical execution.`
              );
            }
            if (coachingAlerts.length === 0) {
              coachingAlerts.push(
                `Tactical balance looks sharp (Avg XI Stamina ${avgStarterSta}%). Use the Strategy Playbook below to tailor your setup for defensive or attacking matches.`
              );
            }
            return (
              <div className="border-t border-slate-800 pt-3.5 space-y-1.5">
                <div className="text-[11px] font-mono font-bold text-[#38BDF8] flex items-center gap-1.5">
                  <Lightbulb className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                  <span>Live Coach Assessment</span>
                </div>
                {coachingAlerts.map((tip, i) => (
                  <p key={i} className="text-xs text-slate-300 leading-relaxed">
                    • {tip}
                  </p>
                ))}
              </div>
            );
          })()}
        </section>
      </div>

      {/* Match Strategy & Tactical Coaching Playbook */}
      <section className="rounded-xl border border-[#1B2D52] bg-[#0D1629] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1B2D52] pb-3">
          <div>
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Target className="w-4 h-4 text-[#FF2800]" />
              <span>Match Strategy Guide &amp; Tactical Tips</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Learn how to get the maximum output out of your squad in defensive, balanced, attacking, or all-out match scenarios.
            </p>
          </div>
          <div className="flex items-center p-1 rounded-lg bg-[#070D1B] border border-[#1B2D52] overflow-x-auto">
            {MENTALITIES.map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setStrategyTab(m.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  strategyTab === m.id
                    ? 'bg-[#0088FF] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {(() => {
          const PLAYBOOK: Record<
            Mentality,
            {
              headline: string;
              whenToUse: string;
              recommendedPreset: Tactics;
              keyTips: string[];
              staminaNote: string;
              accent: string;
            }
          > = {
            defensive: {
              headline: 'Compact Counter-Attack Block (Giant-Killer Setup)',
              whenToUse:
                'Best when playing AWAY against a higher-OVR rival (+3 to +10 OVR), defending a 1-goal lead after minute 65, or protecting tired starters.',
              recommendedPreset: {
                formation: '5-3-2',
                mentality: 'defensive',
                passing: 'direct',
                pressing: 'low',
                tempo: 'patient',
                forwardLine: 'attack_only',
                midfieldLine: 'protect_defence',
                defenderLine: 'defend_deep',
              },
              keyTips: [
                'Pair Low Block + Direct Passing + Defend Deep to trigger the Underdog Counter Edge against stronger squads.',
                'Keep Forwards on "Attack Only" so your strikers stay high as rapid breakaway outlets once you win the ball.',
                'Saves significant stamina — ideal before tough consecutive league or GOAT League fixtures.',
              ],
              staminaNote: 'Low Stamina Drain · Highest Defensive Solidity',
              accent: 'text-[#38BDF8]',
            },
            balanced: {
              headline: 'Controlled Possession & Adaptive Mid-Block',
              whenToUse:
                'Best default against evenly matched opponents (±3 OVR) when you want clean midfield control without exposing your backline.',
              recommendedPreset: {
                formation: '4-2-3-1',
                mentality: 'balanced',
                passing: 'short',
                pressing: 'mid',
                tempo: 'normal',
                forwardLine: 'support_midfield',
                midfieldLine: 'stay_in_position',
                defenderLine: 'support_midfield',
              },
              keyTips: [
                'Short Passing + Support Midfield maximizes your midfield possession percentage (+6% control edge).',
                'Watch the 1st-half xG and possession live: switch to Attacking if dominating, or Defensive if leading after 70\'.',
                'Use your 5 live substitutions around minute 60 to replace any player below 65% stamina.',
              ],
              staminaNote: 'Moderate Stamina Drain · Stable Both Ends',
              accent: 'text-emerald-400',
            },
            attacking: {
              headline: 'High-Press Front-Foot Domination',
              whenToUse:
                'Best at HOME (especially with a 85%+ packed stadium win boost), against weaker opponents, or when hunting high goal totals in the GOAT League.',
              recommendedPreset: {
                formation: '4-3-3',
                mentality: 'attacking',
                passing: 'short',
                pressing: 'high',
                tempo: 'fast',
                forwardLine: 'attack_only',
                midfieldLine: 'push_forward',
                defenderLine: 'attacking_fullbacks',
              },
              keyTips: [
                'Make sure your starters enter with 80%+ Stamina and high Training Readiness (62%+) to unlock the High Press tactical bonus.',
                'Push Midfielders Forward + Attacking Fullbacks floods the box for more shots on target and higher xG.',
                'Keep quick defensive subs ready on the bench so you can lock down the result once two goals ahead.',
              ],
              staminaNote: 'High Stamina Drain · Elite Goal Creation',
              accent: 'text-amber-300',
            },
            all_out: {
              headline: 'Total Overload (GOAT Goals & Late Comebacks)',
              whenToUse:
                'Best when chasing a goal in the final 25 minutes or maximizing goals in the Monthly GOAT League Top-10 race against vulnerable defenses.',
              recommendedPreset: {
                formation: '3-5-2',
                mentality: 'all_out',
                passing: 'direct',
                pressing: 'high',
                tempo: 'fast',
                forwardLine: 'attack_only',
                midfieldLine: 'push_forward',
                defenderLine: 'attacking_fullbacks',
              },
              keyTips: [
                'Generates maximum attacking rating (+6 ATK) and relentless shot volume, ideal for boosting your GOAT League goal tally.',
                'Leaves space behind your backline (-5.2 DEF) — pair with a strong GK and fresh center-backs.',
                'Avoid running All-Out for a full 90 minutes with low stamina; use Boost Shots or sub in fresh legs at halftime.',
              ],
              staminaNote: 'Very High Stamina Drain · High Risk / High Reward',
              accent: 'text-[#FF5733]',
            },
          };

          const guide = PLAYBOOK[strategyTab];

          return (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
              <div className="lg:col-span-8 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className={`font-display text-lg font-bold ${guide.accent}`}>
                    {guide.headline}
                  </div>
                  <span className="text-[11px] font-mono text-slate-400">
                    {guide.staminaNote}
                  </span>
                </div>
                <p className="text-xs text-slate-300 leading-relaxed">
                  <strong className="text-white">When to use:</strong> {guide.whenToUse}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {guide.keyTips.map((tip, idx) => (
                    <div
                      key={idx}
                      className="rounded-lg border border-[#1B2D52] bg-[#070D1B] p-3 text-xs text-slate-300 leading-relaxed"
                    >
                      <div className="text-[10px] font-mono font-bold text-[#38BDF8] mb-1">
                        TIP #{idx + 1}
                      </div>
                      {tip}
                    </div>
                  ))}
                </div>
              </div>

              <div className="lg:col-span-4 rounded-xl border border-[#1B2D52] bg-[#070D1B] p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white flex items-center gap-1.5">
                    {strategyTab === 'defensive' ? (
                      <Shield className="w-3.5 h-3.5 text-[#38BDF8]" />
                    ) : (
                      <Flame className="w-3.5 h-3.5 text-[#FF2800]" />
                    )}
                    Recommended Preset
                  </span>
                  <span className="font-mono text-[#38BDF8] font-bold">
                    {guide.recommendedPreset.formation}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-1.5 text-[11px] font-mono text-slate-300">
                  <div className="px-2 py-1 rounded bg-[#0D1629] border border-[#1B2D52]">
                    Pass: <strong className="text-white capitalize">{guide.recommendedPreset.passing}</strong>
                  </div>
                  <div className="px-2 py-1 rounded bg-[#0D1629] border border-[#1B2D52]">
                    Press: <strong className="text-white capitalize">{guide.recommendedPreset.pressing}</strong>
                  </div>
                  <div className="px-2 py-1 rounded bg-[#0D1629] border border-[#1B2D52]">
                    Tempo: <strong className="text-white capitalize">{guide.recommendedPreset.tempo}</strong>
                  </div>
                  <div className="px-2 py-1 rounded bg-[#0D1629] border border-[#1B2D52]">
                    Line: <strong className="text-white">{guide.recommendedPreset.mentality.replace('_', ' ')}</strong>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onUpdateTactics(guide.recommendedPreset);
                  }}
                  className="w-full py-2 px-3 rounded-lg bg-gradient-to-r from-[#0088FF] to-[#FF2800] hover:brightness-110 text-white text-xs font-bold transition-all"
                >
                  Apply {strategyTab.replace('_', ' ').toUpperCase()} Tactics
                </button>
              </div>
            </div>
          );
        })()}
      </section>

      {/* Full Squad Planner Table */}
      <section className="rounded-xl border border-slate-800 bg-[#131B24] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-white">
              Squad Planner & Dynamic Growth ({club.squad.length} Players)
            </h3>
            <p className="text-xs text-slate-400">
              Players earn XP from match minutes, form, and training drills — leveling up automatically at 100 XP.
            </p>
          </div>

          <div className="flex items-center p-1 rounded-lg bg-[#0B1117] border border-slate-800">
            {(['ALL', 'GK', 'DEF', 'MID', 'FWD'] as const).map((pos) => (
              <button
                key={pos}
                type="button"
                onClick={() => setPosFilter(pos)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
                  posFilter === pos
                    ? 'bg-slate-800 text-white'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {pos}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#0B1117]/70 text-xs text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-3 px-4 text-left font-medium">Role</th>
                <th className="py-3 px-3 text-left font-medium">Player</th>
                <th className="py-3 px-2 text-center font-medium">Foot</th>
                <th className="py-3 px-3 text-right font-medium">Age</th>
                <th className="py-3 px-3 text-right font-medium">OVR / POT</th>
                <th className="py-3 px-3 text-left font-medium">Growth XP</th>
                <th className="py-3 px-3 text-right font-medium">Stamina</th>
                <th className="py-3 px-3 text-right font-medium">G / A</th>
                <th className="py-3 px-3 text-right font-medium">Value</th>
                <th className="py-3 px-4 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {filteredSquad.map((p) => {
                const inXI = club.startingIds.includes(p.id);
                const onBench = club.benchIds.includes(p.id);
                const isSelected = selectedId === p.id;
                const isRetiringAge = p.age >= RETIRE_AGE;
                const canSell = club.squad.length > 14 && p.age <= MAX_SELLABLE_AGE;
                const canRetireEarly = club.squad.length > 14 && isRetiringAge;
                const profile = getPlayerScoutProfile(p);
                const shirtNum = getPlayerShirtNumber(p, playerIndexMap.get(p.id) ?? 0);
                const dotColor = getStaminaDotColor(p.stamina);

                return (
                  <tr
                    key={p.id}
                    className={`transition-colors ${
                      isSelected ? 'bg-emerald-500/15' : 'hover:bg-slate-800/30'
                    }`}
                  >
                    <td className="py-3 px-4 font-mono text-xs whitespace-nowrap">
                      <span className="text-slate-200 font-bold mr-1.5 tabular-nums">#{shirtNum}</span>
                      <span className="text-emerald-400 font-semibold">{p.position}</span>
                      <span className="text-slate-500 ml-2">
                        {inXI ? 'XI' : onBench ? 'SUB' : 'RES'}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-white flex items-center gap-1.5 flex-wrap">
                        <span>{p.name}</span>
                        {(p.matchBoost ?? 0) > 0 && (
                          <span className="text-xs font-mono text-emerald-400">
                            +{p.matchBoost} OVR
                          </span>
                        )}
                        {p.isWonderkid && <SpecialPlayerTag label="PRODIGY" />}
                        {isRetiringAge && (
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/15 border border-amber-400/45 text-amber-300">
                            RETIRING AT SEASON END
                          </span>
                        )}
                      </div>
                      <div className="text-xs text-slate-400">
                        {p.nationality} · Form {p.form.toFixed(1)} · PAC {profile.skills.pace} · SHO {profile.skills.shooting} · PAS {profile.skills.passing}
                      </div>
                    </td>
                    <td className="py-3 px-2 text-center font-mono text-xs text-slate-300">
                      {profile.preferredFoot}
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums">
                      <span className={isRetiringAge ? 'text-amber-300 font-bold' : 'text-slate-300'}>
                        {p.age}
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      <span className="font-semibold text-white">{p.rating}</span>
                      <span className="text-slate-500"> / </span>
                      <span className="text-emerald-400">{p.potential}</span>
                    </td>
                    <td className="py-3 px-3">
                      <div className="flex items-center gap-2 min-w-[96px]">
                        <div className="flex-1 h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-400"
                            style={{ width: `${Math.min(100, p.xp)}%` }}
                          />
                        </div>
                        <span className="text-xs font-mono text-slate-400 tabular-nums w-8 text-right">
                          {p.xp}%
                        </span>
                      </div>
                    </td>
                    <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          className="w-2 h-2 rounded-full inline-block"
                          style={{ backgroundColor: dotColor }}
                        />
                        <span className={p.stamina < 65 ? 'text-amber-400' : 'text-slate-200'}>
                          {p.stamina}%
                        </span>
                      </span>
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-300 tabular-nums">
                      {p.goals} / {p.assists}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-slate-200 tabular-nums">
                      {isRetiringAge ? (
                        <span className="text-xs text-amber-300/80">Not for Sale</span>
                      ) : (
                        formatMoney(p.value)
                      )}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onOpenBoostShots(p.id)}
                          title="Apply Boost Shot to player"
                          className="px-2 py-1.5 text-xs font-medium rounded-md border border-emerald-500/35 bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 transition-colors inline-flex items-center gap-1"
                        >
                          <Zap className="w-3 h-3" />
                          Boost
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectPlayer(p.id)}
                          className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors inline-flex items-center gap-1 ${
                            isSelected
                              ? 'border-emerald-400 bg-emerald-500 text-slate-950'
                              : 'border-slate-700 text-slate-300 hover:bg-slate-800'
                          }`}
                        >
                          <ArrowLeftRight className="w-3 h-3" />
                          {isSelected ? 'Cancel' : 'Swap'}
                        </button>

                        {canRetireEarly &&
                          (confirmRetireId === p.id ? (
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                onClick={() => {
                                  onRetirePlayerEarly(p.id);
                                  setConfirmRetireId(null);
                                }}
                                className="px-2.5 py-1.5 text-xs font-semibold rounded-md bg-amber-500 text-slate-950 hover:bg-amber-400 transition-colors"
                              >
                                Confirm Retire
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmRetireId(null)}
                                className="px-2 py-1.5 text-xs rounded-md border border-slate-700 text-slate-300 hover:bg-slate-800"
                              >
                                Keep
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmSellId(null);
                                setConfirmRetireId(p.id);
                              }}
                              title="Retire this 32-year-old player mid-season for a Farewell Bonus & Early Retirement achievement"
                              className="px-2.5 py-1.5 text-xs font-semibold rounded-md border border-amber-400/50 bg-amber-500/15 text-amber-200 hover:bg-amber-500 hover:text-slate-950 transition-colors"
                            >
                              Retire Early
                            </button>
                          ))}

                        {canSell &&
                          (confirmSellId === p.id ? (
                            <button
                              type="button"
                              onClick={() => {
                                onSellPlayer(p.id);
                                setConfirmSellId(null);
                              }}
                              className="px-2.5 py-1.5 text-xs font-semibold rounded-md bg-rose-500 text-white hover:bg-rose-400 transition-colors"
                            >
                              Confirm {formatMoney(Math.round(p.value * 0.85))}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmRetireId(null);
                                setConfirmSellId(p.id);
                              }}
                              title="Sell player for 85% market value"
                              className="p-1.5 rounded-md text-slate-400 hover:text-rose-400 hover:bg-slate-800 transition-colors"
                            >
                              <UserMinus className="w-3.5 h-3.5" />
                            </button>
                          ))}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
