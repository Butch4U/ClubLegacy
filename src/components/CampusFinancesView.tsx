import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowUpCircle,
  Award,
  Building2,
  Car,
  Check,
  CheckCircle2,
  Clock,
  Crown,
  FastForward,
  Flame,
  GraduationCap,
  Handshake,
  HeartPulse,
  Landmark,
  Lock,
  Palette,
  Pencil,
  PlayCircle,
  Shirt,
  ShoppingBag,
  Sparkles,
  Target,
  Ticket,
  TrendingUp,
  Trophy,
  Users,
  Utensils,
  Wrench,
} from 'lucide-react';
import { formatMoney } from '../data/assets';
import {
  FACILITY_BLUEPRINTS,
  MAX_FACILITY_LEVEL,
  calculateDailyClubIncome,
  formatDurationHours,
  formatRemainingCountdown,
  getFacilityCondition,
  getFacilityLevel,
  getFacilityMaintenanceCost,
  getFacilityUpgradeCost,
  getUpgradeDurationHours,
  getVideosNeededForUpgrade,
} from '../data/campusConfig';
import {
  CLUB_AMBITIONS,
  EvaluatedSponsorOffer,
  GOAT_STADIUM_SPONSORS,
  GoatStadiumSponsorOffer,
  evaluateSponsorOffersForClub,
  getAmbitionById,
} from '../data/clubExtras';
import {
  calculateMatchdayEconomics,
  getClubAverageRating,
  previewTicketPriceMatrix,
  sortLeagueTable,
} from '../data/clubGenerator';
import { resolveClubKits } from '../data/kitCatalog';
import {
  CareerState,
  Club,
  ClubAmbitionId,
  FacilityKey,
  FinancialEntry,
} from '../types/game';
import { validateCleanText } from '../utils/contentFilter';
import { ClubCrest } from './ClubCrest';
import { ClubGroundsMap, VisualGroundZoneKey } from './ClubGroundsMap';
import { HelpTip } from './HelpTip';
import { KitPreview } from './KitPreview';
import { SponsorLogo } from './SponsorLogo';

interface CampusFinancesViewProps {
  career: CareerState;
  club: Club;
  financialHistory: FinancialEntry[];
  videoCashRemaining: number;
  nowMs: number;
  userGoatRank?: {
    rank: number;
    isTop10: boolean;
    groupNumber: number;
    totalTeams: number;
  };
  onOpenCashVideo: () => void;
  onOpenLogoMaker?: () => void;
  onOpenKitDesigner?: () => void;
  onStartFacilityUpgradeCash: (key: FacilityKey) => void;
  onStartFacilityUpgradeVideo: (key: FacilityKey) => void;
  onSpeedUpFacilityVideo: (key: FacilityKey) => void;
  onMaintainFacilityCash: (key: FacilityKey) => void;
  onMaintainFacilityVideo: (key: FacilityKey) => void;
  onUpdateTicketPrice: (price: number) => void;
  onUpdateClubIdentity: (stadiumName: string, fanbaseName: string) => void;
  onSelectSponsor: (offer: EvaluatedSponsorOffer) => void;
  onSelectStadiumSponsor?: (offer: GoatStadiumSponsorOffer) => void;
  onSelectAmbition: (ambitionId: ClubAmbitionId) => void;
  onClaimAmbitionReward: () => void;
}

const ICON_MAP: Record<FacilityKey, React.FC<{ className?: string }>> = {
  stadiumLevel: Landmark,
  trainingLevel: Building2,
  academyLevel: GraduationCap,
  medicalLevel: HeartPulse,
  parkingLevel: Car,
  foodCourtLevel: Utensils,
  merchStoreLevel: ShoppingBag,
  museumLevel: Trophy,
};

const TICKET_PRESETS = [
  { label: 'Fan Friendly', price: 20 },
  { label: 'Balanced', price: 32 },
  { label: 'Matchday', price: 48 },
  { label: 'Premium', price: 65 },
];

export const CampusFinancesView: React.FC<CampusFinancesViewProps> = ({
  career,
  club,
  financialHistory,
  videoCashRemaining,
  nowMs,
  userGoatRank,
  onOpenCashVideo,
  onOpenLogoMaker,
  onOpenKitDesigner,
  onStartFacilityUpgradeCash,
  onStartFacilityUpgradeVideo,
  onSpeedUpFacilityVideo,
  onMaintainFacilityCash,
  onMaintainFacilityVideo,
  onUpdateTicketPrice,
  onUpdateClubIdentity,
  onSelectSponsor,
  onSelectStadiumSponsor,
  onSelectAmbition,
  onClaimAmbitionReward,
}) => {
  const weeklyWages = club.squad.reduce((s, p) => s + p.wage, 0);
  const [selectedZone, setSelectedZone] = useState<VisualGroundZoneKey>('stadiumLevel');

  const [stadiumDraft, setStadiumDraft] = useState(club.stadiumName);
  const [fanbaseDraft, setFanbaseDraft] = useState(club.fanbaseName ?? 'Club Faithful');
  const [identityError, setIdentityError] = useState<string | null>(null);

  useEffect(() => {
    setStadiumDraft(club.stadiumName);
    setFanbaseDraft(club.fanbaseName ?? 'Club Faithful');
    setIdentityError(null);
  }, [club.stadiumName, club.fanbaseName]);

  const identityDirty =
    stadiumDraft.trim() !== club.stadiumName ||
    fanbaseDraft.trim() !== (club.fanbaseName ?? 'Club Faithful');

  const leaguePos = useMemo(() => {
    const table = sortLeagueTable(career.clubs);
    return Math.max(1, table.findIndex((c) => c.id === club.id) + 1);
  }, [career.clubs, club.id]);

  const clubOvr = useMemo(() => getClubAverageRating(club), [club]);
  const trophiesCount = career.trophyCabinet?.length ?? 0;

  const economics = useMemo(
    () => calculateMatchdayEconomics(club, leaguePos, trophiesCount),
    [club, leaguePos, trophiesCount]
  );

  const dailyClubIncome = useMemo(
    () => calculateDailyClubIncome(club, trophiesCount),
    [club, trophiesCount]
  );

  const ticketMatrix = useMemo(
    () => previewTicketPriceMatrix(club, leaguePos, trophiesCount),
    [club, leaguePos, trophiesCount]
  );

  const evaluatedSponsors = useMemo(
    () => evaluateSponsorOffersForClub(club, clubOvr, leaguePos),
    [club, clubOvr, leaguePos]
  );

  const clubKits = useMemo(() => resolveClubKits(club), [club]);

  const activeAmbition = getAmbitionById(club.ambitionId);
  const ambitionTasks = useMemo(
    () => activeAmbition.evaluate(career, club, leaguePos),
    [activeAmbition, career, club, leaguePos]
  );
  const allAmbitionDone = ambitionTasks.every((t) => t.done);
  const ambitionClaimedThisSeason = club.ambitionClaimedSeason === career.season;

  const selectedMeta =
    FACILITY_BLUEPRINTS.find((m) => m.key === selectedZone) ?? FACILITY_BLUEPRINTS[0];
  const SelectedIcon = ICON_MAP[selectedMeta.key];
  const selectedLevel = getFacilityLevel(club, selectedMeta.key);
  const selectedCondition = getFacilityCondition(club, selectedMeta.key);
  const upgradeDiscountPct = Math.min(50, Math.max(0, career.campusUpgradeDiscountPct ?? 0));
  const selectedIsMax = selectedLevel >= MAX_FACILITY_LEVEL;
  const selectedRawUpgradeCost = getFacilityUpgradeCost(selectedMeta.key, selectedLevel);
  const selectedUpgradeCost = Math.round(selectedRawUpgradeCost * (1 - upgradeDiscountPct / 100));
  const selectedDurationH = getUpgradeDurationHours(selectedLevel);
  const selectedVideosNeeded = getVideosNeededForUpgrade(selectedLevel);
  const selectedVideoCredits = club.facilityVideoCredits?.[selectedMeta.key] ?? 0;
  const selectedMaintCost = getFacilityMaintenanceCost(
    selectedMeta.key,
    selectedLevel,
    selectedCondition
  );
  const selectedJob = club.facilityUpgrades?.[selectedMeta.key];
  const selectedRemainingMs = selectedJob
    ? Math.max(0, Date.parse(selectedJob.completesAt) - nowMs)
    : 0;
  const selectedJobTotalMs = selectedJob
    ? Math.max(1, Date.parse(selectedJob.completesAt) - Date.parse(selectedJob.startedAt))
    : 1;
  const selectedJobPct = selectedJob
    ? Math.min(100, Math.max(2, Math.round(((selectedJobTotalMs - selectedRemainingMs) / selectedJobTotalMs) * 100)))
    : 0;

  return (
    <div className="space-y-5">
      {/* Compact Treasury + Sponsor Video Cash Strip */}
      <section className="rounded-xl border border-[#1B2D52] bg-[#0D1629] p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="shrink-0 rounded-xl border border-[#0088FF]/45 bg-[#060B16] p-1.5 shadow-md shadow-[#0088FF]/15">
            <ClubCrest crest={club.crest} size={52} />
          </div>
          <div className="min-w-0">
            <p className="text-xs font-mono text-[#38BDF8] truncate">
              {club.name} · {club.stadiumName}
              {club.activeStadiumSponsor ? ` · ${club.activeStadiumSponsor.name}` : ''}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-white leading-tight">
              Club Facilities &amp; Finance
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-5">
          <div>
            <div className="text-[11px] text-slate-400">Club Treasury</div>
            <div
              className={`font-mono text-lg font-bold tabular-nums ${
                club.budget < 0 ? 'text-[#FF2800]' : 'text-[#38BDF8]'
              }`}
            >
              {formatMoney(club.budget)}
            </div>
          </div>

          <div>
            <div className="text-[11px] text-slate-400">Daily Club Income</div>
            <div className="font-mono text-lg font-bold text-emerald-400 tabular-nums">
              +{formatMoney(dailyClubIncome)}/day
            </div>
          </div>

          <div>
            <div className="text-[11px] text-slate-400">Matchday Wages</div>
            <div className="font-mono text-lg font-semibold text-slate-100 tabular-nums">
              {formatMoney(weeklyWages)}
            </div>
          </div>

          <button
            type="button"
            disabled={videoCashRemaining <= 0}
            onClick={onOpenCashVideo}
            className="px-3.5 py-2 rounded-lg bg-[#FF2800] text-white font-semibold text-xs hover:bg-[#E02300] disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shadow-md shadow-[#FF2800]/20"
          >
            <PlayCircle className="w-4 h-4 shrink-0" />
            <span>
              {videoCashRemaining > 0
                ? `Watch Video · +€650K (${videoCashRemaining} left)`
                : 'Daily Video Cash Claimed'}
            </span>
          </button>
        </div>
      </section>

      {/* Interactive Campus Map + Selected Building Inspector */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
        <div className="xl:col-span-8">
          <ClubGroundsMap
            club={club}
            selectedZone={selectedZone}
            onSelectZone={setSelectedZone}
            attendancePct={economics.fillPercent}
            nowMs={nowMs}
          />
        </div>

        {/* Selected Building Inspector: Financial Yield + Individual Maintenance + Cash/Video Timed Upgrade */}
        <aside className="xl:col-span-4 rounded-xl border border-[#1B2D52] bg-[#0D1629] p-4 flex flex-col justify-between gap-3.5">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2 border-b border-[#1B2D52] pb-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <div className="w-9 h-9 rounded-lg bg-[#0088FF]/15 border border-[#0088FF]/40 flex items-center justify-center shrink-0">
                  <SelectedIcon className="w-5 h-5 text-[#38BDF8]" />
                </div>
                <div className="min-w-0">
                  <div className="text-[11px] font-mono text-[#38BDF8]">Selected Building</div>
                  <h3 className="text-base font-bold text-white leading-tight truncate">
                    {selectedMeta.title}
                  </h3>
                </div>
              </div>
              <span className="font-mono text-xs font-bold text-[#FF2800] tabular-nums shrink-0">
                Lv.{selectedLevel}/{MAX_FACILITY_LEVEL}
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">{selectedMeta.description}</p>

            {/* Financial Value Box */}
            <div className="rounded-lg bg-[#070D1B] border border-[#1B2D52] p-3 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Financial Return (at 100% cond.)</span>
                <span className="font-mono text-[#38BDF8]">Lv.{selectedLevel}</span>
              </div>
              <div className="text-xs font-mono font-semibold text-[#38BDF8]">
                {selectedMeta.financialValueAtLevel(selectedLevel)}
              </div>
              <div className="text-[11px] text-slate-300">
                {selectedMeta.perkAtLevel(selectedLevel)}
              </div>
              {!selectedIsMax && (
                <div className="text-[11px] text-slate-400 pt-1.5 border-t border-[#1B2D52]">
                  Next Tier (Lv.{selectedLevel + 1}):{' '}
                  <span className="text-white font-mono">
                    {selectedMeta.financialValueAtLevel(selectedLevel + 1)}
                  </span>
                </div>
              )}
            </div>

            {/* 10-Level Bar */}
            <div className="grid grid-cols-10 gap-1">
              {Array.from({ length: MAX_FACILITY_LEVEL }).map((_, idx) => (
                <div
                  key={idx}
                  className={`h-1.5 rounded-full ${
                    idx + 1 <= selectedLevel ? 'bg-[#0088FF]' : 'bg-slate-800'
                  }`}
                />
              ))}
            </div>

            {/* INDIVIDUAL BUILDING MAINTENANCE PANEL (Not all at once!) */}
            <div
              className={`rounded-lg border p-3 space-y-2 ${
                selectedCondition < 100
                  ? 'border-[#FF2800]/55 bg-[#FF2800]/10'
                  : 'border-[#1B2D52] bg-[#070D1B]'
              }`}
            >
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-white flex items-center gap-1.5">
                  <Wrench
                    className={`w-3.5 h-3.5 ${
                      selectedCondition < 100 ? 'text-[#FF2800]' : 'text-[#38BDF8]'
                    }`}
                  />
                  Building Condition
                </span>
                <span
                  className={`font-mono font-bold tabular-nums ${
                    selectedCondition === 100
                      ? 'text-[#38BDF8]'
                      : selectedCondition >= 75
                      ? 'text-amber-300'
                      : 'text-[#FF2800]'
                  }`}
                >
                  {selectedCondition}% / 100%
                </span>
              </div>

              <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden">
                <div
                  className={`h-full transition-all ${
                    selectedCondition === 100
                      ? 'bg-[#0088FF]'
                      : selectedCondition >= 75
                      ? 'bg-amber-400'
                      : 'bg-[#FF2800]'
                  }`}
                  style={{ width: `${selectedCondition}%` }}
                />
              </div>

              {selectedCondition < 100 ? (
                <div className="space-y-1.5 pt-0.5">
                  <p className="text-[11px] text-slate-300">
                    Maintain this building individually to 100% for full revenue &amp; output.
                  </p>
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={club.budget < selectedMaintCost}
                      onClick={() => onMaintainFacilityCash(selectedMeta.key)}
                      className="py-1.5 px-2 rounded-md bg-[#0088FF] text-white font-semibold text-[11px] hover:bg-[#009DFF] disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                    >
                      Repair · {formatMoney(selectedMaintCost)}
                    </button>
                    <button
                      type="button"
                      onClick={() => onMaintainFacilityVideo(selectedMeta.key)}
                      className="py-1.5 px-2 rounded-md bg-[#FF2800] text-white font-semibold text-[11px] hover:bg-[#E02300] transition-colors inline-flex items-center justify-center gap-1 whitespace-nowrap"
                    >
                      <PlayCircle className="w-3.5 h-3.5 shrink-0" />
                      Video 100%
                    </button>
                  </div>
                </div>
              ) : (
                <div className="text-[11px] font-mono text-[#38BDF8] flex items-center gap-1">
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  Optimal 100% condition · Full financial output active
                </div>
              )}
            </div>
          </div>

          {/* TIMED UPGRADE CONTROLS (Cash OR Video · 2h to 4d, 24h from Lv.5+) */}
          <div className="space-y-2 border-t border-[#1B2D52] pt-3">
            {selectedJob ? (
              <div className="rounded-lg border border-[#0088FF]/50 bg-[#0088FF]/10 p-3 space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-white flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#38BDF8]" />
                    Upgrading to Lv.{selectedJob.targetLevel}
                  </span>
                  <span className="font-mono font-bold text-[#38BDF8] tabular-nums">
                    {formatRemainingCountdown(selectedRemainingMs)}
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-[#070D1B] overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#0088FF] to-[#FF2800] transition-all"
                    style={{ width: `${selectedJobPct}%` }}
                  />
                </div>
                <button
                  type="button"
                  onClick={() => onSpeedUpFacilityVideo(selectedMeta.key)}
                  className="w-full py-2 px-3 rounded-lg bg-[#FF2800] text-white font-semibold text-xs hover:bg-[#E02300] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <FastForward className="w-3.5 h-3.5" />
                  Watch Video · Speed Up -6h
                </button>
              </div>
            ) : selectedIsMax ? (
              <div className="py-2.5 px-3 rounded-lg bg-[#0088FF]/15 border border-[#0088FF]/40 text-xs font-mono text-[#38BDF8] text-center">
                Maximum Facility Level Reached (Lv.{MAX_FACILITY_LEVEL}/{MAX_FACILITY_LEVEL})
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                  <span>Build Time (Lv.{selectedLevel} → {selectedLevel + 1})</span>
                  <span className="text-white font-semibold">
                    {formatDurationHours(selectedDurationH)}
                    {selectedLevel >= 5 ? ' (24h+ tier)' : ''}
                  </span>
                </div>

                {upgradeDiscountPct > 0 && (
                  <div className="flex items-center justify-between text-[11px] font-mono rounded-md bg-amber-500/10 border border-amber-400/35 px-2.5 py-1 text-amber-300">
                    <span>GOAT Top-3 Discount</span>
                    <span className="font-bold">
                      -{upgradeDiscountPct}% ({formatMoney(selectedRawUpgradeCost)} → {formatMoney(selectedUpgradeCost)})
                    </span>
                  </div>
                )}

                <button
                  type="button"
                  disabled={club.budget < selectedUpgradeCost}
                  onClick={() => onStartFacilityUpgradeCash(selectedMeta.key)}
                  className="w-full py-2.5 px-4 rounded-lg bg-[#0088FF] text-white font-semibold text-xs hover:bg-[#009DFF] disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <ArrowUpCircle className="w-4 h-4 shrink-0" />
                  Upgrade with Cash · {formatMoney(selectedUpgradeCost)}
                </button>

                <button
                  type="button"
                  onClick={() => onStartFacilityUpgradeVideo(selectedMeta.key)}
                  className="w-full py-2 px-4 rounded-lg border border-[#FF2800]/60 bg-[#FF2800]/15 text-white font-semibold text-xs hover:bg-[#FF2800] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                >
                  <PlayCircle className="w-4 h-4 shrink-0" />
                  {selectedVideosNeeded > 1
                    ? `Free Video Upgrade (${selectedVideoCredits}/${selectedVideosNeeded} Videos)`
                    : 'Free Upgrade · Watch Video'}
                </button>
              </div>
            )}
          </div>
        </aside>
      </section>

      {/* Ticket Pricing Intelligence, Stadium Fill & Home Win Boost */}
      <section className="rounded-xl border border-[#1B2D52] bg-[#0D1629] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1B2D52] pb-3">
          <div>
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Ticket className="w-4 h-4 text-[#38BDF8]" />
              <span>Matchday Ticket Pricing, Stadium Fill &amp; Campus Revenue</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              A fuller stadium gives your team a stronger <strong className="text-white">Home Win-Chance Boost</strong>. Higher league position, squad OVR, and Top-10 GOAT Stadium Sponsors let you charge higher ticket prices without losing fans.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 text-xs font-mono text-slate-300 tabular-nums">
            <span className="px-2.5 py-1 rounded-md bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-bold inline-flex items-center gap-1">
              <Flame className="w-3.5 h-3.5" />
              Home Win Boost +{economics.homeWinBonusPct.toFixed(1)}%
            </span>
            <span className="inline-flex items-center gap-1">
              Fanbase <strong className="text-[#38BDF8]">{economics.fanCount.toLocaleString()}</strong>
              <HelpTip
                title="Tickets, Fans & Home Advantage"
                text="Lower or fair ticket prices attract fuller home crowds, directly increasing your Home Win-Chance Boost and stadium atmosphere during live matches. Expanding your Stadium, Parking, Merch Store, Food Court, and Museum multiplies both fan growth and matchday revenue."
                align="right"
              />
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between">
              <label htmlFor="ticket-price-slider" className="text-xs font-medium text-slate-300 inline-flex items-center gap-1.5">
                <span>Match Ticket Price</span>
                <HelpTip
                  title="Optimal Ticket Pricing"
                  text="Watch the Fair Value indicator below the slider. Pricing near or below Fair Value keeps stands packed for maximum home advantage; pricing high raises per-seat revenue but lowers attendance."
                />
              </label>
              <div className="flex items-center gap-2 font-mono text-sm tabular-nums">
                <span className="text-white font-bold">€{economics.ticketPrice}</span>
                <span className="text-slate-600">·</span>
                <span
                  className={`text-xs font-semibold ${
                    economics.priceSentiment === 'Fan Friendly'
                      ? 'text-[#38BDF8]'
                      : economics.priceSentiment === 'Balanced'
                      ? 'text-sky-300'
                      : economics.priceSentiment === 'Premium'
                      ? 'text-amber-400'
                      : 'text-[#FF2800]'
                  }`}
                >
                  {economics.priceSentiment}
                </span>
              </div>
            </div>

            <input
              id="ticket-price-slider"
              type="range"
              min={15}
              max={economics.maxTicketPrice}
              step={1}
              value={economics.ticketPrice}
              onChange={(e) => onUpdateTicketPrice(Number(e.target.value))}
              className="w-full accent-[#0088FF] cursor-pointer"
            />

            <div className="flex items-center justify-between text-[11px] font-mono text-slate-400 tabular-nums">
              <span>€15 (Max Crowd)</span>
              <span className="text-[#38BDF8]">Team Fair Value ~€{economics.fairPrice}</span>
              <span>
                €{economics.maxTicketPrice}
                {club.activeStadiumSponsor ? ' (GOAT VIP)' : ' (VIP)'}
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5 pt-1">
              {TICKET_PRESETS.map((preset) => (
                <button
                  key={preset.price}
                  type="button"
                  onClick={() => onUpdateTicketPrice(preset.price)}
                  className={`py-1.5 px-2 rounded-md border text-[11px] font-medium transition-colors whitespace-nowrap ${
                    economics.ticketPrice === preset.price
                      ? 'border-[#0088FF] bg-[#0088FF]/20 text-white font-semibold'
                      : 'border-[#1B2D52] bg-[#070D1B] text-slate-300 hover:border-[#0088FF]/50'
                  }`}
                >
                  €{preset.price} · {preset.label.split(' ')[0]}
                </button>
              ))}
            </div>

            {/* Club Performance Pricing Power Note */}
            <div className="rounded-lg border border-[#1B2D52] bg-[#070D1B] p-3 text-[11px] text-slate-300 space-y-1">
              <div className="flex items-center justify-between font-mono text-[#38BDF8]">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <TrendingUp className="w-3.5 h-3.5" />
                  Pricing Power
                </span>
                <span>
                  Rank #{leaguePos} · OVR {clubOvr}
                </span>
              </div>
              <p className="text-slate-400 leading-relaxed">
                {club.activeStadiumSponsor
                  ? `${club.activeStadiumSponsor.name} raises your VIP ticket ceiling to €${economics.maxTicketPrice} and lifts fan fair price by +€${club.activeStadiumSponsor.ticketPriceBonusEur}.`
                  : `Climb the league table, raise OVR, or reach Top 10 in the GOAT League to unlock a Special Stadium Sponsor and charge up to €105/ticket.`}
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <div className="rounded-lg border border-[#1B2D52] bg-[#070D1B] p-3">
                <div className="text-[11px] text-slate-400">Est. Crowd &amp; Fill</div>
                <div className="font-mono text-base font-bold text-white mt-0.5 tabular-nums">
                  {economics.fillPercent}%
                </div>
                <div className="text-[11px] font-mono text-[#38BDF8] tabular-nums">
                  {economics.expectedAttendance.toLocaleString()} / {economics.stadiumCapacity.toLocaleString()}
                </div>
              </div>

              <div className="rounded-lg border border-[#1B2D52] bg-[#070D1B] p-3">
                <div className="text-[11px] text-slate-400">Gate &amp; Parking</div>
                <div className="font-mono text-base font-bold text-white mt-0.5 tabular-nums">
                  {formatMoney(economics.ticketIncome + economics.parkingIncome)}
                </div>
                <div className="text-[11px] text-slate-400 tabular-nums">
                  Park {formatMoney(economics.parkingIncome)}
                </div>
              </div>

              <div className="rounded-lg border border-[#1B2D52] bg-[#070D1B] p-3">
                <div className="text-[11px] text-slate-400">Museum, Food &amp; Merch</div>
                <div className="font-mono text-base font-bold text-[#FF2800] mt-0.5 tabular-nums">
                  {formatMoney(
                    economics.museumIncome + economics.foodCourtIncome + economics.merchIncome
                  )}
                </div>
                <div className="text-[10px] text-slate-400 tabular-nums">
                  Museum {formatMoney(economics.museumIncome)} · Merch {formatMoney(economics.merchIncome)}
                </div>
              </div>

              <div className="rounded-lg border border-[#0088FF]/45 bg-[#0088FF]/12 p-3">
                <div className="text-[11px] text-[#38BDF8]">Total Home Match</div>
                <div className="font-mono text-base font-bold text-white mt-0.5 tabular-nums">
                  {formatMoney(economics.totalHomeMatchIncome)}
                </div>
                <div className="text-[10px] text-sky-200/80">
                  {economics.stadiumSponsorIncome > 0
                    ? `Incl. ${formatMoney(economics.stadiumSponsorIncome)} GOAT Arena`
                    : 'Gate + Park + Food + Merch + Museum'}
                </div>
              </div>
            </div>

            {/* Interactive Stadium Fill & Win-Chance Forecast Table */}
            <div className="rounded-lg border border-[#1B2D52] bg-[#070D1B] overflow-hidden">
              <div className="px-3 py-2 border-b border-[#1B2D52] flex items-center justify-between text-[11px]">
                <span className="font-semibold text-white">
                  Ticket Price vs. Stadium Fill &amp; Home Win Chance (Click any tier to apply)
                </span>
                <span className="font-mono text-slate-400">More Fans = Higher Win Edge</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-[11px]">
                  <thead className="bg-[#0B1325] text-slate-400 font-mono">
                    <tr>
                      <th className="py-1.5 px-2.5 text-left">Price</th>
                      <th className="py-1.5 px-2.5 text-left">Stadium Fill</th>
                      <th className="py-1.5 px-2.5 text-right">Crowd</th>
                      <th className="py-1.5 px-2.5 text-right">Home Rev.</th>
                      <th className="py-1.5 px-2.5 text-right">Win Boost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1B2D52]/60">
                    {ticketMatrix.map((row) => {
                      const isCurrent = Math.abs(row.price - economics.ticketPrice) <= 2;
                      return (
                        <tr
                          key={row.price}
                          onClick={() => onUpdateTicketPrice(row.price)}
                          className={`cursor-pointer transition-colors ${
                            isCurrent
                              ? 'bg-[#0088FF]/20 text-white font-semibold'
                              : 'hover:bg-[#12203A]/70 text-slate-300'
                          }`}
                        >
                          <td className="py-1.5 px-2.5 font-mono font-bold text-white tabular-nums">
                            €{row.price}
                          </td>
                          <td className="py-1.5 px-2.5">
                            <div className="flex items-center gap-2 min-w-[100px]">
                              <div className="flex-1 h-1.5 rounded-full bg-slate-800 overflow-hidden">
                                <div
                                  className={`h-full ${
                                    row.fillPercent >= 85
                                      ? 'bg-emerald-400'
                                      : row.fillPercent >= 65
                                      ? 'bg-[#0088FF]'
                                      : 'bg-[#FF2800]'
                                  }`}
                                  style={{ width: `${row.fillPercent}%` }}
                                />
                              </div>
                              <span className="font-mono tabular-nums w-8 text-right">
                                {row.fillPercent}%
                              </span>
                            </div>
                          </td>
                          <td className="py-1.5 px-2.5 text-right font-mono tabular-nums">
                            {row.expectedAttendance.toLocaleString()}
                          </td>
                          <td className="py-1.5 px-2.5 text-right font-mono text-[#38BDF8] tabular-nums">
                            {formatMoney(row.totalHomeMatchIncome)}
                          </td>
                          <td className="py-1.5 px-2.5 text-right font-mono font-bold text-emerald-400 tabular-nums">
                            +{row.homeWinBonusPct.toFixed(1)}%
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* All 8 Individual Campus Building Cards (Including Club Museum) */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
        {FACILITY_BLUEPRINTS.map((fac) => {
          const Icon = ICON_MAP[fac.key];
          const level = getFacilityLevel(club, fac.key);
          const cond = getFacilityCondition(club, fac.key);
          const isMax = level >= MAX_FACILITY_LEVEL;
          const rawUpgradeCost = getFacilityUpgradeCost(fac.key, level);
          const upgradeCost = Math.round(rawUpgradeCost * (1 - upgradeDiscountPct / 100));
          const durationH = getUpgradeDurationHours(level);
          const maintCost = getFacilityMaintenanceCost(fac.key, level, cond);
          const job = club.facilityUpgrades?.[fac.key];
          const remMs = job ? Math.max(0, Date.parse(job.completesAt) - nowMs) : 0;
          const isSelectedOnMap = selectedZone === fac.key;

          return (
            <div
              key={fac.key}
              onClick={() => setSelectedZone(fac.key)}
              className={`rounded-xl border p-4 flex flex-col justify-between gap-3 transition-colors cursor-pointer ${
                isSelectedOnMap
                  ? 'border-[#0088FF] bg-[#101E38]'
                  : 'border-[#1B2D52] bg-[#0D1629] hover:border-[#0088FF]/50'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Icon className="w-4 h-4 text-[#38BDF8] shrink-0" />
                    <h3 className="text-sm font-semibold text-white truncate">{fac.title}</h3>
                  </div>
                  <span className="font-mono text-xs font-bold text-[#38BDF8] tabular-nums shrink-0">
                    Lv.{level}/{MAX_FACILITY_LEVEL}
                  </span>
                </div>

                <div className="text-[11px] font-mono text-sky-300">
                  {fac.financialValueAtLevel(level)}
                </div>

                {/* Condition row */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-slate-400">Condition</span>
                    <span
                      className={
                        cond === 100 ? 'text-[#38BDF8]' : cond >= 75 ? 'text-amber-300' : 'text-[#FF2800] font-bold'
                      }
                    >
                      {cond}%
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-slate-900 overflow-hidden">
                    <div
                      className={`h-full ${
                        cond === 100 ? 'bg-[#0088FF]' : cond >= 75 ? 'bg-amber-400' : 'bg-[#FF2800]'
                      }`}
                      style={{ width: `${cond}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="border-t border-[#1B2D52] pt-2.5 space-y-1.5">
                {/* Individual building maintenance buttons */}
                {cond < 100 && (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={club.budget < maintCost}
                      onClick={(e) => {
                        e.stopPropagation();
                        onMaintainFacilityCash(fac.key);
                      }}
                      className="py-1 px-2 text-[11px] font-semibold rounded-md border border-[#1B2D52] bg-[#070D1B] text-slate-200 hover:border-[#0088FF] disabled:opacity-40 whitespace-nowrap"
                    >
                      Fix {formatMoney(maintCost)}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onMaintainFacilityVideo(fac.key);
                      }}
                      className="py-1 px-2 text-[11px] font-semibold rounded-md bg-[#FF2800]/20 border border-[#FF2800]/60 text-white hover:bg-[#FF2800] transition-colors inline-flex items-center justify-center gap-1 whitespace-nowrap"
                    >
                      <PlayCircle className="w-3 h-3" />
                      100% Vid
                    </button>
                  </div>
                )}

                {/* Upgrade / Timer row */}
                {job ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSpeedUpFacilityVideo(fac.key);
                    }}
                    className="w-full py-1.5 px-2.5 text-[11px] font-semibold rounded-md bg-[#0088FF]/20 border border-[#0088FF] text-[#38BDF8] hover:bg-[#0088FF] hover:text-white transition-colors flex items-center justify-between gap-1"
                  >
                    <span className="flex items-center gap-1 font-mono tabular-nums">
                      <Clock className="w-3 h-3" />
                      {formatRemainingCountdown(remMs)}
                    </span>
                    <span>-6h Video</span>
                  </button>
                ) : isMax ? (
                  <div className="text-[11px] font-mono text-[#38BDF8] text-center py-1">Max Tier</div>
                ) : (
                  <div className="grid grid-cols-2 gap-1.5">
                    <button
                      type="button"
                      disabled={club.budget < upgradeCost}
                      onClick={(e) => {
                        e.stopPropagation();
                        onStartFacilityUpgradeCash(fac.key);
                      }}
                      className="py-1.5 px-2 text-[11px] font-semibold rounded-md bg-[#0088FF] text-white hover:bg-[#009DFF] disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                    >
                      {formatMoney(upgradeCost)} · {formatDurationHours(durationH)}
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onStartFacilityUpgradeVideo(fac.key);
                      }}
                      className="py-1.5 px-2 text-[11px] font-semibold rounded-md bg-[#FF2800] text-white hover:bg-[#E02300] transition-colors inline-flex items-center justify-center gap-1 whitespace-nowrap"
                    >
                      <PlayCircle className="w-3 h-3" />
                      Video Up
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </section>

      {/* Club Identity: Rename Stadium & Supporters / Fanbase */}
      <section className="rounded-xl border border-[#1B2D52] bg-[#0D1629] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Pencil className="w-4 h-4 text-[#38BDF8]" />
              <span>Stadium &amp; Supporters Identity</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Customize your home ground name and official fanbase title anytime.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5">
            {onOpenKitDesigner && (
              <button
                type="button"
                onClick={onOpenKitDesigner}
                className="px-3.5 py-2 rounded-lg border border-[#0088FF]/60 bg-[#0088FF]/15 hover:bg-[#0088FF] text-white text-xs font-bold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
              >
                <Shirt className="w-3.5 h-3.5" />
                <span>3-Kit Designer</span>
              </button>
            )}
            {onOpenLogoMaker && (
              <button
                type="button"
                onClick={onOpenLogoMaker}
                className="px-3.5 py-2 rounded-lg bg-gradient-to-r from-[#0088FF] to-[#FF2800] hover:brightness-110 text-white text-xs font-bold inline-flex items-center gap-1.5 shadow-md whitespace-nowrap"
              >
                <Palette className="w-3.5 h-3.5" />
                <span>Club Logo Maker Kit</span>
              </button>
            )}
            <span className="text-xs font-mono text-slate-400 tabular-nums">
              Fan Loyalty {club.fanLoyalty}%
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
          <div className="md:col-span-5 space-y-1.5">
            <label htmlFor="edit-stadium" className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
              <Landmark className="w-3.5 h-3.5 text-slate-400" />
              Home Stadium Name
            </label>
            <input
              id="edit-stadium"
              type="text"
              value={stadiumDraft}
              onChange={(e) => {
                setStadiumDraft(e.target.value);
                if (identityError) setIdentityError(null);
              }}
              maxLength={32}
              className="w-full h-10 px-3.5 rounded-lg bg-[#070D1B] border border-[#1B2D52] text-sm text-white focus:outline-none focus:border-[#0088FF]"
            />
          </div>

          <div className="md:col-span-5 space-y-1.5">
            <label htmlFor="edit-fanbase" className="text-xs font-medium text-slate-300 flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-slate-400" />
              Supporters / Fanbase Name
            </label>
            <input
              id="edit-fanbase"
              type="text"
              value={fanbaseDraft}
              onChange={(e) => {
                setFanbaseDraft(e.target.value);
                if (identityError) setIdentityError(null);
              }}
              maxLength={32}
              className="w-full h-10 px-3.5 rounded-lg bg-[#070D1B] border border-[#1B2D52] text-sm text-white focus:outline-none focus:border-[#0088FF]"
            />
          </div>

          <div className="md:col-span-2">
            <button
              type="button"
              disabled={!identityDirty || stadiumDraft.trim().length < 2 || fanbaseDraft.trim().length < 2}
              onClick={() => {
                const c1 = validateCleanText(stadiumDraft, 'Stadium name');
                if (!c1.ok) {
                  setIdentityError(c1.error ?? 'Prohibited language blocked.');
                  return;
                }
                const c2 = validateCleanText(fanbaseDraft, 'Fanbase name');
                if (!c2.ok) {
                  setIdentityError(c2.error ?? 'Prohibited language blocked.');
                  return;
                }
                setIdentityError(null);
                onUpdateClubIdentity(stadiumDraft.trim(), fanbaseDraft.trim());
              }}
              className="w-full h-10 px-4 rounded-lg bg-[#0088FF] text-white font-semibold text-xs hover:bg-[#009DFF] disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <Check className="w-3.5 h-3.5" />
              Save Names
            </button>
          </div>
        </div>
        {identityError && (
          <p className="text-xs text-[#FF7A63] font-medium">{identityError}</p>
        )}
      </section>

      {/* Shirt & Kit Sleeve Sponsor Contracts (Scales with Team Strength + Bespoke Logos) */}
      <section className="rounded-xl border border-[#1B2D52] bg-[#0D1629] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Handshake className="w-4 h-4 text-[#38BDF8]" />
              <span>
                {club.activeSponsor ? 'Active Shirt & Kit Sleeve Sponsor' : 'Commercial Shirt & Sleeve Sponsors'}
              </span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              {club.activeSponsor
                ? 'Your sponsor logo appears live on your club kit sleeve and pays instalments automatically.'
                : `Stronger teams unlock bigger mega-sponsors & higher payouts (Current Club OVR ${clubOvr} · League #${leaguePos}).`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {club.activeSponsor && (
              <span className="text-xs font-mono text-[#38BDF8] tabular-nums">
                {club.activeSponsor.seasonsRemaining} Cycle{club.activeSponsor.seasonsRemaining > 1 ? 's' : ''} Left
              </span>
            )}
          </div>
        </div>

        {club.activeSponsor ? (
          <div className="rounded-xl border border-[#0088FF]/45 bg-[#070D1B] p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
            <div className="flex items-center gap-4">
              <SponsorLogo
                sponsorId={club.activeSponsor.sponsorId}
                accentColor={club.activeSponsor.accentColor}
                size={60}
              />
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-slate-400">
                  <span>{club.activeSponsor.sector}</span>
                  <span>·</span>
                  <span>Signed Season {club.activeSponsor.signedSeason}</span>
                  {club.activeSponsor.tierLabel && (
                    <span className="px-1.5 py-0.5 rounded bg-[#0088FF]/20 text-[#38BDF8] font-bold text-[10px]">
                      {club.activeSponsor.tierLabel}
                    </span>
                  )}
                </div>
                <div className="font-display text-2xl font-bold text-white leading-tight">
                  {club.activeSponsor.name}
                </div>
                <div className="text-xs text-slate-300 mt-0.5">
                  {club.activeSponsor.payoutMode === 'per_round'
                    ? `${formatMoney(club.activeSponsor.instalmentAmount)} paid automatically every league round`
                    : `${formatMoney(club.activeSponsor.instalmentAmount)} lump sum paid per cycle`}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-5 shrink-0 border-t lg:border-t-0 border-[#1B2D52] pt-3 lg:pt-0">
              {/* Live Kit Sleeve Preview */}
              <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg border border-[#1B2D52] bg-[#0D1629]">
                <KitPreview
                  kit={clubKits.home}
                  crest={club.crest}
                  activeSponsor={club.activeSponsor}
                  size={56}
                  showShorts={false}
                />
                <div className="text-[10px] font-mono text-slate-400 leading-snug">
                  <div className="text-[#38BDF8] font-bold">Kit Sleeve Patch</div>
                  <div>Active on Home,</div>
                  <div>Away &amp; 3rd Kits</div>
                </div>
              </div>

              <div>
                <div className="text-xs text-slate-400">Earned So Far</div>
                <div className="font-mono text-lg font-semibold text-[#38BDF8] tabular-nums">
                  {formatMoney(club.activeSponsor.totalEarned)}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-400">Contract Total</div>
                <div className="font-mono text-lg font-semibold text-white tabular-nums">
                  {formatMoney(club.activeSponsor.totalValue)}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {evaluatedSponsors.map((offer) => (
              <div
                key={offer.id}
                className={`rounded-xl border p-4 flex flex-col justify-between gap-3.5 transition-colors ${
                  offer.unlocked
                    ? 'border-[#1B2D52] bg-[#070D1B] hover:border-[#0088FF]'
                    : 'border-slate-800/80 bg-[#070D1B]/60 opacity-75'
                }`}
              >
                <div className="space-y-3 text-center">
                  <div className="flex items-center justify-between text-[10px] font-mono">
                    <span
                      className="px-2 py-0.5 rounded font-bold"
                      style={{
                        backgroundColor: `${offer.accentColor}22`,
                        color: offer.accentColor,
                      }}
                    >
                      {offer.tierLabel}
                    </span>
                    <span className="text-slate-400">
                      {offer.unlocked ? 'Unlocked' : 'Locked'}
                    </span>
                  </div>

                  <div className="flex flex-col items-center gap-2 pt-0.5">
                    <SponsorLogo
                      sponsorId={offer.id}
                      accentColor={offer.accentColor}
                      size={52}
                    />
                    <div>
                      <div className="font-display text-lg font-bold text-white leading-tight">
                        {offer.name}
                      </div>
                      <div className="text-[11px] text-slate-400">{offer.sector}</div>
                    </div>
                  </div>

                  <div className="divide-y divide-[#1B2D52] text-xs">
                    <div className="py-1.5 flex items-center justify-between">
                      <span className="text-slate-400">Duration</span>
                      <span className="font-mono font-semibold text-[#38BDF8] tabular-nums">
                        {offer.durationSeasons} Month{offer.durationSeasons > 1 ? 's' : ''}
                      </span>
                    </div>
                    <div className="py-1.5 flex items-center justify-between">
                      <span className="text-slate-400">Payout</span>
                      <span className="font-mono font-semibold text-sky-300 tabular-nums">
                        {formatMoney(offer.scaledInstalment)}{' '}
                        {offer.payoutMode === 'per_round' ? '/ Rd' : '/ Cyc'}
                      </span>
                    </div>
                    <div className="py-1.5 flex items-center justify-between">
                      <span className="text-slate-400">Total Value</span>
                      <span className="font-mono text-sm font-bold text-white tabular-nums">
                        {formatMoney(offer.scaledTotalValue)}
                      </span>
                    </div>
                    <div className="pt-1.5 flex items-center justify-between">
                      <span className="text-slate-400">Signing Perk</span>
                      <span className="font-mono font-semibold text-[#FF2800] tabular-nums">
                        +{offer.bonusBoostShots} Boosts
                      </span>
                    </div>
                  </div>
                </div>

                {offer.unlocked ? (
                  <button
                    type="button"
                    onClick={() => onSelectSponsor(offer)}
                    className="w-full py-2 px-3 rounded-lg bg-[#0088FF] text-white font-semibold text-xs hover:bg-[#009DFF] transition-colors whitespace-nowrap"
                  >
                    Sign &amp; Add to Kit Sleeve
                  </button>
                ) : (
                  <div className="w-full py-2 px-2.5 rounded-lg border border-slate-700 bg-slate-900/80 text-[10px] font-mono text-slate-400 inline-flex items-center justify-center gap-1.5">
                    <Lock className="w-3 h-3 shrink-0" />
                    <span className="truncate">{offer.unlockHint}</span>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Top-10 GOAT League Exclusive Stadium Naming Rights Sponsor */}
      <section className="rounded-xl border-2 border-amber-400/45 bg-gradient-to-br from-[#0F1B36] via-[#0D1629] to-[#231217] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-amber-400/20 border border-amber-400/50 text-amber-300 font-mono text-[10px] font-bold uppercase tracking-wider mb-1.5">
              <Crown className="w-3 h-3" />
              Top 10 GOAT League Exclusive · Stadium Naming Sponsor
            </div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-300" />
              <span>Elite GOAT Stadium Sponsor</span>
            </h3>
            <p className="text-xs text-slate-300 mt-0.5">
              Finish inside the <strong className="text-white">Top 10 of your 100-team GOAT League</strong> to unlock a prestigious Stadium Sponsor — paying huge matchday rights and allowing higher VIP ticket prices (up to €105).
            </p>
          </div>
          {userGoatRank && (
            <div className="px-3 py-2 rounded-lg border border-[#1B2D52] bg-[#070D1B] text-right font-mono">
              <div className="text-[10px] text-slate-400 uppercase">Current GOAT Standing</div>
              <div
                className={`text-sm font-extrabold tabular-nums ${
                  userGoatRank.isTop10 ? 'text-amber-300' : 'text-[#38BDF8]'
                }`}
              >
                #{userGoatRank.rank} / {userGoatRank.totalTeams}{' '}
                {userGoatRank.isTop10 ? '· TOP 10 UNLOCKED' : '· Need Top 10'}
              </div>
            </div>
          )}
        </div>

        {club.activeStadiumSponsor ? (
          <div className="rounded-xl border border-amber-400/50 bg-[#070D1B] p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <SponsorLogo
                sponsorId={club.activeStadiumSponsor.sponsorId}
                accentColor={club.activeStadiumSponsor.accentColor}
                size={56}
              />
              <div>
                <div className="text-[11px] font-mono text-amber-300 font-bold">
                  ACTIVE GOAT STADIUM PARTNER · Signed Season {club.activeStadiumSponsor.signedSeason}
                </div>
                <div className="font-display text-xl font-bold text-white">
                  {club.activeStadiumSponsor.name}
                </div>
                <div className="text-xs text-slate-300 mt-0.5">
                  +{formatMoney(club.activeStadiumSponsor.perHomeMatchBonus)}/home match · +€
                  {club.activeStadiumSponsor.ticketPriceBonusEur} fair ticket power · Ticket ceiling €
                  {club.activeStadiumSponsor.maxTicketPriceCap}
                </div>
              </div>
            </div>
            <div className="text-xs font-mono text-emerald-300 bg-emerald-500/15 border border-emerald-500/40 px-3 py-1.5 rounded-lg whitespace-nowrap">
              Active on Stadium &amp; Tickets
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {GOAT_STADIUM_SPONSORS.map((stOffer) => {
              const unlocked = Boolean(userGoatRank?.isTop10);
              return (
                <div
                  key={stOffer.id}
                  className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                    unlocked
                      ? 'border-amber-400/50 bg-[#070D1B]'
                      : 'border-[#1B2D52] bg-[#070D1B]/70 opacity-80'
                  }`}
                >
                  <div className="flex items-start gap-3.5">
                    <SponsorLogo
                      sponsorId={stOffer.id}
                      accentColor={stOffer.accentColor}
                      size={52}
                    />
                    <div className="min-w-0">
                      <div className="text-[10px] font-mono text-amber-300 font-bold uppercase">
                        {stOffer.sector}
                      </div>
                      <div className="font-display text-lg font-bold text-white leading-tight">
                        {stOffer.name}
                      </div>
                      <p className="text-xs text-slate-400 mt-1 leading-snug">
                        {stOffer.pitchLine}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-center font-mono text-[11px] bg-[#0D1629] rounded-lg p-2.5 border border-[#1B2D52]">
                    <div>
                      <div className="text-slate-400 text-[10px]">Home Match</div>
                      <div className="text-[#38BDF8] font-bold">
                        +{formatMoney(stOffer.perHomeMatchBonus)}
                      </div>
                    </div>
                    <div>
                      <div className="text-slate-400 text-[10px]">Ticket Cap</div>
                      <div className="text-amber-300 font-bold">€{stOffer.maxTicketPriceCap}</div>
                    </div>
                    <div>
                      <div className="text-slate-400 text-[10px]">Fair Boost</div>
                      <div className="text-emerald-400 font-bold">
                        +€{stOffer.ticketPriceBonusEur}
                      </div>
                    </div>
                  </div>

                  {unlocked && onSelectStadiumSponsor ? (
                    <button
                      type="button"
                      onClick={() => onSelectStadiumSponsor(stOffer)}
                      className="w-full py-2 px-4 rounded-lg bg-gradient-to-r from-amber-500 to-[#FF2800] text-white font-bold text-xs hover:brightness-110 transition-all"
                    >
                      Sign {stOffer.stadiumTitle} ({formatMoney(stOffer.perHomeMatchBonus * 2)} Rights Bonus)
                    </button>
                  ) : (
                    <div className="w-full py-2 px-3 rounded-lg border border-slate-700 bg-slate-900/80 text-[11px] font-mono text-slate-400 inline-flex items-center justify-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>Reach Top 10 in Monthly GOAT League (100 teams) to unlock</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Club Ambition / Focus Panel */}
      <section className="rounded-xl border border-[#1B2D52] bg-[#0D1629] p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Target className="w-4 h-4 text-[#FF2800]" />
              <span>Club Focus &amp; Ambition · Season {career.season}</span>
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Choose your club’s strategic identity and complete all 3 milestones to claim bonus cash, Boost Shots, and fan loyalty.
            </p>
          </div>
          {ambitionClaimedThisSeason ? (
            <span className="text-xs font-mono text-[#38BDF8] flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4" />
              Season {career.season} Ambition Reward Claimed
            </span>
          ) : (
            <button
              type="button"
              disabled={!allAmbitionDone}
              onClick={onClaimAmbitionReward}
              className="px-4 py-2 rounded-lg bg-[#FF2800] text-white font-semibold text-xs hover:bg-[#E02300] disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Award className="w-3.5 h-3.5" />
              {allAmbitionDone
                ? `Claim ${formatMoney(activeAmbition.rewardCash)} & +${activeAmbition.rewardBoostShots} Shots`
                : 'Complete All 3 Milestones to Claim'}
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
          {CLUB_AMBITIONS.map((amb) => {
            const active = amb.id === activeAmbition.id;
            return (
              <button
                key={amb.id}
                type="button"
                disabled={ambitionClaimedThisSeason}
                onClick={() => onSelectAmbition(amb.id)}
                className={`p-3 rounded-lg border text-left transition-colors flex flex-col justify-between gap-2 disabled:opacity-60 ${
                  active
                    ? 'border-[#0088FF] bg-[#0088FF]/15'
                    : 'border-[#1B2D52] bg-[#070D1B] hover:border-[#0088FF]/50'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs font-semibold text-white">{amb.title}</span>
                    {active && <span className="text-[10px] font-mono text-[#38BDF8]">Active</span>}
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1 leading-snug">{amb.subtitle}</p>
                </div>
                <div className="text-[11px] font-mono text-[#FF2800] pt-1.5 border-t border-[#1B2D52] tabular-nums">
                  +{formatMoney(amb.rewardCash)} · +{amb.rewardBoostShots} Shots
                </div>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
          {ambitionTasks.map((task) => {
            const pct = Math.min(100, Math.round((task.current / Math.max(1, task.target)) * 100));
            return (
              <div
                key={task.label}
                className="rounded-lg border border-[#1B2D52] bg-[#070D1B] p-3.5 space-y-2"
              >
                <div className="flex items-start justify-between gap-2 text-xs">
                  <span className={task.done ? 'text-[#38BDF8] font-medium' : 'text-slate-200'}>
                    {task.label}
                  </span>
                  <span className="font-mono text-slate-400 tabular-nums shrink-0">
                    {task.current}/{task.target}
                  </span>
                </div>
                <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                  <div
                    className={`h-full transition-all ${task.done ? 'bg-[#0088FF]' : 'bg-[#FF2800]'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Financial Ledger */}
      <section className="rounded-xl border border-[#1B2D52] bg-[#0D1629] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#1B2D52] flex items-center justify-between">
          <div>
            <h3 className="text-base font-semibold text-white">Club Financial Ledger</h3>
            <p className="text-xs text-slate-400">
              Matchday ticket/food/merch/parking receipts, 50% transfer proceeds, wages, maintenance, and timed upgrades.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-400 tabular-nums">
            {financialHistory.length} transactions
          </span>
        </div>

        <div className="overflow-x-auto max-h-[280px] overflow-y-auto">
          <table className="w-full text-sm">
            <thead className="bg-[#070D1B] text-xs text-slate-400 border-b border-[#1B2D52]">
              <tr>
                <th className="py-2.5 px-4 text-left font-medium">Round</th>
                <th className="py-2.5 px-3 text-left font-medium">Category</th>
                <th className="py-2.5 px-3 text-left font-medium">Description</th>
                <th className="py-2.5 px-4 text-right font-medium">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#1B2D52]/70">
              {financialHistory.map((entry) => (
                <tr key={entry.id} className="hover:bg-[#13203A]/50">
                  <td className="py-2.5 px-4 font-mono text-xs text-slate-400 tabular-nums">
                    R{entry.round}
                  </td>
                  <td className="py-2.5 px-3 text-xs text-slate-300">{entry.category}</td>
                  <td className="py-2.5 px-3 text-slate-200">{entry.label}</td>
                  <td
                    className={`py-2.5 px-4 text-right font-mono font-semibold tabular-nums ${
                      entry.amount >= 0 ? 'text-[#38BDF8]' : 'text-[#FF2800]'
                    }`}
                  >
                    {entry.amount >= 0 ? `+${formatMoney(entry.amount)}` : formatMoney(entry.amount)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
