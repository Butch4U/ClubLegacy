import React, { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Crown,
  Flame,
  Gift,
  Globe,
  Layers,
  Play,
  ShieldCheck,
  Shirt,
  ShoppingBag,
  Sparkles,
  Star,
  UserPlus,
  X,
  Zap,
} from 'lucide-react';
import { formatMoney } from '../data/assets';
import {
  MAX_VIDEOS_PER_DAY,
  REGIONAL_ZONES,
  STORE_BOOST_PACKS,
  STORE_CASH_PACKS,
  STORE_KIT_ADDON_PACKS,
  STORE_SCOUT_PACKS,
  formatMidnightResetCountdown,
  getActiveBiMonthlyCollection,
  getActiveBiWeeklyEvent,
  getDailyVideosRemaining,
  getDailyVideosUsed,
  getRegionalZone,
} from '../data/liveOpsCatalog';
import {
  formatFixtureNextTime,
  formatKickoffCountdown,
  getNextUpcomingOfficialFixtures,
  isFixtureKickoffReached,
} from '../data/onlineScheduleEngine';
import {
  fetchLocalizedPlayPrices,
  isGooglePlayDigitalGoodsAvailable,
  LocalizedPackPrice,
  PlayProductSku,
} from '../services/playBilling';
import { detectActiveAdProvider, getAdProviderLabel } from '../services/rewardedAds';
import { CareerState, Club, RegionalZoneId } from '../types/game';

export type LiveOpsTab = 'shop' | 'events' | 'packs' | 'shortlist';

interface LaunchReadinessStatus {
  packageName: string;
  onlineMultiplayer: boolean;
  pwaReady: boolean;
  twaManifestReady: boolean;
  assetLinksConfigured: boolean;
  googlePlayBillingLive: boolean;
  paypalConfigured?: boolean;
  paypalEnv?: 'live' | 'sandbox';
  smtpConfigured: boolean;
  aiSupportLive: boolean;
}

interface LiveOpsShopModalProps {
  open: boolean;
  initialTab: LiveOpsTab;
  career: CareerState;
  club: Club;
  nowMs: number;
  onClose: () => void;
  onBuyStorePack: (packId: PlayProductSku) => Promise<void> | void;
  onClaimEventMilestone: (
    cycleKey: string,
    milestoneId: string,
    rewardCash: number,
    rewardBoosts: number,
    label: string
  ) => void;
  onOpenCollectionPackCash: () => void;
  onOpenCollectionPackVideo: () => void;
  onClaimCollectionGrandReward: () => void;
  onSignWeeklyRecommendation: (recId: string) => void;
  onChangeRegion: (regionId: RegionalZoneId) => void;
}

export const LiveOpsShopModal: React.FC<LiveOpsShopModalProps> = ({
  open,
  initialTab,
  career,
  club,
  nowMs,
  onClose,
  onBuyStorePack,
  onClaimEventMilestone,
  onOpenCollectionPackCash,
  onOpenCollectionPackVideo,
  onClaimCollectionGrandReward,
  onSignWeeklyRecommendation,
  onChangeRegion,
}) => {
  const [activeTab, setActiveTab] = useState<LiveOpsTab>(initialTab);
  const [localizedPrices, setLocalizedPrices] = useState<Record<PlayProductSku, LocalizedPackPrice> | null>(null);
  const [launchStatus, setLaunchStatus] = useState<LaunchReadinessStatus | null>(null);

  useEffect(() => {
    if (open) {
      setActiveTab(initialTab);
      void fetchLocalizedPlayPrices().then((prices) => setLocalizedPrices(prices));
      void fetch('/api/launch/status')
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data && data.ok) {
            setLaunchStatus(data as LaunchReadinessStatus);
          }
        })
        .catch(() => {});
    }
  }, [open, initialTab]);

  const videosUsed = getDailyVideosUsed(career, nowMs);
  const videosRemaining = getDailyVideosRemaining(career, nowMs);
  const midnightCountdown = formatMidnightResetCountdown(nowMs);
  const activeZone = getRegionalZone(career.regionId);
  const nextOfficialFixture = useMemo(
    () => getNextUpcomingOfficialFixtures(career)[0] ?? null,
    [career]
  );
  const playBillingBridgeReady = isGooglePlayDigitalGoodsAvailable();
  const activeAdLabel = getAdProviderLabel(detectActiveAdProvider());

  const biWeekly = useMemo(() => getActiveBiWeeklyEvent(nowMs), [nowMs]);
  const eventProgress = biWeekly.event.getProgress(career, club);
  const claimedEventIds = new Set(career.claimedEventMilestones?.[biWeekly.cycleKey] ?? []);

  const biMonthly = useMemo(() => getActiveBiMonthlyCollection(nowMs), [nowMs]);
  const ownedCardIds = new Set(career.collectedPackCards?.[biMonthly.cycleKey] ?? []);
  const allCardsOwned = ownedCardIds.size >= biMonthly.collection.cards.length;
  const grandAlreadyClaimed = Boolean(career.collectionGrandClaimed?.[biMonthly.cycleKey]);

  const weeklyPicks = career.weeklyShortlist ?? [];

  if (!open) return null;

  const tabs: { id: LiveOpsTab; label: string; icon: React.FC<{ className?: string }>; badge?: string }[] = [
    { id: 'shop', label: 'Store & Add-ons', icon: ShoppingBag, badge: '€2+' },
    { id: 'events', label: '14-Day Event', icon: Flame, badge: biWeekly.remainingLabel.split(' ')[0] },
    {
      id: 'packs',
      label: '2-Month Packs',
      icon: Layers,
      badge: `${ownedCardIds.size}/${biMonthly.collection.cards.length}`,
    },
    {
      id: 'shortlist',
      label: 'Weekly Picks',
      icon: Star,
      badge: `${weeklyPicks.length}`,
    },
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Club Legacy Store, Events, Packs & Weekly Picks"
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
    >
      <div className="w-full max-w-4xl max-h-[92vh] rounded-2xl border-2 border-[#0088FF]/60 bg-[#081020] shadow-2xl shadow-[#0088FF]/20 flex flex-col overflow-hidden my-auto">
        {/* Modal Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#1B2D52] bg-gradient-to-r from-[#0E1C3D] via-[#0B1325] to-[#230B14] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0088FF] to-[#FF2800] flex items-center justify-center text-white shadow-lg shrink-0">
              <Crown className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#38BDF8]">
                Club Legacy LiveOps &amp; Store
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight truncate">
                {activeTab === 'shop'
                  ? 'Treasury Cash Packs & Region Settings'
                  : activeTab === 'events'
                  ? biWeekly.event.title
                  : activeTab === 'packs'
                  ? biMonthly.collection.title
                  : 'Weekly Personalized Transfer Shortlist'}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="px-2.5 py-1.5 rounded-lg border border-[#1B2D52] bg-[#060B16] text-[11px] font-mono flex items-center gap-2">
              <Play className="w-3.5 h-3.5 text-[#FF5733]" />
              <span className="text-slate-300">
                Videos: <strong className="text-white">{videosUsed}/{MAX_VIDEOS_PER_DAY}</strong>
              </span>
              <span className="text-slate-500 hidden sm:inline">· Reset {midnightCountdown}</span>
            </div>

            <div className="px-2.5 py-1.5 rounded-lg border border-[#0088FF]/40 bg-[#060B16] text-[11px] font-mono text-[#38BDF8] font-bold tabular-nums">
              {formatMoney(club.budget)}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Exit Shop and Settings"
              className="px-2.5 py-1.5 rounded-lg border border-[#FF2800]/55 bg-[#FF2800]/15 hover:bg-[#FF2800]/25 text-[#FF7A63] text-xs font-bold flex items-center gap-1 shrink-0 transition-colors"
            >
              <X className="w-3.5 h-3.5 shrink-0" />
              <span>Exit</span>
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-4 py-2.5 border-b border-[#1B2D52] bg-[#0B1428] flex items-center gap-2 overflow-x-auto shrink-0">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-bold flex items-center gap-2 whitespace-nowrap transition-all border ${
                  active
                    ? 'bg-gradient-to-r from-[#0088FF] to-[#FF2800] text-white border-transparent shadow-md'
                    : 'bg-[#081020] text-slate-300 border-[#1B2D52] hover:border-[#0088FF]/60 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{tab.label}</span>
                {tab.badge && (
                  <span
                    className={`px-1.5 py-0.5 rounded text-[10px] font-mono ${
                      active ? 'bg-black/25 text-white' : 'bg-[#101C36] text-[#38BDF8]'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* TAB 1: CASH & BOOST SHOP (€4.99 / €9.99 / €19.99) + REGIONAL SETTINGS */}
          {activeTab === 'shop' && (
            <div className="space-y-5">
              {/* Cash Packs Row (3 tiers: €4.99 / €9.99 / €19.99) */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#38BDF8] flex items-center gap-1.5">
                    <ShoppingBag className="w-3.5 h-3.5" />
                    <span>Treasury Cash Packs (€4.99 · €9.99 · €19.99)</span>
                  </h3>
                  <span className="text-[11px] font-mono text-slate-400">Instant Club Budget + Bonus Boosts</span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {STORE_CASH_PACKS.map((pack) => {
                    const isUltimate = pack.id === 'cash_pack_1999';
                    const isPopular = pack.id === 'cash_pack_999';
                    const displayPrice =
                      localizedPrices?.[pack.id]?.formattedPrice ?? pack.priceEur;
                    return (
                      <div
                        key={pack.id}
                        className={`rounded-2xl border-2 p-4 flex flex-col justify-between gap-3.5 relative overflow-hidden ${
                          isUltimate
                            ? 'border-[#FF2800] bg-gradient-to-br from-[#1C0E22] via-[#0D1629] to-[#0B1F42]'
                            : isPopular
                            ? 'border-[#0088FF] bg-gradient-to-br from-[#0D1F44] via-[#0D1629] to-[#11192E]'
                            : 'border-[#1B2D52] bg-[#0B1325]'
                        }`}
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold tracking-wider uppercase ${
                                isUltimate
                                  ? 'bg-[#FF2800] text-white'
                                  : isPopular
                                  ? 'bg-[#0088FF] text-white'
                                  : 'bg-[#142340] text-[#38BDF8]'
                              }`}
                            >
                              {pack.badge}
                            </span>
                            <span className="font-mono text-[10px] text-slate-400 truncate">
                              {pack.id}
                            </span>
                          </div>

                          <div>
                            <h4 className="font-display text-lg font-bold text-white leading-tight">
                              {pack.title}
                            </h4>
                            <div className="mt-1 flex items-baseline gap-1.5">
                              <span className="font-mono text-xl font-extrabold text-[#38BDF8]">
                                +{formatMoney(pack.cashAmount)}
                              </span>
                            </div>
                          </div>

                          <ul className="space-y-1.5 pt-2 border-t border-[#1B2D52]">
                            {pack.highlights.map((item) => (
                              <li key={item} className="flex items-start gap-1.5 text-[11px] text-slate-200">
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#38BDF8] shrink-0 mt-0.5" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <button
                          type="button"
                          onClick={() => void onBuyStorePack(pack.id)}
                          className={`w-full py-2.5 rounded-xl font-bold text-xs text-white transition-all shadow-lg flex items-center justify-center gap-1.5 ${
                            isUltimate
                              ? 'bg-gradient-to-r from-[#FF2800] to-[#FF5733] hover:brightness-110 shadow-[#FF2800]/25'
                              : 'bg-gradient-to-r from-[#0088FF] to-[#38BDF8] hover:brightness-110 shadow-[#0088FF]/25'
                          }`}
                        >
                          <ShoppingBag className="w-3.5 h-3.5" />
                          <span>Buy {displayPrice} · PayPal / Play</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Boost Shot Paid Packs Row (3 tiers: €4.99 / €9.99 / €19.99) */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#FF5733] flex items-center gap-1.5">
                    <Zap className="w-3.5 h-3.5" />
                    <span>Dugout Boost Shot Packs (€4.99 · €9.99 · €19.99)</span>
                  </h3>
                  <span className="text-[11px] font-mono text-slate-400">
                    Current Stock: <strong className="text-white">{career.boostShots ?? 0} Shots</strong>
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {STORE_BOOST_PACKS.map((pack) => {
                    const isUltimate = pack.id === 'boost_pack_1999';
                    const isPopular = pack.id === 'boost_pack_999';
                    const displayPrice =
                      localizedPrices?.[pack.id]?.formattedPrice ?? pack.priceEur;
                    return (
                      <div
                        key={pack.id}
                        className={`rounded-2xl border-2 p-4 flex flex-col justify-between gap-3.5 relative overflow-hidden ${
                          isUltimate
                            ? 'border-[#FF2800] bg-gradient-to-br from-[#240B14] via-[#101629] to-[#0B1B3B]'
                            : isPopular
                            ? 'border-[#0088FF] bg-gradient-to-br from-[#0F1F40] via-[#0E162B] to-[#1A1024]'
                            : 'border-[#1B2D52] bg-[#0B1325]'
                        }`}
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold tracking-wider uppercase ${
                                isUltimate
                                  ? 'bg-[#FF2800] text-white'
                                  : isPopular
                                  ? 'bg-[#0088FF] text-white'
                                  : 'bg-[#FF2800]/20 text-[#FF7A63]'
                              }`}
                            >
                              {pack.badge}
                            </span>
                            <span className="font-mono text-[10px] text-slate-400 truncate">
                              {pack.id}
                            </span>
                          </div>

                          <div>
                            <h4 className="font-display text-lg font-bold text-white leading-tight">
                              {pack.title}
                            </h4>
                            <div className="mt-1 flex items-baseline gap-1.5">
                              <span className="font-mono text-xl font-extrabold text-[#FF5733]">
                                +{pack.boostShots} Boosts
                              </span>
                              <span className="font-mono text-xs text-[#38BDF8]">
                                +{formatMoney(pack.cashAmount)}
                              </span>
                            </div>
                          </div>

                          <ul className="space-y-1.5 pt-2 border-t border-[#1B2D52]">
                            {pack.highlights.map((item) => (
                              <li key={item} className="flex items-start gap-1.5 text-[11px] text-slate-200">
                                <Zap className="w-3.5 h-3.5 text-[#FF5733] shrink-0 mt-0.5" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <button
                          type="button"
                          onClick={() => void onBuyStorePack(pack.id)}
                          className={`w-full py-2.5 rounded-xl font-bold text-xs text-white transition-all shadow-lg flex items-center justify-center gap-1.5 ${
                            isUltimate
                              ? 'bg-gradient-to-r from-[#FF2800] to-[#FF5733] hover:brightness-110 shadow-[#FF2800]/25'
                              : 'bg-gradient-to-r from-[#0088FF] to-[#FF2800] hover:brightness-110 shadow-[#0088FF]/20'
                          }`}
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>Buy {displayPrice} · PayPal / Play</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Opponent Scout Intelligence Passes Row (€4.99 / €9.99 / €14.99) */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#38BDF8] flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Opponent Scout Intelligence Passes (€4.99 · €9.99 · €14.99)</span>
                  </h3>
                  <span className="text-[11px] font-mono text-slate-400">
                    Active Pass:{' '}
                    <strong className="text-white">
                      {(career.scoutPassMatchesLeft ?? 0) > 0
                        ? `${career.scoutPassMatchesLeft} matches left`
                        : 'Video Scout Only'}
                    </strong>
                  </span>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {STORE_SCOUT_PACKS.map((pack) => {
                    const isMaster = pack.id === 'scout_pass_1499';
                    const isSeason = pack.id === 'scout_pass_999';
                    const displayPrice =
                      localizedPrices?.[pack.id]?.formattedPrice ?? pack.priceEur;
                    return (
                      <div
                        key={pack.id}
                        className={`rounded-2xl border-2 p-4 flex flex-col justify-between gap-3.5 relative overflow-hidden ${
                          isMaster
                            ? 'border-[#FF2800] bg-gradient-to-br from-[#230B14] via-[#0D1629] to-[#0B1E40]'
                            : isSeason
                            ? 'border-[#0088FF] bg-gradient-to-br from-[#0D1F44] via-[#0D1629] to-[#11192E]'
                            : 'border-[#1B2D52] bg-[#0B1325]'
                        }`}
                      >
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold tracking-wider uppercase ${
                                isMaster
                                  ? 'bg-[#FF2800] text-white'
                                  : isSeason
                                  ? 'bg-[#0088FF] text-white'
                                  : 'bg-[#142340] text-[#38BDF8]'
                              }`}
                            >
                              {pack.badge}
                            </span>
                            <span className="font-mono text-[11px] font-bold text-[#38BDF8]">
                              +{(pack.scoutEdgePct ?? 4).toFixed(1)}% Match Edge
                            </span>
                          </div>

                          <div>
                            <h4 className="font-display text-lg font-bold text-white leading-tight">
                              {pack.title}
                            </h4>
                            <div className="mt-1 flex items-baseline gap-1.5">
                              <span className="font-mono text-lg font-extrabold text-[#38BDF8]">
                                {pack.scoutMatchesGranted} Matches
                              </span>
                              <span className="font-mono text-xs text-[#FF5733]">
                                +{pack.boostShots} Boosts
                              </span>
                            </div>
                          </div>

                          <ul className="space-y-1.5 pt-2 border-t border-[#1B2D52]">
                            {pack.highlights.map((item) => (
                              <li key={item} className="flex items-start gap-1.5 text-[11px] text-slate-200">
                                <CheckCircle2 className="w-3.5 h-3.5 text-[#38BDF8] shrink-0 mt-0.5" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <button
                          type="button"
                          onClick={() => void onBuyStorePack(pack.id)}
                          className={`w-full py-2.5 rounded-xl font-bold text-xs text-white transition-all shadow-lg flex items-center justify-center gap-1.5 ${
                            isMaster
                              ? 'bg-gradient-to-r from-[#FF2800] to-[#FF5733] hover:brightness-110 shadow-[#FF2800]/25'
                              : 'bg-gradient-to-r from-[#0088FF] to-[#38BDF8] hover:brightness-110 shadow-[#0088FF]/25'
                          }`}
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>Buy {displayPrice} · PayPal / Play</span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* €2.00 Kit Studio Cosmetic Add-ons Row */}
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-[#38BDF8] flex items-center gap-1.5">
                    <Shirt className="w-3.5 h-3.5 text-[#FF5733]" />
                    <span>Kit Designer Studio Add-ons (€2.00 Each · Permanent)</span>
                  </h3>
                  <span className="text-[11px] font-mono text-slate-400">
                    Owned:{' '}
                    <strong className="text-white">
                      {(career.unlockedKitAddons ?? []).length}/{STORE_KIT_ADDON_PACKS.length}
                    </strong>
                  </span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  {STORE_KIT_ADDON_PACKS.map((pack) => {
                    const owned = Boolean(
                      pack.kitAddonId && career.unlockedKitAddons?.includes(pack.kitAddonId)
                    );
                    const displayPrice =
                      localizedPrices?.[pack.id]?.formattedPrice ?? pack.priceEur;
                    return (
                      <div
                        key={pack.id}
                        className={`rounded-2xl border-2 p-3.5 flex flex-col justify-between gap-3 ${
                          owned
                            ? 'border-emerald-500/45 bg-emerald-500/10'
                            : 'border-[#1B2D52] bg-[#0B1325]'
                        }`}
                      >
                        <div className="space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold uppercase ${
                                owned
                                  ? 'bg-emerald-500/20 text-emerald-300'
                                  : 'bg-[#0088FF]/20 text-[#38BDF8]'
                              }`}
                            >
                              {owned ? 'OWNED ✓' : pack.badge}
                            </span>
                            <span className="font-mono text-xs font-extrabold text-[#FF5733]">
                              {displayPrice}
                            </span>
                          </div>
                          <h4 className="font-display text-base font-bold text-white leading-tight">
                            {pack.title}
                          </h4>
                          <ul className="space-y-1 pt-1.5 border-t border-[#1B2D52]">
                            {pack.highlights.map((item) => (
                              <li key={item} className="flex items-start gap-1.5 text-[10px] text-slate-300">
                                <CheckCircle2 className="w-3 h-3 text-[#38BDF8] shrink-0 mt-0.5" />
                                <span>{item}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <button
                          type="button"
                          disabled={owned}
                          onClick={() => void onBuyStorePack(pack.id)}
                          className={`w-full py-2 rounded-xl font-bold text-xs flex items-center justify-center gap-1.5 transition-all ${
                            owned
                              ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 cursor-default'
                              : 'bg-gradient-to-r from-[#0088FF] to-[#FF2800] hover:brightness-110 text-white shadow-md'
                          }`}
                        >
                          <Shirt className="w-3.5 h-3.5" />
                          <span>
                            {owned ? 'Unlocked in Kit Studio' : `Unlock ${displayPrice} · PayPal / Play`}
                          </span>
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Regional Timezone Server & Midnight Video Cap */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                <div className="rounded-xl border border-[#1B2D52] bg-[#0D1629] p-4 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-white">
                      <Globe className="w-4 h-4 text-[#38BDF8]" />
                      <span>Next Scheduled Match</span>
                    </div>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-[#0088FF]/20 text-[#38BDF8]">
                      {activeZone.serverCode}
                    </span>
                  </div>
                  {nextOfficialFixture ? (
                    <div className="space-y-1">
                      <p className="text-xs text-slate-200">
                        Next match:{' '}
                        <strong className="text-[#38BDF8] font-mono">
                          {formatFixtureNextTime(nextOfficialFixture, nowMs)}
                        </strong>
                      </p>
                      <p className="text-[11px] font-mono text-slate-400 tabular-nums">
                        {isFixtureKickoffReached(nextOfficialFixture, nowMs)
                          ? 'Live now'
                          : `Starts in ${formatKickoffCountdown(nextOfficialFixture.scheduledKickoffMs, nowMs)}`}
                      </p>
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-400">
                      All fixtures for this season are complete.
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-[#1B2D52] bg-[#0D1629] p-4 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2 text-xs font-bold text-white">
                      <Clock className="w-4 h-4 text-[#FF5733]" />
                      <span>Daily Sponsor Video Quota</span>
                    </div>
                    <span className="font-mono text-xs font-bold text-[#38BDF8]">
                      {videosRemaining}/{MAX_VIDEOS_PER_DAY} Left
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[#060B16] border border-[#1B2D52] overflow-hidden">
                    <div
                      className="h-full bg-gradient-to-r from-[#0088FF] to-[#FF2800] transition-all"
                      style={{ width: `${Math.min(100, (videosUsed / MAX_VIDEOS_PER_DAY) * 100)}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-slate-400">
                    Maximum <strong className="text-white">{MAX_VIDEOS_PER_DAY} sponsor videos per day</strong> across all perks, campus maintenance, upgrades, and packs. Resets at midnight (<strong className="text-[#38BDF8] font-mono">00:00</strong> · in {midnightCountdown}). Active ad layer: <strong className="text-white">{activeAdLabel}</strong>.
                  </p>
                </div>
              </div>

              {/* Google Play & Production Launch Readiness Panel */}
              <div className="rounded-xl border border-[#0088FF]/45 bg-[#0A1326] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-white">
                    <ShieldCheck className="w-4 h-4 text-[#38BDF8]" />
                    <span>Google Play Store (.aab / TWA) Launch Readiness</span>
                  </div>
                  <span className="font-mono text-[11px] text-[#38BDF8]">
                    Package: {launchStatus?.packageName ?? 'com.clublegacy.manager'}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px]">
                  {[
                    {
                      label: 'Live Online Multiplayer',
                      ready: launchStatus?.onlineMultiplayer ?? true,
                      note: 'Firestore Regional Sync',
                    },
                    {
                      label: 'PWA & TWA Manifest',
                      ready: launchStatus?.twaManifestReady ?? true,
                      note: '/twa-manifest.json',
                    },
                    {
                      label: 'Official PayPal Checkout',
                      ready: Boolean(launchStatus?.paypalConfigured),
                      note: launchStatus?.paypalConfigured
                        ? `PayPal ${launchStatus.paypalEnv === 'sandbox' ? 'Sandbox' : 'Live'} Active`
                        : 'Pending Activation',
                    },
                    {
                      label: 'Google Play Billing Bridge',
                      ready: playBillingBridgeReady || Boolean(launchStatus?.googlePlayBillingLive),
                      note: launchStatus?.googlePlayBillingLive ? 'Play API Live' : 'Sandbox Ready',
                    },
                    {
                      label: 'Digital Asset Links',
                      ready: Boolean(launchStatus?.assetLinksConfigured),
                      note: '/.well-known/assetlinks.json',
                    },
                    {
                      label: 'Rewarded Video Bridge',
                      ready: true,
                      note: activeAdLabel,
                    },
                    {
                      label: 'Live Support & Email',
                      ready: Boolean(launchStatus?.aiSupportLive),
                      note: launchStatus?.smtpConfigured ? 'SMTP Live' : 'Firestore + Mailto',
                    },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-lg border border-[#1B2D52] bg-[#060B16] px-2.5 py-2 space-y-0.5"
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="font-semibold text-white truncate">{item.label}</span>
                        <span
                          className={`font-mono text-[10px] font-bold shrink-0 ${
                            item.ready ? 'text-emerald-400' : 'text-amber-400'
                          }`}
                        >
                          {item.ready ? 'READY' : 'CONFIG'}
                        </span>
                      </div>
                      <div className="text-[10px] font-mono text-slate-400 truncate">
                        {item.note}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: BI-WEEKLY ROTATING EVENTS (EVERY 14 DAYS) */}
          {activeTab === 'events' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#FF2800]/55 bg-gradient-to-r from-[#1A0D18] via-[#0D1629] to-[#0B1E40] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1 max-w-xl">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-[#FF2800] text-white font-mono text-[10px] font-bold uppercase">
                      {biWeekly.event.badge}
                    </span>
                    <span className="text-xs font-mono text-[#38BDF8]">
                      Rotates every 14 days · {biWeekly.remainingLabel}
                    </span>
                  </div>
                  <h3 className="font-display text-2xl font-bold text-white">
                    {biWeekly.event.title}
                  </h3>
                  <p className="text-xs text-slate-300">{biWeekly.event.description}</p>
                </div>

                <div className="rounded-xl border border-[#0088FF]/45 bg-[#060B16] px-4 py-3 text-center min-w-[140px]">
                  <div className="text-[10px] font-mono uppercase text-slate-400">
                    {biWeekly.event.metricLabel}
                  </div>
                  <div className="font-mono text-2xl font-extrabold text-[#38BDF8] tabular-nums">
                    {eventProgress}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {biWeekly.event.milestones.map((m) => {
                  const claimed = claimedEventIds.has(m.id);
                  const reached = eventProgress >= m.target;
                  const pct = Math.min(100, Math.round((eventProgress / Math.max(1, m.target)) * 100));

                  return (
                    <div
                      key={m.id}
                      className={`rounded-xl border p-4 flex flex-col justify-between gap-3 ${
                        claimed
                          ? 'border-emerald-500/40 bg-emerald-500/5'
                          : reached
                          ? 'border-[#FF2800] bg-[#FF2800]/10'
                          : 'border-[#1B2D52] bg-[#0D1629]'
                      }`}
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-white">{m.label}</span>
                          <span className="font-mono text-xs text-[#38BDF8] tabular-nums">
                            {Math.min(eventProgress, m.target)}/{m.target}
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[#060B16] border border-[#1B2D52] overflow-hidden">
                          <div
                            className={`h-full transition-all ${
                              claimed
                                ? 'bg-emerald-400'
                                : 'bg-gradient-to-r from-[#0088FF] to-[#FF2800]'
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <div className="text-xs font-mono text-slate-300 flex items-center gap-1.5">
                          <Gift className="w-3.5 h-3.5 text-[#FF5733]" />
                          <span>Reward: {m.rewardLabel}</span>
                        </div>
                      </div>

                      <button
                        type="button"
                        disabled={!reached || claimed}
                        onClick={() =>
                          onClaimEventMilestone(
                            biWeekly.cycleKey,
                            m.id,
                            m.rewardCash,
                            m.rewardBoosts,
                            `${biWeekly.event.title}: ${m.label}`
                          )
                        }
                        className={`w-full py-2 rounded-lg text-xs font-bold transition-colors ${
                          claimed
                            ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 cursor-default'
                            : reached
                            ? 'bg-[#FF2800] hover:bg-[#FF3D1A] text-white shadow-md'
                            : 'bg-[#081020] text-slate-500 border border-[#1B2D52] cursor-not-allowed'
                        }`}
                      >
                        {claimed ? 'Reward Claimed ✓' : reached ? 'Claim Milestone Reward' : 'In Progress'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 3: BI-MONTHLY COLLECTION PACKS (ROTATES EVERY 2 MONTHS) */}
          {activeTab === 'packs' && (
            <div className="space-y-4">
              <div className="rounded-2xl border border-[#0088FF]/55 bg-gradient-to-r from-[#0B1E40] via-[#0D1629] to-[#230B14] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1 max-w-xl">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-[#0088FF] text-white font-mono text-[10px] font-bold uppercase">
                      {biMonthly.collection.monthsLabel} COLLECTION
                    </span>
                    <span className="text-xs font-mono text-[#FF5733]">
                      Rotates every 2 months · {biMonthly.remainingLabel}
                    </span>
                  </div>
                  <h3 className="font-display text-2xl font-bold text-white">
                    {biMonthly.collection.title}
                  </h3>
                  <p className="text-xs text-slate-300">
                    {biMonthly.collection.tagline}. Collect all 6 cards to unlock the Grand Album Jackpot:{' '}
                    <strong className="text-[#38BDF8]">
                      +{formatMoney(biMonthly.collection.grandRewardCash)} &amp; +{biMonthly.collection.grandRewardBoosts} Boost Shots
                    </strong>
                    !
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    disabled={club.budget < biMonthly.collection.packCostCash}
                    onClick={onOpenCollectionPackCash}
                    className="px-3.5 py-2.5 rounded-xl bg-[#0088FF] hover:bg-[#1A9BFF] disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-bold shadow-md transition-colors"
                  >
                    Open Pack ({formatMoney(biMonthly.collection.packCostCash)})
                  </button>
                  <button
                    type="button"
                    disabled={videosRemaining <= 0}
                    onClick={onOpenCollectionPackVideo}
                    className="px-3.5 py-2.5 rounded-xl bg-[#FF2800] hover:bg-[#FF3D1A] disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-bold shadow-md flex items-center gap-1.5 transition-colors"
                  >
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Free Pack via Video</span>
                  </button>
                </div>
              </div>

              {/* 6 Collectible Cards Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {biMonthly.collection.cards.map((card) => {
                  const owned = ownedCardIds.has(card.id);
                  return (
                    <div
                      key={card.id}
                      className={`rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 transition-all ${
                        owned
                          ? 'border-[#0088FF] bg-gradient-to-br from-[#0F2144] to-[#0D1629] shadow-md shadow-[#0088FF]/15'
                          : 'border-[#1B2D52] bg-[#0B1222] opacity-75'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span
                          className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase"
                          style={{
                            backgroundColor: `${card.accent}25`,
                            color: card.accent,
                            border: `1px solid ${card.accent}55`,
                          }}
                        >
                          {card.rarity}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400">
                          {owned ? 'OWNED ✓' : 'LOCKED'}
                        </span>
                      </div>

                      <div className="py-1">
                        <div className="flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 shrink-0" style={{ color: card.accent }} />
                          <div className="text-sm font-bold text-white leading-tight">
                            {card.name}
                          </div>
                        </div>
                        <div className="text-[11px] text-slate-400 mt-0.5">{card.role}</div>
                      </div>

                      <div className="pt-2 border-t border-[#1B2D52] text-[11px] font-mono text-[#38BDF8]">
                        Pull Bonus: {card.perkText}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Grand Completion Bar */}
              <div className="rounded-xl border border-[#1B2D52] bg-[#0D1629] p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1">
                  <div className="text-xs font-bold text-white">
                    Album Progress: {ownedCardIds.size} / {biMonthly.collection.cards.length} Cards
                  </div>
                  <div className="text-[11px] text-slate-400">
                    Complete all 6 cards in this 2-month cycle to claim +{formatMoney(biMonthly.collection.grandRewardCash)} &amp; +{biMonthly.collection.grandRewardBoosts} Boost Shots.
                  </div>
                </div>
                <button
                  type="button"
                  disabled={!allCardsOwned || grandAlreadyClaimed}
                  onClick={onClaimCollectionGrandReward}
                  className={`px-4 py-2.5 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors ${
                    grandAlreadyClaimed
                      ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/35 cursor-default'
                      : allCardsOwned
                      ? 'bg-gradient-to-r from-[#0088FF] to-[#FF2800] text-white shadow-lg'
                      : 'bg-[#081020] text-slate-500 border border-[#1B2D52] cursor-not-allowed'
                  }`}
                >
                  <Zap className="w-3.5 h-3.5" />
                  <span>
                    {grandAlreadyClaimed
                      ? 'Grand Jackpot Claimed ✓'
                      : allCardsOwned
                      ? 'Claim Grand Album Reward'
                      : 'Collect All 6 Cards to Unlock'}
                  </span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 4: WEEKLY PERSONALIZED SIGNING RECOMMENDATIONS */}
          {activeTab === 'shortlist' && (
            <div className="space-y-3.5">
              <div className="rounded-xl border border-[#0088FF]/45 bg-[#0D1629] p-4 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-[11px] font-mono text-[#38BDF8] uppercase">
                    Week {career.weeklyShortlistWeekKey ?? 'Current'} · Personalized Chief Scout Brief
                  </div>
                  <p className="text-xs text-slate-300 mt-0.5">
                    Refreshes every Monday with 5 custom targets tailored to your weakest Starting XI positions and players approaching retirement age 32.
                  </p>
                </div>
                <span className="text-xs font-mono font-bold text-[#FF5733]">
                  {weeklyPicks.length} Targets Available
                </span>
              </div>

              {weeklyPicks.length === 0 ? (
                <div className="rounded-xl border border-[#1B2D52] bg-[#0D1629] p-8 text-center text-xs text-slate-400">
                  You have signed all of this week&apos;s scout recommendations! New targets arrive next week.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {weeklyPicks.map((rec) => {
                    const canAfford = club.budget >= rec.askingPrice;
                    return (
                      <div
                        key={rec.id}
                        className="rounded-xl border border-[#1B2D52] hover:border-[#0088FF]/60 bg-[#0D1629] p-3.5 flex flex-wrap items-center justify-between gap-3 transition-colors"
                      >
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="w-12 h-12 rounded-xl bg-[#060B16] border-2 border-[#0088FF] flex flex-col items-center justify-center shrink-0">
                            <span className="font-mono text-sm font-bold text-white leading-none">
                              {rec.player.rating}
                            </span>
                            <span className="font-mono text-[9px] text-[#38BDF8] font-bold">
                              {rec.player.position}
                            </span>
                          </div>
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-white truncate">
                                {rec.player.name}
                              </span>
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold ${
                                  rec.priority === 'Urgent'
                                    ? 'bg-[#FF2800]/20 text-[#FF7A63] border border-[#FF2800]/45'
                                    : rec.priority === 'Future Star'
                                    ? 'bg-[#0088FF]/20 text-[#38BDF8] border border-[#0088FF]/45'
                                    : 'bg-slate-800 text-slate-300 border border-slate-700'
                                }`}
                              >
                                {rec.priority}
                              </span>
                              <span className="text-[11px] font-mono text-slate-400">
                                Age {rec.player.age} · POT {rec.player.potential} · {rec.sellingClub}
                              </span>
                            </div>
                            <p className="text-xs text-slate-300 mt-0.5">{rec.reason}</p>
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <div className="text-right">
                            <div className="font-mono text-sm font-bold text-white tabular-nums">
                              {formatMoney(rec.askingPrice)}
                            </div>
                            <div className="font-mono text-[10px] text-slate-400">
                              Wage {formatMoney(rec.player.wage)}/wk
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={!canAfford}
                            onClick={() => onSignWeeklyRecommendation(rec.id)}
                            className="px-3.5 py-2 rounded-lg bg-[#0088FF] hover:bg-[#1A9BFF] disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap"
                          >
                            <UserPlus className="w-3.5 h-3.5" />
                            <span>Sign</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
