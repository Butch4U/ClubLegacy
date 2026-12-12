import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Crosshair,
  Eye,
  Loader2,
  Lock,
  PlaySquare,
  ShieldAlert,
  Sparkles,
  Target,
  TrendingUp,
  Zap,
} from 'lucide-react';
import {
  STORE_SCOUT_PACKS,
  getScoutAdvantageForMatch,
} from '../data/liveOpsCatalog';
import {
  LINE_TACTIC_LABELS,
  getClubLineRatings,
  getOpponentTacticalDossier,
  getPlayerScoutProfile,
  getResolvedLineTactics,
} from '../data/scoutAnalysis';
import { getClubReadiness } from '../data/trainingCatalog';
import { sortLeagueTable } from '../data/clubGenerator';
import { PlayProductSku } from '../services/playBilling';
import { CareerState, Club, Fixture, Player, Tactics } from '../types/game';
import { ClubCrest } from './ClubCrest';
import { HelpTip } from './HelpTip';

interface OpponentScoutViewProps {
  career: CareerState;
  userClub: Club;
  nextLeagueFixture: Fixture | null;
  onRequestDeepScoutVideo: (clubId: string, clubName: string) => void;
  onApplyCounterTactics: (tactics: Tactics, opponentName: string) => void;
  onBuyScoutPack?: (sku: PlayProductSku) => Promise<void> | void;
}

const POSITION_ORDER: Record<Player['position'], number> = {
  GK: 0,
  DEF: 1,
  MID: 2,
  FWD: 3,
};

function formatTacticWord(val: string): string {
  return val
    .split('_')
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

export const OpponentScoutView: React.FC<OpponentScoutViewProps> = ({
  career,
  userClub,
  nextLeagueFixture,
  onRequestDeepScoutVideo,
  onApplyCounterTactics,
  onBuyScoutPack,
}) => {
  const rivals = useMemo(
    () => career.clubs.filter((c) => c.id !== userClub.id),
    [career.clubs, userClub.id]
  );

  const nextOpponentId = useMemo(() => {
    if (!nextLeagueFixture) return rivals[0]?.id ?? '';
    return nextLeagueFixture.homeClubId === userClub.id
      ? nextLeagueFixture.awayClubId
      : nextLeagueFixture.homeClubId;
  }, [nextLeagueFixture, userClub.id, rivals]);

  const [selectedClubId, setSelectedClubId] = useState<string>(nextOpponentId || rivals[0]?.id || '');
  const [confirmScoutSku, setConfirmScoutSku] = useState<PlayProductSku | null>(null);
  const [buyingScoutSku, setBuyingScoutSku] = useState<PlayProductSku | null>(null);

  const opponent = useMemo(
    () => rivals.find((c) => c.id === selectedClubId) ?? rivals.find((c) => c.id === nextOpponentId) ?? rivals[0],
    [rivals, selectedClubId, nextOpponentId]
  );

  const sortedTable = useMemo(() => sortLeagueTable(career.clubs), [career.clubs]);

  if (!opponent) {
    return (
      <div className="rounded-xl border border-slate-800 bg-[#131B24] p-6 text-sm text-slate-400">
        No rival clubs available to scout.
      </div>
    );
  }

  const isNextOpponent = opponent.id === nextOpponentId;
  const scoutEdge = getScoutAdvantageForMatch(career, opponent.id);
  const isDeepUnlocked = scoutEdge.isDeepUnlocked;
  const confirmPack = confirmScoutSku
    ? STORE_SCOUT_PACKS.find((p) => p.id === confirmScoutSku) ?? null
    : null;

  const userRatings = getClubLineRatings(userClub);
  const oppRatings = getClubLineRatings(opponent);
  const userReadiness = getClubReadiness(userClub);
  const oppReadiness = getClubReadiness(opponent);

  const userPos = sortedTable.findIndex((c) => c.id === userClub.id) + 1;
  const oppPos = sortedTable.findIndex((c) => c.id === opponent.id) + 1;

  const oppLines = getResolvedLineTactics(opponent.tactics);
  const dossier = getOpponentTacticalDossier(opponent);

  const oppStarters = opponent.startingIds
    .map((id) => opponent.squad.find((p) => p.id === id))
    .filter((p): p is Player => Boolean(p))
    .sort((a, b) => POSITION_ORDER[a.position] - POSITION_ORDER[b.position] || b.rating - a.rating);

  const comparisonRows = [
    { label: 'Overall XI', user: userRatings.overall, opp: oppRatings.overall },
    { label: 'Attack', user: userRatings.attack, opp: oppRatings.attack },
    { label: 'Midfield', user: userRatings.midfield, opp: oppRatings.midfield },
    { label: 'Defense', user: userRatings.defense, opp: oppRatings.defense },
    { label: 'Goalkeeper', user: userRatings.goalkeeper, opp: oppRatings.goalkeeper },
    { label: 'Average Pace', user: userRatings.paceAvg, opp: oppRatings.paceAvg },
    { label: 'Average Physical', user: userRatings.physicalAvg, opp: oppRatings.physicalAvg },
    { label: 'Team Readiness', user: userReadiness, opp: oppReadiness, suffix: '%' },
  ];

  const isCounterAlreadyApplied =
    userClub.tactics.formation === dossier.recommendedCounterTactics.formation &&
    userClub.tactics.mentality === dossier.recommendedCounterTactics.mentality &&
    userClub.tactics.passing === dossier.recommendedCounterTactics.passing &&
    userClub.tactics.pressing === dossier.recommendedCounterTactics.pressing &&
    userClub.tactics.tempo === dossier.recommendedCounterTactics.tempo &&
    userClub.tactics.forwardLine === dossier.recommendedCounterTactics.forwardLine &&
    userClub.tactics.midfieldLine === dossier.recommendedCounterTactics.midfieldLine &&
    userClub.tactics.defenderLine === dossier.recommendedCounterTactics.defenderLine;

  return (
    <div className="space-y-6">
      {/* Header & Rival Club Switcher */}
      <section className="rounded-xl border border-[#1B2D52] bg-[#0D1629] p-5 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2 text-xs font-mono">
              <span className="text-[#38BDF8]">
                Opposition Intelligence · Season {career.season} · Matchday {career.currentRound}
              </span>
              <span
                className={`px-2 py-0.5 rounded font-bold ${
                  scoutEdge.bonusPct > 0
                    ? 'bg-[#0088FF]/20 border border-[#0088FF]/50 text-[#38BDF8]'
                    : 'bg-[#060B16] border border-[#1B2D52] text-slate-400'
                }`}
              >
                Matchday Edge: {scoutEdge.bonusPct > 0 ? `+${scoutEdge.bonusPct.toFixed(1)}%` : '0% (Unscouted)'}
                {career.scoutPassMatchesLeft && career.scoutPassMatchesLeft > 0
                  ? ` · ${career.scoutPassMatchesLeft} matches left`
                  : ''}
              </span>
            </div>
            <h2 className="font-display text-3xl font-bold text-white mt-0.5 flex items-center gap-2">
              <span>Opponent Scout &amp; Tactical Advantage</span>
              <HelpTip
                title="Pre-Match Scouting"
                text="Scouting your next opponent reveals their formation, playing style, and weak lines — and grants a real matchday tactical boost (+3.0% via free video report, or up to +7.0% with Pro Scout Passes). Combine this with the Coach Settings Advisor to counter stronger teams."
              />
            </h2>
            <p className="text-xs text-slate-400 mt-1">
              Scouting your opponent grants a real tactical matchday edge (+3.0% via Free Video, or up to +7.0% with Pro Scout Intelligence Passes).
            </p>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2.5 shrink-0">
            <label htmlFor="opponent-select" className="text-xs text-slate-400 whitespace-nowrap">
              Target Club
            </label>
            <select
              id="opponent-select"
              value={opponent.id}
              onChange={(e) => setSelectedClubId(e.target.value)}
              className="h-10 px-3.5 rounded-lg bg-[#060B16] border border-[#1B2D52] text-sm text-white focus:outline-none focus:border-[#0088FF] min-w-[220px]"
            >
              {rivals.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name} {r.id === nextOpponentId ? '(Next Match)' : ''}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Scout Depth Tiers: Free Video (+3.0%) + €4.99 / €9.99 / €14.99 Pro Passes */}
        {onBuyScoutPack && (
          <div className="pt-3 border-t border-[#1B2D52] space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              {/* Free Video Tier */}
              <div className="rounded-xl border border-[#1B2D52] bg-[#060B16] p-3 flex flex-col justify-between gap-2.5">
                <div className="space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-[#0088FF]/20 text-[#38BDF8]">
                      FREE VIDEO
                    </span>
                    <span className="font-mono text-xs font-bold text-emerald-400">+3.0% Edge</span>
                  </div>
                  <div className="text-xs font-bold text-white">Single-Match Video Scout</div>
                  <p className="text-[11px] text-slate-400 leading-snug">
                    Watch 1 short sponsor video to unlock full dossier vs {opponent.shortName}.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isDeepUnlocked}
                  onClick={() => onRequestDeepScoutVideo(opponent.id, opponent.name)}
                  className="w-full py-2 rounded-lg bg-[#0088FF] hover:bg-[#1A9BFF] disabled:bg-emerald-500/15 disabled:text-emerald-300 text-white text-[11px] font-bold flex items-center justify-center gap-1.5 transition-colors"
                >
                  <PlaySquare className="w-3.5 h-3.5" />
                  <span>{isDeepUnlocked ? 'Unlocked ✓' : 'Watch Video (Free)'}</span>
                </button>
              </div>

              {/* 3 Paid Scout Depth Passes (€4.99 / €9.99 / €14.99) */}
              {STORE_SCOUT_PACKS.map((pack) => {
                const isActiveTier =
                  career.scoutPassTier === pack.scoutTierGranted &&
                  (career.scoutPassMatchesLeft ?? 0) > 0;
                const isBest = pack.id === 'scout_pass_1499';
                return (
                  <div
                    key={pack.id}
                    className={`rounded-xl border p-3 flex flex-col justify-between gap-2.5 ${
                      isActiveTier
                        ? 'border-emerald-400 bg-emerald-500/10'
                        : isBest
                        ? 'border-[#FF2800]/70 bg-gradient-to-br from-[#1C0D16] to-[#081224]'
                        : 'border-[#1B2D52] bg-[#060B16]'
                    }`}
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                            isBest
                              ? 'bg-[#FF2800] text-white'
                              : 'bg-[#0088FF]/20 text-[#38BDF8]'
                          }`}
                        >
                          {pack.badge}
                        </span>
                        <span className="font-mono text-xs font-extrabold text-[#FF5733]">
                          +{(pack.scoutEdgePct ?? 4).toFixed(1)}% Edge
                        </span>
                      </div>
                      <div className="text-xs font-bold text-white">{pack.title}</div>
                      <p className="text-[11px] text-slate-400 leading-snug">
                        {pack.scoutMatchesGranted} matches deep intel + {pack.boostShots} Boosts.
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={buyingScoutSku !== null}
                      onClick={() => setConfirmScoutSku(pack.id)}
                      className={`w-full py-2 rounded-lg text-[11px] font-bold text-white flex items-center justify-center gap-1.5 transition-all disabled:opacity-50 ${
                        isBest
                          ? 'bg-gradient-to-r from-[#FF2800] to-[#FF5733] hover:brightness-110'
                          : 'bg-gradient-to-r from-[#0088FF] to-[#38BDF8] hover:brightness-110'
                      }`}
                    >
                      {buyingScoutSku === pack.id ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Zap className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isActiveTier ? `Extend · ${pack.priceEur}` : `Unlock · ${pack.priceEur}`}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>

            {confirmPack && (
              <div className="rounded-xl border-2 border-[#FF2800]/70 bg-[#121C35] p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-0.5 text-xs">
                  <div className="font-bold text-white">
                    Confirm {confirmPack.title} ({confirmPack.priceEur})
                  </div>
                  <div className="text-slate-300">
                    Activates +{confirmPack.scoutEdgePct?.toFixed(1)}% tactical scout advantage for{' '}
                    {confirmPack.scoutMatchesGranted} matches + {confirmPack.boostShots} Boost Shots.
                  </div>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={buyingScoutSku !== null}
                    onClick={() => setConfirmScoutSku(null)}
                    className="px-3 py-1.5 rounded-lg border border-[#1B2D52] text-xs font-semibold text-slate-300 hover:bg-[#1B2D52]"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={buyingScoutSku !== null}
                    onClick={async () => {
                      const sku = confirmPack.id;
                      setBuyingScoutSku(sku);
                      try {
                        await onBuyScoutPack(sku);
                      } finally {
                        setBuyingScoutSku(null);
                        setConfirmScoutSku(null);
                      }
                    }}
                    className="px-3.5 py-1.5 rounded-lg bg-[#FF2800] hover:bg-[#FF3D1A] text-white text-xs font-bold flex items-center gap-1.5"
                  >
                    {buyingScoutSku === confirmPack.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    <span>Confirm Purchase</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Head-to-Head Comparison + Opponent Tactics */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Club Head-to-Head Comparison (7 cols) */}
        <section className="xl:col-span-7 rounded-xl border border-slate-800 bg-[#131B24] p-5 space-y-5">
          {/* VS Banner */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-800 pb-4">
            <div className="flex items-center gap-3 min-w-0">
              <ClubCrest crest={userClub.crest} size={48} />
              <div className="min-w-0">
                <div className="font-display text-2xl font-bold text-white leading-none truncate">
                  {userClub.name}
                </div>
                <div className="text-xs font-mono text-emerald-400 mt-1 tabular-nums">
                  #{userPos} · {userClub.points} pts · Form {userClub.recentForm.slice(-5).join(' ') || '—'}
                </div>
              </div>
            </div>

            <div className="text-xs font-mono text-slate-500 uppercase tracking-wider shrink-0">
              {isNextOpponent ? `Next Matchday (R${career.currentRound})` : 'Head-to-Head'}
            </div>

            <div className="flex items-center gap-3 sm:flex-row-reverse sm:text-right min-w-0">
              <ClubCrest crest={opponent.crest} size={48} />
              <div className="min-w-0">
                <div className="font-display text-2xl font-bold text-white leading-none truncate">
                  {opponent.name}
                </div>
                <div className="text-xs font-mono text-amber-400 mt-1 tabular-nums">
                  #{oppPos} · {opponent.points} pts · Form {opponent.recentForm.slice(-5).join(' ') || '—'}
                </div>
              </div>
            </div>
          </div>

          {/* Comparative Line Bars */}
          <div className="space-y-3.5">
            {comparisonRows.map((row) => {
              const delta = row.user - row.opp;
              const userPct = Math.min(100, Math.max(12, row.user));
              const oppPct = Math.min(100, Math.max(12, row.opp));
              const suffix = row.suffix ?? '';

              return (
                <div key={row.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-mono font-semibold text-emerald-300 tabular-nums w-14">
                      {row.user}
                      {suffix}
                    </span>
                    <div className="flex items-center gap-2 text-slate-300 font-medium">
                      <span>{row.label}</span>
                      <span
                        className={`font-mono text-[11px] tabular-nums ${
                          delta > 0
                            ? 'text-emerald-400'
                            : delta < 0
                            ? 'text-rose-400'
                            : 'text-slate-500'
                        }`}
                      >
                        {delta > 0 ? `+${delta}` : delta < 0 ? `${delta}` : 'Even'}
                      </span>
                    </div>
                    <span className="font-mono font-semibold text-amber-300 tabular-nums w-14 text-right">
                      {row.opp}
                      {suffix}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-1.5">
                    <div className="h-2 bg-[#0B1117] rounded-l-full overflow-hidden flex justify-end border border-slate-800/80">
                      <div
                        className="h-full bg-emerald-500 transition-all duration-300"
                        style={{ width: `${userPct}%` }}
                      />
                    </div>
                    <div className="h-2 bg-[#0B1117] rounded-r-full overflow-hidden border border-slate-800/80">
                      <div
                        className="h-full bg-amber-500 transition-all duration-300"
                        style={{ width: `${oppPct}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Opponent Preferred Tactics Card (5 cols) */}
        <section className="xl:col-span-5 rounded-xl border border-slate-800 bg-[#131B24] p-5 space-y-5">
          <div className="border-b border-slate-800 pb-3.5 flex items-center justify-between gap-2">
            <div>
              <h3 className="font-display text-2xl font-bold text-white">Preferred Tactics</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Standard match setup used by {opponent.name}
              </p>
            </div>
            <div className="text-right font-mono">
              <div className="text-xl font-bold text-amber-400 leading-none">
                {opponent.tactics.formation}
              </div>
              <div className="text-[11px] text-slate-400 mt-1">Formation</div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="p-3 rounded-lg bg-[#0B1117] border border-slate-800">
              <div className="text-[11px] text-slate-400">Mentality</div>
              <div className="font-semibold text-white mt-0.5">
                {formatTacticWord(opponent.tactics.mentality)}
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#0B1117] border border-slate-800">
              <div className="text-[11px] text-slate-400">Passing Style</div>
              <div className="font-semibold text-white mt-0.5">
                {formatTacticWord(opponent.tactics.passing)} Passing
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#0B1117] border border-slate-800">
              <div className="text-[11px] text-slate-400">Pressing</div>
              <div className="font-semibold text-white mt-0.5">
                {formatTacticWord(opponent.tactics.pressing)} Press
              </div>
            </div>
            <div className="p-3 rounded-lg bg-[#0B1117] border border-slate-800">
              <div className="text-[11px] text-slate-400">Tempo</div>
              <div className="font-semibold text-white mt-0.5">
                {formatTacticWord(opponent.tactics.tempo)} Tempo
              </div>
            </div>
          </div>

          {/* Line Instructions Breakdown */}
          <div className="space-y-2.5 border-t border-slate-800 pt-4">
            <div className="text-xs font-semibold text-slate-200">Observed Line Tactics</div>
            <div className="divide-y divide-slate-800/70 rounded-lg border border-slate-800 bg-[#0B1117] text-xs">
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="text-sky-400 font-medium">Forwards</span>
                <span className="text-slate-100 font-semibold">
                  {LINE_TACTIC_LABELS.forwardLine[oppLines.forwardLine]}
                </span>
              </div>
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="text-amber-400 font-medium">Midfielders</span>
                <span className="text-slate-100 font-semibold">
                  {LINE_TACTIC_LABELS.midfieldLine[oppLines.midfieldLine]}
                </span>
              </div>
              <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                <span className="text-rose-400 font-medium">Defenders</span>
                <span className="text-slate-100 font-semibold">
                  {LINE_TACTIC_LABELS.defenderLine[oppLines.defenderLine]}
                </span>
              </div>
            </div>
          </div>

          <div className="text-xs text-slate-400 leading-relaxed">
            Home ground: <span className="text-slate-200 font-medium">{opponent.stadiumName}</span> · Squad Depth{' '}
            <span className="font-mono text-slate-200 tabular-nums">{opponent.squad.length}</span> players
          </div>
        </section>
      </div>

      {/* Video-Unlocked Deep Scouting Dossier */}
      <section className="rounded-xl border border-slate-800 bg-[#131B24] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            {isDeepUnlocked ? (
              <Eye className="w-5 h-5 text-emerald-400 shrink-0" />
            ) : (
              <Lock className="w-5 h-5 text-amber-400 shrink-0" />
            )}
            <div>
              <h3 className="font-display text-2xl font-bold text-white leading-tight">
                Deep Opposition Dossier & Weaknesses
              </h3>
              <p className="text-xs text-slate-400">
                {isDeepUnlocked
                  ? `Full tactical breakdown unlocked for ${opponent.name} (Matchday ${career.currentRound}).`
                  : `Unlock weak-foot bias, inside vs. outside box shooting splits, deadliest attacking patterns, and player exploits.`}
              </p>
            </div>
          </div>

          {!isDeepUnlocked && (
            <button
              type="button"
              onClick={() => onRequestDeepScoutVideo(opponent.id, opponent.name)}
              className="px-4 py-2.5 rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400 text-xs font-semibold transition-colors flex items-center gap-2 shrink-0 whitespace-nowrap"
            >
              <PlaySquare className="w-4 h-4" />
              Watch Ad for Deep Analysis
            </button>
          )}
        </div>

        {!isDeepUnlocked ? (
          <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-[#0B1117] border border-slate-800 space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Most Dangerous Situations</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Identify whether {opponent.name} punish teams on fast counters, high-press turnovers, cutbacks, or aerial set-pieces.
              </p>
            </div>

            <div className="p-4 rounded-lg bg-[#0B1117] border border-slate-800 space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Target className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Inside vs. Outside Box Scoring</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                See exact percentages of goals scored inside the 18-yard box versus long-range strikes, plus their dominant attack channel.
              </p>
            </div>

            <div className="p-4 rounded-lg bg-[#0B1117] border border-slate-800 space-y-1.5">
              <div className="flex items-center gap-2 text-sm font-semibold text-white">
                <Crosshair className="w-4 h-4 text-amber-400 shrink-0" />
                <span>Individual Player Weaknesses</span>
              </div>
              <p className="text-xs text-slate-400 leading-relaxed">
                Expose slow defenders, strictly right- or left-footed attackers, poor passers under press, and get 1-click counter-tactics.
              </p>
            </div>
          </div>
        ) : (
          <div className="p-5 space-y-6">
            {/* Row 1: Dangerous Situations + Scoring Zones / Attack Channels */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Most Dangerous Situations (7 cols) */}
              <div className="lg:col-span-7 space-y-3">
                <div className="text-xs font-semibold text-slate-200 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-400" />
                  <span>Where {opponent.name} Are Most Dangerous</span>
                </div>
                <div className="space-y-2.5">
                  {dossier.dangerousSituations.map((sit) => (
                    <div
                      key={sit.title}
                      className="p-4 rounded-lg bg-[#0B1117] border border-slate-800 space-y-2"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <div className="text-sm font-semibold text-white">{sit.title}</div>
                        <div className="font-mono text-xs font-semibold text-amber-400 tabular-nums shrink-0">
                          {sit.sharePct}% Threat Share
                        </div>
                      </div>
                      <p className="text-xs text-slate-300 leading-relaxed">{sit.detail}</p>
                      <div className="text-xs text-emerald-400 pt-1 border-t border-slate-800/80">
                        Counter: <span className="text-slate-200">{sit.counter}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Scoring Zones & Attack Channels (5 cols) */}
              <div className="lg:col-span-5 space-y-4">
                <div className="p-4 rounded-lg bg-[#0B1117] border border-slate-800 space-y-3.5">
                  <div className="text-xs font-semibold text-slate-200">
                    Goal Scoring Zones (Inside vs. Outside Box)
                  </div>

                  {/* Stacked Zone Bar */}
                  <div className="h-3 w-full rounded-full overflow-hidden flex bg-slate-900">
                    <div
                      className="bg-emerald-500 h-full"
                      style={{ width: `${dossier.scoringZones.insideBoxPct}%` }}
                      title={`Inside Box: ${dossier.scoringZones.insideBoxPct}%`}
                    />
                    <div
                      className="bg-amber-400 h-full"
                      style={{ width: `${dossier.scoringZones.outsideBoxPct}%` }}
                      title={`Outside Box: ${dossier.scoringZones.outsideBoxPct}%`}
                    />
                    <div
                      className="bg-sky-400 h-full"
                      style={{ width: `${dossier.scoringZones.setPiecePct}%` }}
                      title={`Set-Pieces: ${dossier.scoringZones.setPiecePct}%`}
                    />
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div>
                      <div className="text-slate-400">Inside Box</div>
                      <div className="font-mono text-base font-bold text-emerald-400 tabular-nums">
                        {dossier.scoringZones.insideBoxPct}%
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Outside Box</div>
                      <div className="font-mono text-base font-bold text-amber-400 tabular-nums">
                        {dossier.scoringZones.outsideBoxPct}%
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400">Set-Pieces</div>
                      <div className="font-mono text-base font-bold text-sky-400 tabular-nums">
                        {dossier.scoringZones.setPiecePct}%
                      </div>
                    </div>
                  </div>
                </div>

                {/* Attack Channels */}
                <div className="p-4 rounded-lg bg-[#0B1117] border border-slate-800 space-y-3">
                  <div className="text-xs font-semibold text-slate-200">
                    Preferred Attacking Channels
                  </div>
                  <div className="space-y-2.5 text-xs">
                    {[
                      { label: 'Left Flank', pct: dossier.attackChannels.leftPct },
                      { label: 'Central Corridor', pct: dossier.attackChannels.centerPct },
                      { label: 'Right Flank', pct: dossier.attackChannels.rightPct },
                    ].map((ch) => (
                      <div key={ch.label} className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-slate-300">{ch.label}</span>
                          <span className="font-mono font-semibold text-white tabular-nums">
                            {ch.pct}%
                          </span>
                        </div>
                        <div className="h-1.5 bg-slate-800 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-emerald-400"
                            style={{ width: `${ch.pct}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Row 2: Top Exploitable Targets & Recommended Counter-Tactics */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 border-t border-slate-800 pt-5">
              {/* Vulnerable Targets (6 cols) */}
              <div className="lg:col-span-6 space-y-3">
                <div className="text-xs font-semibold text-slate-200 flex items-center gap-2">
                  <Crosshair className="w-4 h-4 text-rose-400" />
                  <span>Priority Weak Links to Target</span>
                </div>
                <div className="space-y-2.5">
                  {dossier.vulnerableTargets.map(({ player, profile, reason }) => (
                    <div
                      key={player.id}
                      className="p-3.5 rounded-lg bg-[#0B1117] border border-slate-800 space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="font-semibold text-white">
                          <span className="font-mono text-amber-400 mr-2">{player.position}</span>
                          {player.name}
                        </div>
                        <div className="font-mono text-slate-400 tabular-nums">
                          OVR {player.rating} · PAC {profile.skills.pace} · Foot {profile.preferredFoot} ({profile.weakFootRating}★ WF)
                        </div>
                      </div>
                      <p className="text-xs text-rose-300 leading-relaxed">{reason}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Recommended Counter-Tactics (6 cols) */}
              <div className="lg:col-span-6 rounded-lg bg-[#0B1117] border border-emerald-500/35 p-4 flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-sm font-semibold text-white flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-emerald-400" />
                      <span>Recommended Counter-Tactics</span>
                    </div>
                    <span className="font-mono text-sm font-bold text-emerald-400">
                      {dossier.recommendedCounterTactics.formation}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                    <div className="p-2 rounded bg-[#131B24] border border-slate-800">
                      <div className="text-[10px] text-slate-400">Mentality</div>
                      <div className="font-medium text-white">
                        {formatTacticWord(dossier.recommendedCounterTactics.mentality)}
                      </div>
                    </div>
                    <div className="p-2 rounded bg-[#131B24] border border-slate-800">
                      <div className="text-[10px] text-slate-400">Passing</div>
                      <div className="font-medium text-white">
                        {formatTacticWord(dossier.recommendedCounterTactics.passing)}
                      </div>
                    </div>
                    <div className="p-2 rounded bg-[#131B24] border border-slate-800">
                      <div className="text-[10px] text-slate-400">Pressing</div>
                      <div className="font-medium text-white">
                        {formatTacticWord(dossier.recommendedCounterTactics.pressing)}
                      </div>
                    </div>
                    <div className="p-2 rounded bg-[#131B24] border border-slate-800">
                      <div className="text-[10px] text-slate-400">Forwards</div>
                      <div className="font-medium text-sky-300">
                        {LINE_TACTIC_LABELS.forwardLine[dossier.recommendedCounterTactics.forwardLine ?? 'support_midfield']}
                      </div>
                    </div>
                    <div className="p-2 rounded bg-[#131B24] border border-slate-800">
                      <div className="text-[10px] text-slate-400">Midfielders</div>
                      <div className="font-medium text-amber-300">
                        {LINE_TACTIC_LABELS.midfieldLine[dossier.recommendedCounterTactics.midfieldLine ?? 'stay_in_position']}
                      </div>
                    </div>
                    <div className="p-2 rounded bg-[#131B24] border border-slate-800">
                      <div className="text-[10px] text-slate-400">Defenders</div>
                      <div className="font-medium text-rose-300">
                        {LINE_TACTIC_LABELS.defenderLine[dossier.recommendedCounterTactics.defenderLine ?? 'defend_deep']}
                      </div>
                    </div>
                  </div>

                  <ul className="space-y-1.5 text-xs text-slate-300 pt-1">
                    {dossier.counterSummary.map((line, i) => (
                      <li key={i} className="flex items-start gap-2">
                        <TrendingUp className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                        <span>{line}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isCounterAlreadyApplied}
                  onClick={() =>
                    onApplyCounterTactics(dossier.recommendedCounterTactics, opponent.name)
                  }
                  className="w-full py-2.5 px-4 rounded-lg bg-emerald-500 text-slate-950 hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-emerald-400 text-xs font-semibold transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  {isCounterAlreadyApplied
                    ? 'Counter-Tactics Currently Active'
                    : `Apply Counter-Tactics vs ${opponent.shortName}`}
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {/* Opponent Starting XI & Full Skill Breakdown Table */}
      <section className="rounded-xl border border-slate-800 bg-[#131B24] overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-white">
              {opponent.name} Starting XI · Skills & Weaknesses
            </h3>
            <p className="text-xs text-slate-400">
              {isDeepUnlocked
                ? 'Showing full technical skills, preferred foot, scoring tendency, and exploitable weaknesses for every starter.'
                : 'Showing base player ratings and skills. Unlock Deep Analysis above to expose individual weaknesses and shooting tendencies.'}
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            XI Avg {oppRatings.overall} OVR · {opponent.tactics.formation}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#0B1117]/70 text-xs text-slate-400 border-b border-slate-800">
              <tr>
                <th className="py-3 px-4 text-left font-medium">Pos</th>
                <th className="py-3 px-3 text-left font-medium">Player</th>
                <th className="py-3 px-2 text-center font-medium">Foot</th>
                <th className="py-3 px-2 text-right font-medium">OVR</th>
                <th className="py-3 px-2 text-right font-medium">PAC</th>
                <th className="py-3 px-2 text-right font-medium">SHO</th>
                <th className="py-3 px-2 text-right font-medium">PAS</th>
                <th className="py-3 px-2 text-right font-medium">DRI</th>
                <th className="py-3 px-2 text-right font-medium">DEF</th>
                <th className="py-3 px-2 text-right font-medium">PHY</th>
                <th className="py-3 px-4 text-left font-medium">Scouted Weakness & Tendency</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/70">
              {oppStarters.map((p) => {
                const prof = getPlayerScoutProfile(p);
                return (
                  <tr key={p.id} className="hover:bg-slate-800/30 transition-colors">
                    <td className="py-3 px-4 font-mono text-xs text-amber-400 font-semibold">
                      {p.position}
                    </td>
                    <td className="py-3 px-3">
                      <div className="font-medium text-white whitespace-nowrap">{p.name}</div>
                      <div className="text-[11px] text-slate-400">
                        Age {p.age} · {p.nationality}
                        {isDeepUnlocked && (p.position === 'FWD' || p.position === 'MID')
                          ? ` · ${prof.scoringZoneLabel}`
                          : ''}
                      </div>
                    </td>
                    <td className="py-3 px-2 text-center font-mono text-xs text-slate-300 whitespace-nowrap">
                      {prof.preferredFoot}
                      {isDeepUnlocked && prof.preferredFoot !== 'Both' && (
                        <span className="text-slate-500 ml-1">({prof.weakFootRating}★)</span>
                      )}
                    </td>
                    <td className="py-3 px-2 text-right font-mono font-bold text-white tabular-nums">
                      {p.rating}
                    </td>
                    <td
                      className={`py-3 px-2 text-right font-mono text-xs tabular-nums ${
                        prof.skills.pace <= 68 && p.position !== 'GK'
                          ? 'text-rose-400 font-semibold'
                          : prof.skills.pace >= 80
                          ? 'text-emerald-400 font-semibold'
                          : 'text-slate-300'
                      }`}
                    >
                      {prof.skills.pace}
                    </td>
                    <td className="py-3 px-2 text-right font-mono text-xs text-slate-300 tabular-nums">
                      {prof.skills.shooting}
                    </td>
                    <td className="py-3 px-2 text-right font-mono text-xs text-slate-300 tabular-nums">
                      {prof.skills.passing}
                    </td>
                    <td className="py-3 px-2 text-right font-mono text-xs text-slate-300 tabular-nums">
                      {prof.skills.dribbling}
                    </td>
                    <td className="py-3 px-2 text-right font-mono text-xs text-slate-300 tabular-nums">
                      {prof.skills.defending}
                    </td>
                    <td
                      className={`py-3 px-2 text-right font-mono text-xs tabular-nums ${
                        prof.skills.physical <= 66 && p.position !== 'GK'
                          ? 'text-rose-400 font-semibold'
                          : 'text-slate-300'
                      }`}
                    >
                      {prof.skills.physical}
                    </td>
                    <td className="py-3 px-4 text-xs min-w-[260px]">
                      {isDeepUnlocked ? (
                        <div className="space-y-0.5">
                          <div className="text-rose-300 leading-snug">{prof.weaknesses[0]}</div>
                          {prof.weaknesses[1] && (
                            <div className="text-slate-400 leading-snug">{prof.weaknesses[1]}</div>
                          )}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onRequestDeepScoutVideo(opponent.id, opponent.name)}
                          className="text-slate-500 hover:text-emerald-400 transition-colors inline-flex items-center gap-1.5 text-left"
                        >
                          <Lock className="w-3 h-3 shrink-0" />
                          <span>Watch ad to reveal weaknesses</span>
                        </button>
                      )}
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
