import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Bell,
  BellOff,
  Binoculars,
  Building2,
  Calendar,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Crown,
  Dumbbell,
  Eye,
  FileSearch,
  Flame,
  Gift,
  Globe,
  Handshake,
  Layers,
  Mail,
  MapPin,
  Palette,
  Play,
  Shield,
  Shirt,
  ShoppingBag,
  Sliders,
  Sparkles,
  Star,
  Swords,
  Target,
  Trophy,
  Users,
  Wrench,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { formatMoney } from '../data/assets';
import {
  FACILITY_KEYS,
  getAverageCampusCondition,
  getFacilityCondition,
  getOverallCampusRating,
  TRANSFER_SELLER_SHARE,
} from '../data/campusConfig';
import { getAmbitionById } from '../data/clubExtras';
import { getClubAverageRating, sortLeagueTable } from '../data/clubGenerator';
import {
  MAX_VIDEOS_PER_DAY,
  getActiveBiMonthlyCollection,
  getActiveBiWeeklyEvent,
  getDailyVideosUsed,
  getFixtureRegionalSchedule,
} from '../data/liveOpsCatalog';
import {
  formatFixtureNextTime,
  formatKickoffCountdown,
  getNextUpcomingOfficialFixtures,
  isFixtureKickoffReached,
} from '../data/onlineScheduleEngine';
import { ActiveTab, CareerState, Fixture, InboxMessage } from '../types/game';
import { ClubCrest } from './ClubCrest';
import { HelpTip } from './HelpTip';
import { LiveOpsTab } from './LiveOpsShopModal';
import { ManagerAvatar } from './ManagerAvatar';

interface OverviewHubProps {
  career: CareerState;
  nextLeagueFixture: Fixture | null;
  nowMs: number;
  onStartMatch: (fixture: Fixture) => void;
  onStartFriendly: () => void;
  onNavigate: (tab: ActiveTab) => void;
  onMarkMessageRead: (msgId: string) => void;
  onResolveOffer: (msgId: string, accept: boolean) => void;
  onStartNextSeason: () => void;
  onOpenBoostShots: () => void;
  onOpenVideoPerks: () => void;
  onOpenAvatarCustomizer: () => void;
  onOpenLiveOps: (tab: LiveOpsTab) => void;
  onOpenSeasonReview: () => void;
  onOpenLogoMaker?: () => void;
  onOpenKitDesigner?: () => void;
  onOpenGoatLeague?: () => void;
  matchNotificationsEnabled?: boolean;
  onToggleMatchNotifications?: () => void;
  onStartTournamentMatch?: (fixture: Fixture) => void;
}

export const OverviewHub: React.FC<OverviewHubProps> = React.memo(({
  career,
  nextLeagueFixture,
  nowMs,
  onStartMatch,
  onStartFriendly,
  onNavigate,
  onMarkMessageRead,
  onResolveOffer,
  onStartNextSeason,
  onOpenBoostShots,
  onOpenVideoPerks,
  onOpenAvatarCustomizer,
  onOpenLiveOps,
  onOpenSeasonReview,
  onOpenLogoMaker,
  onOpenKitDesigner,
  onOpenGoatLeague,
  matchNotificationsEnabled = false,
  onToggleMatchNotifications,
  onStartTournamentMatch,
}) => {
  const userClub = career.clubs.find((c) => c.id === career.userClubId)!;
  const leagueLabel = career.leagueName ?? 'Continental Premier';
  const sortedTable = useMemo(() => sortLeagueTable(career.clubs), [career.clubs]);
  const userIdx = Math.max(0, sortedTable.findIndex((c) => c.id === userClub.id));
  const userPos = userIdx + 1;
  const userAvg = getClubAverageRating(userClub);
  const videosUsedToday = getDailyVideosUsed(career, nowMs);
  const activeEvent = useMemo(() => getActiveBiWeeklyEvent(nowMs), [nowMs]);
  const activePack = useMemo(() => getActiveBiMonthlyCollection(nowMs), [nowMs]);
  const ownedPackCount = (career.collectedPackCards?.[activePack.cycleKey] ?? []).length;
  const nextSchedule = getFixtureRegionalSchedule(
    nextLeagueFixture?.round ?? career.currentRound,
    career.regionId
  );
  const nextCupOrClFixture = useMemo(() => {
    const upcoming = getNextUpcomingOfficialFixtures(career);
    return upcoming.find((f) => f.competition === 'Champions' || f.competition === 'Cup') ?? null;
  }, [career]);
  const nextCupOrClLabel = useMemo(() => {
    if (!nextCupOrClFixture || !career.tournaments) return null;
    const pool =
      nextCupOrClFixture.competition === 'Champions'
        ? career.tournaments.championsClubs
        : career.tournaments.cupClubs;
    const oppId =
      nextCupOrClFixture.homeClubId === userClub.id
        ? nextCupOrClFixture.awayClubId
        : nextCupOrClFixture.homeClubId;
    const oppName = pool.find((c) => c.id === oppId)?.name ?? 'Rival Club';
    const compName = nextCupOrClFixture.competition === 'Champions' ? 'Champions League' : 'National Cup';
    return { compName, oppName };
  }, [nextCupOrClFixture, career.tournaments, userClub.id]);

  const ambition = getAmbitionById(userClub.ambitionId);
  const ambitionDone = ambition
    .evaluate(career, userClub, userPos)
    .filter((m) => m.done).length;

  const [openMessageId, setOpenMessageId] = useState<string | null>(null);
  const openMsg: InboxMessage | undefined = openMessageId
    ? career.inbox.find((m) => m.id === openMessageId)
    : undefined;

  const opponentClub = nextLeagueFixture
    ? career.clubs.find(
        (c) =>
          c.id ===
          (nextLeagueFixture.homeClubId === userClub.id
            ? nextLeagueFixture.awayClubId
            : nextLeagueFixture.homeClubId)
      )
    : null;

  const isHome = nextLeagueFixture ? nextLeagueFixture.homeClubId === userClub.id : true;
  const homeClub = isHome ? userClub : opponentClub ?? userClub;
  const awayClub = isHome ? opponentClub ?? userClub : userClub;
  const seasonFinished = !nextLeagueFixture;

  const unreadCount = career.inbox.filter((m) => !m.read).length;

  // Surrounding 3-row mini table centered on userClub (like SM27 Competitions card)
  const miniTableSlice = useMemo(() => {
    const start = Math.max(0, Math.min(sortedTable.length - 3, userIdx - 1));
    return sortedTable.slice(start, start + 3).map((c, offset) => ({
      club: c,
      rank: start + offset + 1,
    }));
  }, [sortedTable, userIdx]);

  // Facilities summary for SM27-style Facilities card
  const campusOverallRating = getOverallCampusRating(userClub);
  const avgCondition = getAverageCampusCondition(userClub);
  const buildingsNeedingMaint = FACILITY_KEYS.filter(
    (k) => getFacilityCondition(userClub, k) < 100
  ).length;
  const activeBuildsCount = Object.keys(userClub.facilityUpgrades ?? {}).length;
  const stadiumCapacity = 14_000 + userClub.facilities.stadiumLevel * 7_500;

  // Manager XP / Level calculation
  const totalCareerMatches =
    career.manager.careerWins + career.manager.careerDraws + career.manager.careerLosses;
  const rawManagerXp =
    career.manager.careerWins * 260 +
    career.manager.careerDraws * 110 +
    career.manager.careerGoals * 35 +
    career.manager.playersTraded * 90 +
    career.manager.playersLeveledUp * 120 +
    320;
  const managerLevel = Math.max(1, Math.floor(rawManagerXp / 2000) + 1);
  const managerXpInLevel = rawManagerXp % 2000;
  const managerTierLabel =
    managerLevel >= 8
      ? 'Legend'
      : managerLevel >= 5
      ? 'Continental'
      : managerLevel >= 3
      ? 'Pro Coach'
      : 'Rising Coach';

  // Spotlight players carousel (4 stars: top 2 squad players + top 2 market targets)
  const spotlightPlayers = useMemo(() => {
    const squadTop = [...userClub.squad]
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 2)
      .map((p) => ({
        player: p,
        clubName: userClub.name,
        source: 'squad' as const,
      }));
    const marketTop = [...career.transferMarket]
      .sort((a, b) => b.player.rating - a.player.rating)
      .slice(0, 2)
      .map((t) => ({
        player: t.player,
        clubName: t.sellingClub,
        source: 'transfers' as const,
      }));
    return [...squadTop, ...marketTop];
  }, [userClub.squad, userClub.name, career.transferMarket]);

  const [spotlightIndex, setSpotlightIndex] = useState(0);
  const activeSpotlight =
    spotlightPlayers[spotlightIndex % Math.max(1, spotlightPlayers.length)] ?? spotlightPlayers[0];

  // Top 3 transfer feed rows
  const transferFeed = useMemo(() => career.transferMarket.slice(0, 3), [career.transferMarket]);

  const handleOpenInboxMsg = (msg: InboxMessage) => {
    setOpenMessageId(msg.id);
    if (!msg.read) {
      onMarkMessageRead(msg.id);
    }
  };

  // Ticker message
  const tickerText =
    buildingsNeedingMaint > 0
      ? `${buildingsNeedingMaint} campus building(s) below 100% condition — maintain individually`
      : opponentClub
      ? `Matchday ${nextLeagueFixture?.round}: ${homeClub.shortName} vs ${awayClub.shortName} at ${homeClub.stadiumName}`
      : `${career.monthLabel ?? `Season ${career.season}`} complete — re-seed into next division!`;

  // Circular gauge geometry for Facilities card
  const gaugeRadius = 24;
  const gaugeCirc = 2 * Math.PI * gaugeRadius;
  const gaugeDashOffset = gaugeCirc * (1 - campusOverallRating / 10);

  return (
    <div className="space-y-3">
      {/* SM27-Inspired Tasks & Live Ticker Ribbon */}
      <section className="flex items-center justify-between gap-2 overflow-x-auto pb-0.5">
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1 inline-flex items-center gap-1">
            <span>Tasks</span>
            <HelpTip
              title="Matchday Prep Checklist"
              text="Complete Training, check Opponent Scout reports, adjust Tactics, and watch Stadium Ticket Pricing before kicking off live on the touchline (+6% possession edge)."
            />
          </span>

          <button
            type="button"
            onClick={() => onNavigate('training')}
            className="h-9 px-2.5 rounded-full border border-[#0088FF]/45 bg-[#0D1629] hover:border-[#0088FF] hover:bg-[#0088FF]/15 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <span className="w-6 h-6 rounded-full bg-[#0088FF]/20 border border-[#0088FF]/50 flex items-center justify-center text-[#38BDF8]">
              <Dumbbell className="w-3.5 h-3.5" />
            </span>
            <span>Training</span>
            {!career.trainingDoneThisRound && (
              <span className="w-2 h-2 rounded-full bg-[#FF2800]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('transfers')}
            className="h-9 px-2.5 rounded-full border border-[#1B2D52] bg-[#0D1629] hover:border-[#0088FF] text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <span className="w-6 h-6 rounded-full bg-[#0088FF]/15 border border-[#0088FF]/35 flex items-center justify-center text-[#38BDF8]">
              <Binoculars className="w-3.5 h-3.5" />
            </span>
            <span>Assign Scout</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigate('campus')}
            className="h-9 px-2.5 rounded-full border border-[#1B2D52] bg-[#0D1629] hover:border-[#FF2800]/70 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <span className="w-6 h-6 rounded-full bg-[#FF2800]/15 border border-[#FF2800]/40 flex items-center justify-center text-[#FF5733]">
              <Handshake className="w-3.5 h-3.5" />
            </span>
            <span>Sponsor</span>
            {!userClub.activeSponsor && (
              <span className="w-2 h-2 rounded-full bg-[#FF2800]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onNavigate('scouting')}
            className="h-9 px-2.5 rounded-full border border-[#1B2D52] bg-[#0D1629] hover:border-[#0088FF] text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <span className="w-6 h-6 rounded-full bg-[#0088FF]/15 border border-[#0088FF]/35 flex items-center justify-center text-[#38BDF8]">
              <FileSearch className="w-3.5 h-3.5" />
            </span>
            <span>Scout Report</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenLiveOps('events')}
            className="h-9 px-2.5 rounded-full border border-[#FF2800]/50 bg-[#0D1629] hover:border-[#FF2800] hover:bg-[#FF2800]/15 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <span className="w-6 h-6 rounded-full bg-[#FF2800]/20 border border-[#FF2800]/45 flex items-center justify-center text-[#FF5733]">
              <Flame className="w-3.5 h-3.5" />
            </span>
            <span>14d Event</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenLiveOps('packs')}
            className="h-9 px-2.5 rounded-full border border-[#0088FF]/45 bg-[#0D1629] hover:border-[#0088FF] text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <span className="w-6 h-6 rounded-full bg-[#0088FF]/15 border border-[#0088FF]/40 flex items-center justify-center text-[#38BDF8]">
              <Layers className="w-3.5 h-3.5" />
            </span>
            <span>Packs ({ownedPackCount}/6)</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenLiveOps('shortlist')}
            className="h-9 px-2.5 rounded-full border border-[#1B2D52] bg-[#0D1629] hover:border-[#0088FF] text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <span className="w-6 h-6 rounded-full bg-[#0088FF]/15 border border-[#0088FF]/35 flex items-center justify-center text-[#38BDF8]">
              <Star className="w-3.5 h-3.5" />
            </span>
            <span>Weekly Picks</span>
          </button>

          <button
            type="button"
            onClick={onStartFriendly}
            className="h-9 px-2.5 rounded-full border border-[#0088FF]/50 bg-[#0D1629] hover:border-[#0088FF] hover:bg-[#0088FF]/15 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <span className="w-6 h-6 rounded-full bg-[#0088FF]/20 border border-[#0088FF]/45 flex items-center justify-center text-[#38BDF8]">
              <Swords className="w-3.5 h-3.5" />
            </span>
            <span>Friendly</span>
          </button>

          {onOpenGoatLeague && (
            <button
              type="button"
              onClick={onOpenGoatLeague}
              className="h-9 px-2.5 rounded-full border border-amber-400/50 bg-[#0D1629] hover:border-amber-400 hover:bg-amber-500/15 text-xs font-semibold text-amber-200 flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <span className="w-6 h-6 rounded-full bg-amber-500/20 border border-amber-400/50 flex items-center justify-center text-amber-300">
                <Crown className="w-3.5 h-3.5" />
              </span>
              <span>GOAT League</span>
            </button>
          )}

          {onOpenLogoMaker && (
            <button
              type="button"
              onClick={onOpenLogoMaker}
              className="h-9 px-2.5 rounded-full border border-[#1B2D52] bg-[#0D1629] hover:border-[#0088FF] text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <span className="w-6 h-6 rounded-full bg-[#0088FF]/15 border border-[#0088FF]/40 flex items-center justify-center text-[#38BDF8]">
                <Palette className="w-3.5 h-3.5" />
              </span>
              <span>Club Badge</span>
            </button>
          )}

          {onOpenKitDesigner && (
            <button
              type="button"
              onClick={onOpenKitDesigner}
              className="h-9 px-2.5 rounded-full border border-[#0088FF]/45 bg-[#0D1629] hover:border-[#0088FF] hover:bg-[#0088FF]/15 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <span className="w-6 h-6 rounded-full bg-[#0088FF]/15 border border-[#0088FF]/40 flex items-center justify-center text-[#38BDF8]">
                <Shirt className="w-3.5 h-3.5" />
              </span>
              <span>3 Kits</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenSeasonReview}
            className="h-9 px-2.5 rounded-full border border-[#1B2D52] bg-[#0D1629] hover:border-[#FF2800]/70 text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <span className="w-6 h-6 rounded-full bg-[#FF2800]/15 border border-[#FF2800]/40 flex items-center justify-center text-[#FF5733]">
              <Target className="w-3.5 h-3.5" />
            </span>
            <span>Season Report</span>
          </button>

          {onToggleMatchNotifications && (
            <button
              type="button"
              onClick={onToggleMatchNotifications}
              aria-pressed={matchNotificationsEnabled}
              title={
                matchNotificationsEnabled
                  ? 'Match kickoff notifications are ON — click to turn OFF'
                  : 'Match kickoff notifications are OFF — click to turn ON'
              }
              className={`h-9 px-2.5 rounded-full border text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                matchNotificationsEnabled
                  ? 'border-emerald-400/70 bg-emerald-500/15 text-emerald-200 hover:bg-emerald-500/25'
                  : 'border-[#1B2D52] bg-[#0D1629] text-slate-300 hover:border-[#0088FF]'
              }`}
            >
              <span
                className={`w-6 h-6 rounded-full border flex items-center justify-center ${
                  matchNotificationsEnabled
                    ? 'bg-emerald-500/25 border-emerald-400/60 text-emerald-300'
                    : 'bg-slate-800/80 border-slate-700 text-slate-400'
                }`}
              >
                {matchNotificationsEnabled ? (
                  <Bell className="w-3.5 h-3.5" />
                ) : (
                  <BellOff className="w-3.5 h-3.5" />
                )}
              </span>
              <span>{matchNotificationsEnabled ? 'Match Alerts: ON' : 'Match Alerts: OFF'}</span>
            </button>
          )}
        </div>

        {/* Live News Ticker + Calendar/Boost Right Buttons */}
        <div className="hidden lg:flex items-center gap-2 min-w-0 flex-1 justify-end">
          <button
            type="button"
            onClick={() => onNavigate(buildingsNeedingMaint > 0 ? 'campus' : 'competitions')}
            className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#091224] border border-[#1B2D52] hover:border-[#0088FF]/60 text-xs text-slate-300 max-w-[300px] truncate transition-colors"
          >
            <span className="w-1.5 h-1.5 rounded-full bg-[#FF2800] animate-pulse shrink-0" />
            <span className="truncate">{tickerText}</span>
            <ChevronRight className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
          </button>

          <button
            type="button"
            onClick={() => onNavigate('competitions')}
            title="Fixtures & Standings"
            className="w-9 h-9 rounded-full border border-[#1B2D52] bg-[#0D1629] hover:border-[#0088FF] flex items-center justify-center text-slate-200 shrink-0 transition-colors"
          >
            <Calendar className="w-4 h-4 text-[#38BDF8]" />
          </button>

          <button
            type="button"
            onClick={onOpenBoostShots}
            title="Boost Shots Station"
            className="h-9 px-2.5 rounded-full border border-[#FF2800]/55 bg-[#0D1629] hover:bg-[#FF2800]/20 flex items-center gap-1.5 text-[#FF5733] shrink-0 transition-colors"
          >
            <Zap className="w-3.5 h-3.5 shrink-0" />
            <span className="text-xs font-mono font-bold text-white tabular-nums">
              {career.boostShots ?? 7}
            </span>
          </button>
        </div>
      </section>

      {/* MAIN SM27-STYLE BENTO DASHBOARD (Electric Blue & Ferrari Red) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch">
        {/* LEFT + CENTER 9 COLUMNS (Matches SM27 2-Row Bento Grid) */}
        <div className="lg:col-span-9 flex flex-col gap-3">
          {/* TOP ROW: Match Hero Card (9 cols) + Club Focus Card (3 cols) */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
            {/* NEXT MATCH CARD */}
            {seasonFinished ? (
              <div className="md:col-span-9 rounded-xl border border-[#FF2800]/55 bg-gradient-to-br from-[#121D38] via-[#0D1629] to-[#230B14] p-4 flex flex-col justify-between gap-3 relative overflow-hidden">
                <div className="space-y-1.5 relative z-10">
                  <div className="text-[11px] font-mono uppercase tracking-wider text-[#FF5733]">
                    {career.monthLabel ?? `Season ${career.season}`} Complete · {leagueLabel}
                  </div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
                    {userPos === 1
                      ? `${userClub.name} — League Champions!`
                      : userPos <= 4
                      ? `Finished #${userPos} · Qualified for Championships`
                      : userPos <= 6
                      ? `Finished #${userPos} · Qualified for Cup`
                      : `Finished #${userPos} with ${userClub.points} Points`}
                  </h2>
                  <p className="text-xs text-slate-300">
                    Re-seed into next month&apos;s competitive division. Players reaching age 32 will retire cleanly on season rollover.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 relative z-10">
                  <button
                    type="button"
                    onClick={onOpenSeasonReview}
                    className="px-4 py-2 rounded-lg border border-[#0088FF]/70 bg-[#0088FF]/20 hover:bg-[#0088FF]/30 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors"
                  >
                    <Trophy className="w-3.5 h-3.5 text-[#38BDF8]" />
                    View Achievements &amp; Failures Report
                  </button>
                  <button
                    type="button"
                    onClick={onStartNextSeason}
                    className="px-4 py-2 rounded-lg bg-[#FF2800] hover:bg-[#FF3D1A] text-white font-semibold text-xs flex items-center gap-1.5 shadow-lg shadow-[#FF2800]/25 transition-colors"
                  >
                    Re-Seed &amp; Start Month {career.season + 1}
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ) : (
              <div className="md:col-span-9 rounded-xl border border-[#1B2D52] bg-gradient-to-br from-[#101C36] via-[#0B1325] to-[#1A0D18] p-3.5 sm:p-4 flex flex-col justify-between gap-3 relative overflow-hidden">
                {/* Decorative Ferrari Red + Electric Blue Accent Glow */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -top-12 -left-10 w-44 h-44 rounded-full bg-[#FF2800]/15 blur-2xl"
                />
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -bottom-12 right-16 w-48 h-48 rounded-full bg-[#0088FF]/15 blur-2xl"
                />

                <div className="relative z-10 grid grid-cols-12 gap-3 items-center">
                  {/* Home Club */}
                  <div className="col-span-4 flex flex-col items-center text-center gap-1.5">
                    <div className="relative flex items-center gap-2">
                      <ClubCrest crest={homeClub.crest} size={54} />
                      <span className="w-8 h-8 rounded-full bg-[#060B16] border-2 border-[#FF2800] text-white font-mono text-xs font-bold flex items-center justify-center shadow">
                        {getClubAverageRating(homeClub)}
                      </span>
                    </div>
                    <div className="font-display text-base sm:text-lg font-bold text-white leading-tight truncate max-w-full">
                      {homeClub.name}
                    </div>
                  </div>

                  {/* VS Center */}
                  <div className="col-span-1 flex flex-col items-center justify-center">
                    <span className="font-display text-sm sm:text-base font-bold text-slate-400 tracking-widest">
                      VS
                    </span>
                  </div>

                  {/* Away Club */}
                  <div className="col-span-4 flex flex-col items-center text-center gap-1.5">
                    <div className="relative flex items-center gap-2">
                      <span className="w-8 h-8 rounded-full bg-[#060B16] border-2 border-[#0088FF] text-white font-mono text-xs font-bold flex items-center justify-center shadow">
                        {getClubAverageRating(awayClub)}
                      </span>
                      <ClubCrest crest={awayClub.crest} size={54} />
                    </div>
                    <div className="font-display text-base sm:text-lg font-bold text-white leading-tight truncate max-w-full">
                      {awayClub.name}
                    </div>
                  </div>

                  {/* Stacked SM27 Team / Tactics / Play Buttons */}
                  <div className="col-span-3 flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() => onNavigate('squad')}
                      className="w-full px-3 py-2 rounded-lg border border-[#0088FF]/45 bg-[#091224]/90 hover:bg-[#0088FF]/15 text-xs font-semibold text-white flex items-center justify-between transition-colors"
                    >
                      <span>Team</span>
                      <Users className="w-3.5 h-3.5 text-[#38BDF8]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate('squad')}
                      className="w-full px-3 py-2 rounded-lg border border-[#0088FF]/45 bg-[#091224]/90 hover:bg-[#0088FF]/15 text-xs font-semibold text-white flex items-center justify-between transition-colors"
                    >
                      <span>Tactics</span>
                      <Sliders className="w-3.5 h-3.5 text-[#38BDF8]" />
                    </button>
                    {isFixtureKickoffReached(nextLeagueFixture, nowMs) ? (
                      <button
                        type="button"
                        onClick={() => onStartMatch(nextLeagueFixture)}
                        className="w-full px-3 py-2 rounded-lg bg-[#FF2800] hover:bg-[#FF3D1A] text-white text-xs font-bold flex items-center justify-between shadow-md shadow-[#FF2800]/25 transition-colors"
                      >
                        <span>Watch Live</span>
                        <Play className="w-3.5 h-3.5 fill-current" />
                      </button>
                    ) : (
                      <div className="w-full px-3 py-1.5 rounded-lg border border-[#0088FF]/40 bg-[#060B16]/90 text-left">
                        <div className="text-[10px] font-mono text-[#38BDF8] font-bold uppercase leading-tight">
                          {formatFixtureNextTime(nextLeagueFixture, nowMs)}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400 tabular-nums leading-tight mt-0.5">
                          Starts in {formatKickoffCountdown(nextLeagueFixture.scheduledKickoffMs, nowMs)}
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Bottom Match Meta Strip (Competition / Round / Next Match Time / Stadium) */}
                <div className="relative z-10 pt-2.5 border-t border-[#1B2D52]/90 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
                  <div className="flex flex-wrap items-center gap-3 font-mono">
                    <span className="inline-flex items-center gap-1.5 text-[#38BDF8] font-semibold">
                      <Shield className="w-3.5 h-3.5" />
                      {leagueLabel}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-300">
                      <Calendar className="w-3.5 h-3.5 text-[#FF5733]" />
                      R{nextLeagueFixture.round}/{career.totalRounds ?? 22}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-200 font-semibold">
                      <Clock className="w-3.5 h-3.5 text-[#38BDF8]" />
                      Next Match: {formatFixtureNextTime(nextLeagueFixture, nowMs)}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-400 truncate max-w-[160px]">
                      <MapPin className="w-3.5 h-3.5 text-[#FF5733] shrink-0" />
                      <span className="truncate">{homeClub.stadiumName}</span>
                    </span>
                  </div>

                  {nextCupOrClFixture && nextCupOrClLabel && onStartTournamentMatch && (
                    <div className="w-full order-last mt-1 pt-2 border-t border-[#1B2D52]/70 flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-amber-200">
                        ★ Next {nextCupOrClLabel.compName} ({nextCupOrClFixture.stageLabel}): vs{' '}
                        <strong className="text-white">{nextCupOrClLabel.oppName}</strong> ·{' '}
                        {formatFixtureNextTime(nextCupOrClFixture, nowMs)}
                      </span>
                      {isFixtureKickoffReached(nextCupOrClFixture, nowMs) ? (
                        <button
                          type="button"
                          onClick={() => onStartTournamentMatch(nextCupOrClFixture)}
                          className="px-2.5 py-1 rounded-lg bg-[#0088FF] hover:bg-[#38BDF8] text-slate-950 font-bold text-[11px] flex items-center gap-1 transition-colors"
                        >
                          <Play className="w-3 h-3 fill-current" />
                          <span>Watch Live</span>
                        </button>
                      ) : (
                        <span className="px-2.5 py-1 rounded-lg bg-[#060B16] border border-[#1B2D52] font-mono text-[10px] text-[#38BDF8] tabular-nums">
                          Starts in {formatKickoffCountdown(nextCupOrClFixture.scheduledKickoffMs, nowMs)}
                        </span>
                      )}
                    </div>
                  )}

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onNavigate('scouting')}
                      className="text-[11px] font-semibold text-[#38BDF8] hover:text-white inline-flex items-center gap-1 transition-colors"
                    >
                      <Eye className="w-3 h-3" />
                      Scout
                    </button>
                    <span className="text-slate-600">·</span>
                    <button
                      type="button"
                      onClick={onStartFriendly}
                      className="text-[11px] font-semibold text-slate-300 hover:text-white inline-flex items-center gap-1 transition-colors"
                    >
                      <Swords className="w-3 h-3 text-[#FF5733]" />
                      Friendly
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* CLUB FOCUS CARD (SM27 Center-Top Card) */}
            <button
              type="button"
              onClick={() => onNavigate('campus')}
              className="md:col-span-3 rounded-xl border border-[#1B2D52] hover:border-[#0088FF]/70 bg-[#0D1629] p-3.5 flex flex-col items-center justify-between text-center gap-2 transition-colors"
            >
              <div className="w-full flex items-center justify-between">
                <span className="text-xs font-bold text-white">Club Focus</span>
                <span className="text-[10px] font-mono text-[#38BDF8]">
                  {userClub.boardConfidence}%
                </span>
              </div>

              <div className="my-0.5 relative">
                <div className="absolute inset-0 rounded-full bg-[#FF2800]/20 blur-md" />
                <div className="relative">
                  <ClubCrest crest={userClub.crest} size={52} />
                </div>
              </div>

              <div className="w-full space-y-1.5">
                <div className="text-xs font-semibold text-white truncate">
                  {userClub.fanbaseName ?? ambition.title}
                </div>
                <div className="text-[11px] font-mono text-[#38BDF8] tabular-nums">
                  {ambitionDone}/3 Milestones
                </div>
                <div className="h-1.5 w-full rounded-full bg-[#060B16] overflow-hidden border border-[#1B2D52]">
                  <div
                    className="h-full bg-gradient-to-r from-[#0088FF] to-[#FF2800] transition-all"
                    style={{ width: `${Math.max(10, (ambitionDone / 3) * 100)}%` }}
                  />
                </div>
              </div>
            </button>
          </div>

          {/* BOTTOM ROW (3 SM27 Columns: Inbox | Manager+Transfers | Competitions+Facilities) */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 flex-1">
            {/* COL 1 (4 cols): INBOX + CLUB GROUNDS BUTTON */}
            <div className="md:col-span-4 flex flex-col gap-2.5">
              <div className="flex-1 rounded-xl border border-[#1B2D52] bg-[#0D1629] p-3 flex flex-col justify-between min-h-[205px]">
                <div className="flex items-center justify-between pb-2 border-b border-[#1B2D52]">
                  <span className="text-xs font-bold text-white">Inbox</span>
                  <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[#FF2800] text-white font-mono text-[11px] font-bold flex items-center justify-center tabular-nums">
                    {unreadCount}
                  </span>
                </div>

                <div className="divide-y divide-[#1B2D52]/60 overflow-y-auto max-h-[160px] pr-0.5 my-1">
                  {career.inbox.slice(0, 6).map((msg) => (
                    <button
                      key={msg.id}
                      type="button"
                      onClick={() => handleOpenInboxMsg(msg)}
                      className="w-full py-2 text-left flex items-center gap-2 hover:bg-[#0088FF]/10 px-1 rounded transition-colors"
                    >
                      <span
                        className={`w-2 h-2 rounded-full shrink-0 ${
                          msg.read ? 'bg-slate-600' : 'bg-[#FF2800]'
                        }`}
                      />
                      <span
                        className={`text-xs truncate ${
                          msg.read ? 'text-slate-400 font-normal' : 'text-white font-semibold'
                        }`}
                      >
                        {msg.subject}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Bottom Left Pill (SM27 International Management slot -> Campus Grounds & Maintenance) */}
              <button
                type="button"
                onClick={() => onNavigate('campus')}
                className="rounded-xl border border-[#1B2D52] hover:border-[#0088FF] bg-[#0D1629] px-3 py-2.5 flex items-center justify-between gap-2 text-xs font-semibold text-white transition-colors"
              >
                <span className="flex items-center gap-2 truncate">
                  <Building2 className="w-4 h-4 text-[#38BDF8] shrink-0" />
                  <span className="truncate">Club Grounds Map</span>
                </span>
                {buildingsNeedingMaint > 0 ? (
                  <span className="text-[10px] font-mono text-[#FF5733] flex items-center gap-1 shrink-0">
                    <Wrench className="w-3 h-3" />
                    {buildingsNeedingMaint}
                  </span>
                ) : (
                  <ChevronRight className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                )}
              </button>
            </div>

            {/* COL 2 (4 cols): MANAGER + TRANSFERS STACK */}
            <div className="md:col-span-4 flex flex-col gap-2.5">
              {/* Manager Card */}
              <button
                type="button"
                onClick={onOpenAvatarCustomizer}
                className="rounded-xl border border-[#1B2D52] hover:border-[#0088FF] bg-[#0D1629] p-3 text-left transition-colors space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Manager</span>
                  <span className="text-[11px] font-mono text-[#FF5733] font-semibold tabular-nums">
                    {totalCareerMatches} Matches
                  </span>
                </div>

                <div className="flex items-center gap-2.5">
                  <ManagerAvatar
                    config={career.manager.avatarConfig}
                    size={48}
                    rounded="lg"
                    className="shrink-0 ring-2 ring-[#0088FF]/50"
                  />
                  <div className="flex-1 min-w-0 space-y-1.5">
                    <div className="rounded-md border border-[#0088FF]/45 bg-[#060B16] px-2 py-1 flex items-center justify-between text-[11px] font-mono">
                      <span className="text-[#38BDF8] font-bold">XP</span>
                      <span className="text-white tabular-nums">{managerXpInLevel}/2000</span>
                    </div>
                    <div className="h-1.5 rounded-full bg-[#060B16] overflow-hidden border border-[#1B2D52]">
                      <div
                        className="h-full bg-[#0088FF]"
                        style={{ width: `${Math.max(8, (managerXpInLevel / 2000) * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="flex items-center justify-between text-[11px] pt-0.5 border-t border-[#1B2D52]/70">
                  <span className="text-slate-200 font-semibold truncate">
                    {career.manager.name} · {managerTierLabel}
                  </span>
                  <span className="font-mono font-bold text-[#38BDF8] shrink-0">
                    Lv {managerLevel}
                  </span>
                </div>
              </button>

              {/* Transfers Card */}
              <button
                type="button"
                onClick={() => onNavigate('transfers')}
                className="flex-1 rounded-xl border border-[#1B2D52] hover:border-[#0088FF] bg-[#0D1629] p-3 text-left transition-colors flex flex-col justify-between gap-1.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Transfers</span>
                  <span className="text-[10px] font-mono text-[#38BDF8]">±5 OVR · 50% Seller</span>
                </div>

                <div className="space-y-1.5">
                  {transferFeed.map((t) => (
                    <div
                      key={t.id}
                      className="flex items-center justify-between gap-1.5 text-[11px] font-mono border-b border-[#1B2D52]/50 pb-1 last:border-b-0 last:pb-0"
                    >
                      <span className="text-white font-semibold truncate max-w-[92px]">
                        {t.player.name}
                      </span>
                      <span className="text-[#0088FF] shrink-0">&raquo;</span>
                      <span className="text-slate-400 truncate max-w-[54px]">
                        OVR {t.player.rating}
                      </span>
                      <span className="text-[#38BDF8] font-bold tabular-nums shrink-0">
                        {formatMoney(t.isAuction ? t.currentBid : t.askingPrice)}
                      </span>
                    </div>
                  ))}
                </div>
              </button>
            </div>

            {/* COL 3 (4 cols): COMPETITIONS + FACILITIES STACK */}
            <div className="md:col-span-4 flex flex-col gap-2.5">
              {/* Competitions Mini Table Card */}
              <button
                type="button"
                onClick={() => onNavigate('competitions')}
                className="rounded-xl border border-[#1B2D52] hover:border-[#0088FF] bg-[#0D1629] p-3 text-left transition-colors space-y-2"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Competitions</span>
                  <span className="text-[10px] font-mono text-slate-400">P · Pts</span>
                </div>

                <div className="flex items-center gap-2.5">
                  <div className="w-12 flex flex-col items-center text-center shrink-0">
                    <div className="w-9 h-9 rounded-full bg-[#0088FF]/15 border border-[#0088FF]/50 flex items-center justify-center text-[#38BDF8]">
                      <Trophy className="w-4 h-4" />
                    </div>
                    <span className="text-[9px] text-[#38BDF8] font-semibold mt-1 leading-tight line-clamp-2">
                      {leagueLabel}
                    </span>
                  </div>

                  <div className="flex-1 min-w-0 space-y-1">
                    {miniTableSlice.map(({ club: rowClub, rank }) => (
                      <div
                        key={rowClub.id}
                        className={`px-2 py-1 rounded flex items-center justify-between text-[11px] font-mono ${
                          rowClub.isUserClub
                            ? 'bg-[#0088FF]/20 border border-[#0088FF]/50 text-white font-bold'
                            : 'text-slate-300'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="w-4 text-slate-400 tabular-nums">{rank}</span>
                          <ClubCrest crest={rowClub.crest} size={14} />
                          <span className="truncate">{rowClub.shortName}</span>
                        </div>
                        <div className="flex items-center gap-2.5 tabular-nums shrink-0">
                          <span className="text-slate-400">{rowClub.played}</span>
                          <span className="text-white font-bold w-4 text-right">{rowClub.points}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </button>

              {/* Facilities Card (SM27 Stadium + Circular Overall Rating Gauge) */}
              <button
                type="button"
                onClick={() => onNavigate('campus')}
                className="flex-1 rounded-xl border border-[#1B2D52] hover:border-[#FF2800]/70 bg-[#0D1629] p-3 text-left transition-colors flex flex-col justify-between"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-white">Facilities</span>
                  {activeBuildsCount > 0 ? (
                    <span className="text-[10px] font-mono text-[#38BDF8]">
                      {activeBuildsCount} Upgrading
                    </span>
                  ) : (
                    <span
                      className={`text-[10px] font-mono ${
                        avgCondition < 85 ? 'text-[#FF5733]' : 'text-[#38BDF8]'
                      }`}
                    >
                      Cond {avgCondition}%
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2 items-center pt-1">
                  <div className="flex flex-col items-center text-center">
                    <Building2 className="w-6 h-6 text-[#38BDF8] mb-1" />
                    <div className="text-[11px] text-slate-400">Stadium</div>
                    <div className="font-mono text-sm font-bold text-[#38BDF8] tabular-nums">
                      {stadiumCapacity.toLocaleString()}
                    </div>
                  </div>

                  <div className="flex flex-col items-center text-center">
                    <div className="relative w-14 h-14 flex items-center justify-center">
                      <svg className="w-14 h-14 -rotate-90" viewBox="0 0 60 60">
                        <circle
                          cx="30"
                          cy="30"
                          r={gaugeRadius}
                          fill="none"
                          stroke="#1B2D52"
                          strokeWidth="5"
                        />
                        <circle
                          cx="30"
                          cy="30"
                          r={gaugeRadius}
                          fill="none"
                          stroke={avgCondition < 75 ? '#FF2800' : '#0088FF'}
                          strokeWidth="5"
                          strokeLinecap="round"
                          strokeDasharray={gaugeCirc}
                          strokeDashoffset={gaugeDashOffset}
                        />
                      </svg>
                      <span className="absolute font-mono text-base font-bold text-white tabular-nums">
                        {campusOverallRating}
                      </span>
                    </div>
                    <div className="text-[10px] text-slate-400">Overall rating</div>
                  </div>
                </div>
              </button>
            </div>
          </div>
        </div>

        {/* RIGHT 3 COLUMNS: SM27 PROMO / VIDEO PERKS BANNER + SPOTLIGHT PLAYER */}
        <div className="lg:col-span-3 flex flex-col gap-3">
          {/* Top-Right Feature Promo Card (Electric Blue & Ferrari Red Gradient) */}
          <div className="rounded-xl border-2 border-[#0088FF]/70 bg-gradient-to-b from-[#0E1F45] via-[#0C142B] to-[#230B16] p-4 flex flex-col justify-between gap-3 shadow-lg shadow-[#0088FF]/15 relative overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-10 -right-10 w-32 h-32 rounded-full bg-[#FF2800]/25 blur-2xl"
            />
            <div className="relative z-10 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="px-2 py-1 rounded bg-gradient-to-r from-[#0088FF] to-[#FF2800] text-white font-display text-sm font-bold tracking-wider">
                    CL27
                  </div>
                  <div>
                    <div className="text-xs font-bold text-white leading-tight">
                      LiveOps &amp; Video Hub
                    </div>
                    <div className="text-[10px] font-mono text-[#38BDF8]">
                      Videos {videosUsedToday}/{MAX_VIDEOS_PER_DAY} · Reset 00:00
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-1.5 text-xs text-slate-200 pt-1">
                {[
                  `14d Event: ${activeEvent.event.title} (${activeEvent.remainingLabel})`,
                  `2m Pack: ${activePack.collection.title} (${ownedPackCount}/6)`,
                  'Weekly 5-Player Scout Shortlist Active',
                  '€4.99 / €9.99 / €19.99 Cash & Boost Packs',
                  'Free Campus Upgrades & 100% Repair via Videos',
                ].map((perk) => (
                  <div key={perk} className="flex items-start gap-2">
                    <Check className="w-3.5 h-3.5 text-[#38BDF8] shrink-0 mt-0.5" />
                    <span className="leading-snug text-[11px]">{perk}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="relative z-10 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={onOpenVideoPerks}
                className="py-2 px-2.5 rounded-lg bg-[#0088FF] hover:bg-[#1A9BFF] text-white font-bold text-[11px] flex items-center justify-center gap-1 shadow-md transition-all"
              >
                <Gift className="w-3.5 h-3.5" />
                <span>Videos</span>
              </button>
              <button
                type="button"
                onClick={() => onOpenLiveOps('shop')}
                className="py-2 px-2.5 rounded-lg bg-[#FF2800] hover:bg-[#FF3D1A] text-white font-bold text-[11px] flex items-center justify-center gap-1 shadow-md transition-all"
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                <span>Shop €4.99+</span>
              </button>
            </div>
          </div>

          {/* Bottom-Right Spotlight Player Card (SM27 Spotlight Clone) */}
          {activeSpotlight && (
            <div className="flex-1 rounded-xl border border-[#1B2D52] bg-[#0D1629] p-3.5 flex flex-col justify-between gap-2.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-white">Spotlight</span>
                <div className="flex items-center gap-1.5">
                  {spotlightPlayers.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      aria-label={`Spotlight player ${idx + 1}`}
                      onClick={() => setSpotlightIndex(idx)}
                      className={`w-2 h-2 rounded-full transition-all ${
                        idx === spotlightIndex % spotlightPlayers.length
                          ? 'bg-[#FF2800] w-3.5'
                          : 'bg-[#1B2D52] hover:bg-[#0088FF]'
                      }`}
                    />
                  ))}
                </div>
              </div>

              <button
                type="button"
                onClick={() => onNavigate(activeSpotlight.source)}
                className="flex items-center gap-3 text-left group"
              >
                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-[#0088FF]/30 via-[#0B1325] to-[#FF2800]/30 border border-[#0088FF]/50 flex flex-col items-center justify-center shrink-0">
                  <Sparkles className="w-4 h-4 text-[#38BDF8] mb-0.5" />
                  <span className="font-mono text-[11px] font-bold text-white">
                    {activeSpotlight.player.position}
                  </span>
                </div>

                <div className="min-w-0 flex-1">
                  <div className="font-display text-base font-bold text-white truncate group-hover:text-[#38BDF8] transition-colors">
                    {activeSpotlight.player.name}
                  </div>
                  <div className="text-[11px] text-[#38BDF8] truncate">
                    {activeSpotlight.clubName}
                  </div>
                  <div className="text-[10px] font-mono text-slate-400">
                    {activeSpotlight.player.nationality} ·{' '}
                    {activeSpotlight.source === 'squad' ? 'Key Star' : 'Transfer Target'}
                  </div>
                </div>
              </button>

              <div className="grid grid-cols-3 gap-2 pt-2 border-t border-[#1B2D52]/80 text-center items-center">
                <div>
                  <div className="text-[9px] font-mono uppercase text-slate-400">AGE</div>
                  <div className="font-mono text-sm font-bold text-white tabular-nums">
                    {activeSpotlight.player.age}
                  </div>
                </div>

                <div className="flex justify-center">
                  <div className="w-11 h-11 rounded-full bg-[#060B16] border-2 border-[#0088FF] shadow-[0_0_12px_rgba(0,136,255,0.4)] flex items-center justify-center font-mono text-base font-bold text-white tabular-nums">
                    {activeSpotlight.player.rating}
                  </div>
                </div>

                <div>
                  <div className="text-[9px] font-mono uppercase text-slate-400">POS</div>
                  <div className="font-mono text-sm font-bold text-[#FF5733]">
                    {activeSpotlight.player.position}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* INBOX MESSAGE READER MODAL (Keeps Transfer Offer Accept/Reject Accessible) */}
      {openMsg && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Club Inbox Message"
          onClick={(e) => {
            if (e.target === e.currentTarget) setOpenMessageId(null);
          }}
          className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-2 sm:p-3 overflow-hidden"
        >
          <div className="w-full max-w-lg max-h-full flex flex-col rounded-xl border border-[#0088FF]/50 bg-[#0D1629] shadow-2xl overflow-hidden">
            <div className="px-4 py-3 border-b border-[#1B2D52] bg-[#081020] flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                <Mail className="w-4 h-4 text-[#FF5733] shrink-0" />
                <div className="min-w-0">
                  <div className="text-[11px] font-mono text-[#38BDF8] truncate">
                    {openMsg.sender} · {openMsg.dateLabel}
                  </div>
                  <h4 className="text-sm font-bold text-white truncate">{openMsg.subject}</h4>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setOpenMessageId(null)}
                aria-label="Exit message"
                className="px-2.5 py-1.5 rounded-lg border border-[#FF2800]/55 bg-[#FF2800]/15 text-[#FF7A63] hover:bg-[#FF2800]/25 text-xs font-bold flex items-center gap-1 shrink-0 transition-colors"
              >
                <X className="w-3.5 h-3.5 shrink-0" />
                <span>Exit</span>
              </button>
            </div>

            <div className="flex-1 min-h-0 overflow-y-auto modal-scroll-body p-4 space-y-4">
              <p className="text-xs sm:text-sm text-slate-200 leading-relaxed whitespace-pre-line">
                {openMsg.body}
              </p>

              {openMsg.action?.type === 'transfer_offer' && (
                <div className="rounded-lg border border-[#1B2D52] bg-[#081020] p-3 space-y-2.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300">
                      Bid from <strong className="text-white">{openMsg.action.fromClub}</strong>
                    </span>
                    <span className="font-mono font-bold text-[#38BDF8] tabular-nums">
                      {formatMoney(openMsg.action.amount)}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-400">
                    Your Club Payout ({Math.round(TRANSFER_SELLER_SHARE * 100)}% seller share):{' '}
                    <strong className="text-emerald-400">
                      +{formatMoney(Math.round(openMsg.action.amount * TRANSFER_SELLER_SHARE))}
                    </strong>
                  </div>

                  {openMsg.action.resolved ? (
                    <div className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
                      {openMsg.action.resolved === 'accepted' ? (
                        <>
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          Offer accepted — 50% transfer share added to treasury.
                        </>
                      ) : (
                        <>
                          <XCircle className="w-4 h-4 text-slate-400" />
                          Offer declined — player stays at {userClub.name}.
                        </>
                      )}
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => onResolveOffer(openMsg.id, true)}
                        className="px-3.5 py-2 text-xs font-bold rounded-lg bg-[#0088FF] hover:bg-[#1A9BFF] text-white transition-colors"
                      >
                        Accept (+{formatMoney(Math.round(openMsg.action.amount * TRANSFER_SELLER_SHARE))})
                      </button>
                      <button
                        type="button"
                        onClick={() => onResolveOffer(openMsg.id, false)}
                        className="px-3.5 py-2 text-xs font-semibold rounded-lg border border-[#1B2D52] text-slate-200 hover:bg-[#1B2D52] transition-colors"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Sticky Inbox Footer */}
            <div className="px-4 py-2.5 border-t border-[#1B2D52] bg-[#081020] flex items-center justify-between shrink-0">
              <span className="text-[11px] font-mono text-slate-400">
                {career.inbox.length} total messages
              </span>
              <button
                type="button"
                onClick={() => setOpenMessageId(null)}
                className="px-3.5 py-1.5 rounded-lg bg-[#1B2D52] hover:bg-[#0088FF] text-xs font-semibold text-white transition-colors"
              >
                Exit
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
});
OverviewHub.displayName = 'OverviewHub';
