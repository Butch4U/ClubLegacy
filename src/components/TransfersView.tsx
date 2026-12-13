import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Binoculars,
  CheckCircle2,
  Clock,
  Flame,
  Gavel,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Tag,
  TrendingUp,
  Users,
} from 'lucide-react';
import { formatMoney } from '../data/assets';
import {
  AUCTION_CYCLE_SECONDS,
  AUCTION_EXTENSION_RESET_SECONDS,
  AUCTION_EXTENSION_WINDOW_SECONDS,
  MAX_SELLABLE_AGE,
  RETIRE_AGE,
  TRANSFER_SELLER_SHARE,
} from '../data/campusConfig';
import { getClubAverageRating } from '../data/clubGenerator';
import { getAuctionCycleInfo } from '../services/transferAuctions';
import { CareerState, Position, TransferTarget } from '../types/game';
import { HelpTip } from './HelpTip';
import { SpecialPlayerTag } from './SpecialPlayerTag';

interface TransfersViewProps {
  career: CareerState;
  nowMs: number;
  currentUserUid?: string | null;
  onPlaceBid: (targetId: string, customAmount?: number) => void;
  onListPlayerForAuction: (playerId: string, startingPrice: number) => void;
  onRetirePlayerEarly?: (playerId: string) => void;
  onRunScout: (position: Position) => void;
}

function formatSecCountdown(sec: number): string {
  const safe = Math.max(0, Math.floor(sec));
  const m = Math.floor(safe / 60);
  const s = safe % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const SELLER_ASK_PRESETS = [
  { label: '90% Quick', mult: 0.9 },
  { label: '100% Fair Est.', mult: 1.0 },
  { label: '120% Premium', mult: 1.2 },
  { label: '145% High Ask', mult: 1.45 },
  { label: '175% Star Ask', mult: 1.75 },
];

export const TransfersView: React.FC<TransfersViewProps> = ({
  career,
  nowMs,
  currentUserUid,
  onPlaceBid,
  onListPlayerForAuction,
  onRetirePlayerEarly,
  onRunScout,
}) => {
  const club = career.clubs.find((c) => c.id === career.userClubId)!;
  const teamAvgOvr = getClubAverageRating(club);
  const cycleInfo = useMemo(() => getAuctionCycleInfo(nowMs), [nowMs]);

  const [posFilter, setPosFilter] = useState<'ALL' | Position>('ALL');
  const [sourceFilter, setSourceFilter] = useState<'ALL' | 'user' | 'generated'>('ALL');
  const [ovrBandFilter, setOvrBandFilter] = useState<'ALL' | 'UP' | 'EVEN' | 'DOWN'>('ALL');
  const [scoutPos, setScoutPos] = useState<Position>('FWD');
  const [selectedSellId, setSelectedSellId] = useState<string>('');
  const [confirmRetireId, setConfirmRetireId] = useState<string | null>(null);
  const [customAskMultiplier, setCustomAskMultiplier] = useState<number>(1.0);
  const [customAskInput, setCustomAskInput] = useState<string>('');

  const allAuctions = useMemo(() => {
    return [...career.transferMarket].sort((a, b) => {
      // Lots in final 10s soft-close or extended overtime float to top for visibility, then user-listed, then highest OVR
      const aSec =
        typeof a.endsAtMs === 'number' && a.endsAtMs > 0
          ? Math.max(0, Math.ceil((a.endsAtMs - nowMs) / 1000))
          : a.endsAtRoundTick;
      const bSec =
        typeof b.endsAtMs === 'number' && b.endsAtMs > 0
          ? Math.max(0, Math.ceil((b.endsAtMs - nowMs) / 1000))
          : b.endsAtRoundTick;
      const aHot = aSec > 0 && aSec <= AUCTION_EXTENSION_WINDOW_SECONDS ? 1 : 0;
      const bHot = bSec > 0 && bSec <= AUCTION_EXTENSION_WINDOW_SECONDS ? 1 : 0;
      if (aHot !== bHot) return bHot - aHot;

      const aUser = a.source === 'user' || a.isUserListing ? 1 : 0;
      const bUser = b.source === 'user' || b.isUserListing ? 1 : 0;
      if (aUser !== bUser) return bUser - aUser;
      return b.player.rating - a.player.rating;
    });
  }, [career.transferMarket, nowMs]);

  const filteredAuctions = useMemo(() => {
    return allAuctions.filter((lot) => {
      if (posFilter !== 'ALL' && lot.player.position !== posFilter) return false;
      const isUserSource = lot.source === 'user' || Boolean(lot.isUserListing);
      if (sourceFilter === 'user' && !isUserSource) return false;
      if (sourceFilter === 'generated' && isUserSource) return false;
      const delta = lot.player.rating - teamAvgOvr;
      if (ovrBandFilter === 'UP' && delta <= 0) return false;
      if (ovrBandFilter === 'EVEN' && Math.abs(delta) > 1) return false;
      if (ovrBandFilter === 'DOWN' && delta >= 0) return false;
      return true;
    });
  }, [allAuctions, posFilter, sourceFilter, ovrBandFilter, teamAvgOvr]);

  const sellableSquad = useMemo(
    () =>
      club.squad
        .filter((p) => p.age <= MAX_SELLABLE_AGE)
        .sort((a, b) => b.rating - a.rating),
    [club.squad]
  );

  const retiringVeterans = useMemo(
    () =>
      club.squad
        .filter((p) => p.age >= RETIRE_AGE)
        .sort((a, b) => b.rating - a.rating),
    [club.squad]
  );

  const selectedSellPlayer = sellableSquad.find((p) => p.id === selectedSellId) ?? null;

  const estimatedPrice = selectedSellPlayer
    ? Math.max(200_000, Math.round(selectedSellPlayer.value / 25_000) * 25_000)
    : 0;

  const computedAskPrice = useMemo(() => {
    if (!selectedSellPlayer) return 0;
    const parsedManual = Number(customAskInput.replace(/[^0-9]/g, ''));
    if (customAskInput.trim().length > 0 && Number.isFinite(parsedManual) && parsedManual >= 50_000) {
      const maxAllowed = Math.max(estimatedPrice * 2.5, 5_000_000);
      return Math.min(maxAllowed, Math.round(parsedManual / 25_000) * 25_000);
    }
    return Math.max(100_000, Math.round((estimatedPrice * customAskMultiplier) / 25_000) * 25_000);
  }, [selectedSellPlayer, customAskInput, estimatedPrice, customAskMultiplier]);

  const askDiffPct =
    estimatedPrice > 0 ? Math.round(((computedAskPrice - estimatedPrice) / estimatedPrice) * 100) : 0;

  // Real Auction Escrow Calculation: leading bids reserve funds until settled or outbid
  const leadingLots = useMemo(
    () =>
      allAuctions.filter((l) => {
        const isOwn =
          Boolean(l.isUserListing) ||
          l.sellerClubId === club.id ||
          Boolean(currentUserUid && l.sellerUid === currentUserUid);
        if (isOwn) return false;
        const hasRealBid =
          Boolean(l.highestBidder) &&
          l.highestBidder !== 'No Bids Yet' &&
          l.highestBidder !== 'Open Lot';
        return (
          hasRealBid &&
          (l.highestBidder === club.name ||
            Boolean(currentUserUid && l.highestBidderUid === currentUserUid))
        );
      }),
    [allAuctions, club.id, club.name, currentUserUid]
  );

  const myActiveBidsCount = leadingLots.length;
  const committedEscrow = useMemo(
    () => leadingLots.reduce((sum, l) => sum + l.currentBid, 0),
    [leadingLots]
  );
  const availableBiddingBudget = Math.max(0, club.budget - committedEscrow);

  const userListedCount = allAuctions.filter(
    (l) => l.source === 'user' || Boolean(l.isUserListing)
  ).length;

  const getLotSecondsLeft = (lot: TransferTarget) => {
    if (typeof lot.endsAtMs === 'number' && lot.endsAtMs > 0) {
      return Math.max(0, Math.ceil((lot.endsAtMs - nowMs) / 1000));
    }
    return Math.max(0, lot.endsAtRoundTick);
  };

  const handleSelectSellPlayer = (playerId: string) => {
    setSelectedSellId(playerId);
    setCustomAskMultiplier(1.0);
    setCustomAskInput('');
  };

  const handleApplyPreset = (mult: number) => {
    setCustomAskMultiplier(mult);
    setCustomAskInput('');
  };

  const handlePublishListing = () => {
    if (
      !selectedSellPlayer ||
      selectedSellPlayer.age > MAX_SELLABLE_AGE ||
      club.squad.length <= 14 ||
      computedAskPrice < 50_000
    ) {
      return;
    }
    onListPlayerForAuction(selectedSellPlayer.id, computedAskPrice);
    setSelectedSellId('');
    setCustomAskMultiplier(1.0);
    setCustomAskInput('');
  };

  return (
    <div className="space-y-4">
      {/* Header & Live 4-Minute Global Auction Reset Timer */}
      <div className="rounded-xl border border-[#1B2D52] bg-gradient-to-r from-[#0B162C] via-[#0D1629] to-[#1D0C14] p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono uppercase tracking-wider text-[#38BDF8]">
            <Gavel className="w-3.5 h-3.5 text-[#FF2800]" />
            <span>User-Only Live Player Auction</span>
            <span className="text-slate-500">·</span>
            <span className="text-emerald-300">
              {Math.round(TRANSFER_SELLER_SHARE * 100)}% Sale Payout to Seller
            </span>
          </div>
          <h2 className="font-display text-2xl font-bold text-white tracking-tight flex items-center gap-2">
            <span>Global Transfer Auction House</span>
            <HelpTip
              title="How Live Auctions Work"
              text="Every auction runs on a live 4-minute clock. Bidding in the final 10 seconds automatically extends that lot's timer to prevent last-second sniping. Leading bids escrow your funds until settled or outbid, and 100% of sale proceeds go to the selling club."
            />
          </h2>
          <p className="text-xs text-slate-300">
            Compete live against other managers for scouted talent and manager-listed players. Retire age {RETIRE_AGE}.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          {/* 4-Minute Reset Clock */}
          <div className="px-3.5 py-2 rounded-xl border border-[#FF2800]/55 bg-[#FF2800]/10 text-right">
            <div className="text-[10px] font-mono uppercase text-[#FF8A75] flex items-center justify-end gap-1">
              <RefreshCw className="w-3 h-3" />
              <span>Next 4-Min Market Reset</span>
            </div>
            <div className="font-mono text-xl font-bold text-white tabular-nums leading-tight">
              {cycleInfo.formattedCountdown}
            </div>
          </div>

          <div className="px-3.5 py-2 rounded-xl border border-[#1B2D52] bg-[#070D1B] text-right">
            <div className="text-[10px] font-mono uppercase text-slate-400">
              {committedEscrow > 0 ? 'Available to Bid' : 'Club Budget'}
            </div>
            <div className="font-mono text-lg font-bold text-[#38BDF8] tabular-nums leading-tight">
              {formatMoney(availableBiddingBudget)}
            </div>
            {committedEscrow > 0 && (
              <div className="text-[10px] font-mono text-amber-300 tabular-nums">
                {formatMoney(committedEscrow)} held in active bids
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Real Auction House Rules Bar */}
      <div className="rounded-xl border border-[#0088FF]/35 bg-[#081226] px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300">
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
          <span className="inline-flex items-center gap-1.5 font-semibold text-white">
            <ShieldCheck className="w-3.5 h-3.5 text-[#38BDF8]" />
            Real Auction Rules:
          </span>
          <span className="inline-flex items-center gap-1 text-amber-200">
            <Flame className="w-3.5 h-3.5 text-[#FF5733]" />
            <strong>{AUCTION_EXTENSION_WINDOW_SECONDS}s Anti-Sniping Soft-Close:</strong> Any bid in the final {AUCTION_EXTENSION_WINDOW_SECONDS}s resets the lot clock to 00:{String(AUCTION_EXTENSION_RESET_SECONDS).padStart(2, '0')}
          </span>
          <span className="text-slate-400">·</span>
          <span>Binding bids (funds escrowed while leading, released if outbid)</span>
          <span className="text-slate-400">·</span>
          <span>Strict min. increment &amp; jump bids allowed</span>
        </div>
      </div>

      {/* Main Split: Left 8 Cols Live User Auction Lots | Right 4 Cols Sell Player + Scout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-4">
        {/* LIVE USER-ONLY AUCTIONS */}
        <div className="xl:col-span-8 space-y-3">
          {/* Filters & Stats Ribbon */}
          <div className="rounded-xl border border-[#1B2D52] bg-[#0D1629] p-3 flex flex-wrap items-center justify-between gap-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              {(['ALL', 'GK', 'DEF', 'MID', 'FWD'] as const).map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => setPosFilter(pos)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border transition-colors ${
                    posFilter === pos
                      ? 'bg-[#0088FF] border-[#0088FF] text-white'
                      : 'bg-[#070D1B] border-[#1B2D52] text-slate-300 hover:border-[#0088FF]/60'
                  }`}
                >
                  {pos}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'ALL', label: `All (${allAuctions.length})` },
                  { id: 'user', label: `User Listed (${userListedCount})` },
                  { id: 'generated', label: 'Fresh Pool' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setSourceFilter(tab.id)}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                    sourceFilter === tab.id
                      ? 'bg-[#FF2800]/20 border-[#FF2800] text-white'
                      : 'bg-[#070D1B] border-[#1B2D52] text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'ALL', label: '±5 OVR' },
                  { id: 'UP', label: '+1..+5' },
                  { id: 'EVEN', label: '≈ Team' },
                  { id: 'DOWN', label: '-1..-5' },
                ] as const
              ).map((b) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setOvrBandFilter(b.id)}
                  className={`px-2 py-1 rounded-lg text-[11px] font-mono border transition-colors ${
                    ovrBandFilter === b.id
                      ? 'bg-[#0088FF]/20 border-[#0088FF] text-[#38BDF8]'
                      : 'bg-[#070D1B] border-[#1B2D52] text-slate-400 hover:text-white'
                  }`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          </div>

          {/* Info strip */}
          <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <Users className="w-3.5 h-3.5 text-[#38BDF8]" />
              <span>
                Live head-to-head bidding against competing managers ·{' '}
                <strong className="text-white">{myActiveBidsCount}</strong> active lead(s)
              </span>
            </span>
            <span className="font-mono text-[11px] text-slate-400">
              Cycle: {AUCTION_CYCLE_SECONDS / 60}m · Soft-close: +{AUCTION_EXTENSION_RESET_SECONDS}s
            </span>
          </div>

          {/* Auction Grid */}
          {filteredAuctions.length === 0 ? (
            <div className="rounded-xl border border-[#1B2D52] bg-[#0D1629] p-8 text-center space-y-2">
              <Gavel className="w-7 h-7 text-slate-500 mx-auto" />
              <div className="text-sm font-semibold text-white">No auction lots match this filter</div>
              <p className="text-xs text-slate-400">
                Try switching filters or wait {cycleInfo.formattedCountdown} for the next fresh 4-minute player wave.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredAuctions.map((lot) => {
                const secsLeft = getLotSecondsLeft(lot);
                const inSoftCloseZone = secsLeft > 0 && secsLeft <= AUCTION_EXTENSION_WINDOW_SECONDS;
                const extensionCount = lot.extensionCount ?? 0;
                const isOwnListing =
                  Boolean(lot.isUserListing) ||
                  lot.sellerClubId === club.id ||
                  Boolean(currentUserUid && lot.sellerUid === currentUserUid);
                const hasRealBid =
                  Boolean(lot.highestBidder) &&
                  lot.highestBidder !== 'No Bids Yet' &&
                  lot.highestBidder !== 'Open Lot';
                const userLeads =
                  hasRealBid &&
                  (lot.highestBidder === club.name ||
                    Boolean(currentUserUid && lot.highestBidderUid === currentUserUid));
                const nextBidAmount = hasRealBid
                  ? lot.currentBid + lot.minIncrement
                  : lot.askingPrice;
                const jumpBid2x = nextBidAmount + lot.minIncrement;
                const jumpBid5x = nextBidAmount + lot.minIncrement * 4;
                const canAffordMin = availableBiddingBudget >= nextBidAmount;
                const canAfford2x = availableBiddingBudget >= jumpBid2x;
                const canAfford5x = availableBiddingBudget >= jumpBid5x;
                const ovrDiff = lot.player.rating - teamAvgOvr;
                const isUserMarketLot = lot.source === 'user' || Boolean(lot.isUserListing);
                const estVal = lot.estimatedValue ?? lot.player.value;
                const bidCount = lot.bidCount ?? (hasRealBid ? 1 : 0);

                return (
                  <div
                    key={lot.id}
                    className={`rounded-xl border p-3.5 flex flex-col justify-between gap-3 transition-colors ${
                      inSoftCloseZone
                        ? 'border-[#FF2800] bg-gradient-to-b from-[#FF2800]/15 to-[#0D1629] shadow-lg shadow-[#FF2800]/10'
                        : userLeads
                        ? 'border-emerald-500/60 bg-gradient-to-b from-emerald-500/10 to-[#0D1629]'
                        : isOwnListing
                        ? 'border-[#0088FF]/60 bg-gradient-to-b from-[#0088FF]/10 to-[#0D1629]'
                        : 'border-[#1B2D52] bg-[#0D1629] hover:border-[#0088FF]/50'
                    }`}
                  >
                    {/* Top Row: Player Info + Timer */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span
                            className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded ${
                              isUserMarketLot
                                ? 'bg-[#FF2800]/20 text-[#FF8A75] border border-[#FF2800]/40'
                                : 'bg-[#0088FF]/15 text-[#38BDF8] border border-[#0088FF]/35'
                            }`}
                          >
                            {isOwnListing
                              ? 'YOUR LISTING'
                              : isUserMarketLot
                              ? 'USER SELLER'
                              : 'FRESH LOT'}
                          </span>
                          <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-slate-800 text-slate-200">
                            {lot.player.position}
                          </span>
                          {lot.player.isWonderkid && (
                            <SpecialPlayerTag
                              label="PRODIGY"
                              className="px-1.5 py-0.5 rounded bg-[#FF2800]/15 border border-[#FF2800]/45"
                            />
                          )}
                          {extensionCount > 0 && (
                            <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-400/45">
                              OT ×{extensionCount}
                            </span>
                          )}
                        </div>

                        <h3 className="text-sm font-bold text-white truncate mt-1">
                          {lot.player.name}
                        </h3>
                        <div className="text-[11px] text-slate-400 truncate">
                          {lot.player.nationality} · Age {lot.player.age} · Seller:{' '}
                          <span className="text-slate-200">{lot.sellingClub}</span>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <div
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md font-mono text-xs font-bold tabular-nums border ${
                            inSoftCloseZone
                              ? 'bg-[#FF2800]/25 border-[#FF2800] text-[#FFD0C7] animate-pulse'
                              : 'bg-[#070D1B] border-[#1B2D52] text-white'
                          }`}
                        >
                          <Clock className="w-3 h-3 text-[#FF5733]" />
                          <span className={secsLeft <= 30 ? 'text-[#FF5733]' : 'text-white'}>
                            {formatSecCountdown(secsLeft)}
                          </span>
                        </div>
                        {inSoftCloseZone && (
                          <div className="text-[9px] font-mono font-bold uppercase text-[#FF7A63] mt-0.5">
                            +10s on new bid
                          </div>
                        )}
                        <div className="mt-1 flex items-center justify-end gap-1.5 font-mono text-xs tabular-nums">
                          <span className="text-[#38BDF8] font-bold">OVR {lot.player.rating}</span>
                          <span className="text-slate-500">/</span>
                          <span className="text-emerald-400">POT {lot.player.potential}</span>
                        </div>
                        <div
                          className={`text-[10px] font-mono ${
                            ovrDiff > 0
                              ? 'text-emerald-400'
                              : ovrDiff < 0
                              ? 'text-amber-300'
                              : 'text-slate-400'
                          }`}
                        >
                          {ovrDiff > 0 ? `+${ovrDiff}` : ovrDiff} vs Squad OVR
                        </div>
                      </div>
                    </div>

                    {/* Price & Highest Bidder Box */}
                    <div className="rounded-lg bg-[#070D1B] border border-[#1B2D52] p-2.5 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-400">
                          {hasRealBid ? `Current High Bid (${bidCount})` : 'Opening Reserve Ask'}
                        </span>
                        <span className="font-mono font-bold text-white tabular-nums">
                          {formatMoney(hasRealBid ? lot.currentBid : lot.askingPrice)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500">
                          Est. Value · Min Step {formatMoney(lot.minIncrement)}
                        </span>
                        <span className="font-mono text-slate-300 tabular-nums">
                          {formatMoney(estVal)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-[11px] pt-1 border-t border-[#1B2D52]/80">
                        <span className="text-slate-400">Highest User Bidder</span>
                        <span
                          className={`font-semibold truncate max-w-[170px] ${
                            userLeads
                              ? 'text-emerald-400'
                              : hasRealBid
                              ? 'text-[#38BDF8]'
                              : 'text-slate-500'
                          }`}
                        >
                          {userLeads ? 'YOU LEAD (ESCROWED)' : hasRealBid ? lot.highestBidder : 'No Bids Yet'}
                        </span>
                      </div>
                    </div>

                    {/* Action Area */}
                    {isOwnListing ? (
                      <div className="w-full py-2 px-3 rounded-lg bg-[#0088FF]/15 border border-[#0088FF]/45 text-center text-xs font-semibold text-[#38BDF8]">
                        {hasRealBid
                          ? `User Bid Active · You receive 100% (${formatMoney(lot.currentBid)}) at 00:00`
                          : 'Live on User Market · Waiting for human bids (100% payout)'}
                      </div>
                    ) : userLeads ? (
                      <div className="w-full py-2 px-3 rounded-lg bg-emerald-500/15 border border-emerald-500/45 text-center text-xs font-bold text-emerald-300 flex items-center justify-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>
                          Leading at {formatMoney(lot.currentBid)} ·{' '}
                          {inSoftCloseZone ? 'Final 10s!' : 'Wins at 00:00'}
                        </span>
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <button
                          type="button"
                          disabled={!canAffordMin || secsLeft <= 0}
                          onClick={() => onPlaceBid(lot.id, nextBidAmount)}
                          className="w-full py-2 px-3 rounded-lg bg-gradient-to-r from-[#0088FF] to-[#FF2800] hover:brightness-110 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                        >
                          <Gavel className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {secsLeft <= 0
                              ? 'Auction Closed (Settling...)'
                              : !canAffordMin
                              ? `Need ${formatMoney(nextBidAmount)} Available`
                              : hasRealBid
                              ? `Bid ${formatMoney(nextBidAmount)}${inSoftCloseZone ? ' (+10s)' : ''}`
                              : `Open Bid · ${formatMoney(nextBidAmount)}${inSoftCloseZone ? ' (+10s)' : ''}`}
                          </span>
                        </button>

                        {/* Real Auction Jump Bids (+2x / +5x Increment) */}
                        {secsLeft > 0 && canAfford2x && (
                          <div className="grid grid-cols-2 gap-1.5">
                            <button
                              type="button"
                              onClick={() => onPlaceBid(lot.id, jumpBid2x)}
                              className="py-1 px-2 rounded-md border border-[#1B2D52] bg-[#070D1B] hover:border-[#0088FF] text-[10px] font-mono font-semibold text-slate-300 hover:text-white transition-colors"
                            >
                              Jump +2× · {formatMoney(jumpBid2x)}
                            </button>
                            <button
                              type="button"
                              disabled={!canAfford5x}
                              onClick={() => onPlaceBid(lot.id, jumpBid5x)}
                              className="py-1 px-2 rounded-md border border-[#1B2D52] bg-[#070D1B] hover:border-[#FF5733] disabled:opacity-40 disabled:cursor-not-allowed text-[10px] font-mono font-semibold text-slate-300 hover:text-white transition-colors"
                            >
                              Jump +5× · {formatMoney(jumpBid5x)}
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* RIGHT COLUMN: SELL PLAYER (ESTIMATED PRICE + ASK MORE) & SCOUT */}
        <div className="xl:col-span-4 space-y-4">
          {/* Seller Auction Listing Desk */}
          <div className="rounded-xl border border-[#1B2D52] bg-[#0D1629] p-4 space-y-3.5">
            <div className="flex items-center justify-between gap-2 border-b border-[#1B2D52] pb-2.5">
              <div className="flex items-center gap-2">
                <Tag className="w-4 h-4 text-[#FF5733]" />
                <h3 className="font-display text-lg font-bold text-white">
                  Sell Player on Auction
                </h3>
              </div>
              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300">
                100% TO SELLER
              </span>
            </div>

            <p className="text-xs text-slate-300 leading-relaxed">
              See your player&apos;s estimated market value, then set your opening reserve price — you can ask for more money to test competing managers. You keep <strong className="text-white">100%</strong> of the final sale. Players over age {MAX_SELLABLE_AGE} retire at season end and cannot be sold.
            </p>

            {/* Squad Selector (Age <= 31 Only) */}
            <div className="space-y-1.5">
              <label className="text-[11px] font-mono uppercase text-slate-400 block">
                Select Squad Player (Age ≤ {MAX_SELLABLE_AGE} · {sellableSquad.length} eligible · min 14 in squad)
              </label>
              <select
                value={selectedSellId}
                onChange={(e) => handleSelectSellPlayer(e.target.value)}
                className="w-full h-10 px-3 rounded-lg bg-[#070D1B] border border-[#1B2D52] focus:border-[#0088FF] text-xs font-semibold text-white focus:outline-none"
              >
                <option value="">Choose an eligible player (age ≤ {MAX_SELLABLE_AGE}) to auction...</option>
                {sellableSquad.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.position} · {p.name} (OVR {p.rating}, Age {p.age}) — Est. {formatMoney(p.value)}
                  </option>
                ))}
              </select>
            </div>

            {/* Retiring Veterans (Age 32+) — Cannot Be Sold, Can Retire Early Mid-Season */}
            {retiringVeterans.length > 0 && (
              <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-3 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-amber-200">
                    Age {RETIRE_AGE}+ Veterans (Not Sellable)
                  </span>
                  <span className="text-[10px] font-mono text-amber-300">
                    Early Retire Achievement
                  </span>
                </div>
                <p className="text-[11px] text-amber-100/85 leading-relaxed">
                  Players aged {RETIRE_AGE}+ retire at the end of the season and cannot be transferred. Retire them early mid-season for a Farewell Bonus &amp; achievement progress.
                </p>
                <div className="space-y-1.5">
                  {retiringVeterans.map((vet) => (
                    <div
                      key={vet.id}
                      className="flex items-center justify-between gap-2 rounded-lg bg-[#070D1B] border border-amber-400/30 px-2.5 py-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">
                          {vet.position} · {vet.name}
                        </div>
                        <div className="text-[10px] font-mono text-slate-400">
                          Age {vet.age} · OVR {vet.rating}
                        </div>
                      </div>
                      {onRetirePlayerEarly && club.squad.length > 14 ? (
                        confirmRetireId === vet.id ? (
                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                onRetirePlayerEarly(vet.id);
                                setConfirmRetireId(null);
                              }}
                              className="px-2 py-1 rounded bg-amber-400 text-slate-950 text-[11px] font-bold hover:bg-amber-300"
                            >
                              Confirm
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmRetireId(null)}
                              className="px-2 py-1 rounded border border-slate-700 text-slate-300 text-[11px]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setConfirmRetireId(vet.id)}
                            className="px-2.5 py-1 rounded-md bg-amber-500/20 border border-amber-400/50 text-amber-200 hover:bg-amber-400 hover:text-slate-950 text-[11px] font-bold transition-colors shrink-0"
                          >
                            Retire Early
                          </button>
                        )
                      ) : (
                        <span className="text-[10px] font-mono text-slate-500">Min 14 squad</span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedSellPlayer && (
              <div className="rounded-xl border border-[#0088FF]/45 bg-[#070D1B] p-3.5 space-y-3">
                {/* Player Valuation Summary */}
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-bold text-white">{selectedSellPlayer.name}</div>
                    <div className="text-[11px] text-slate-400">
                      {selectedSellPlayer.position} · OVR {selectedSellPlayer.rating} / POT{' '}
                      {selectedSellPlayer.potential} · Age {selectedSellPlayer.age}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[10px] font-mono uppercase text-slate-400">
                      Estimated Value
                    </div>
                    <div className="font-mono text-sm font-bold text-[#38BDF8] tabular-nums">
                      {formatMoney(estimatedPrice)}
                    </div>
                  </div>
                </div>

                {/* Quick Ask Presets (including asking MORE money!) */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-slate-400 font-medium">Set Opening Asking Price</span>
                    <span
                      className={`font-mono font-bold ${
                        askDiffPct > 0
                          ? 'text-amber-300'
                          : askDiffPct < 0
                          ? 'text-emerald-300'
                          : 'text-[#38BDF8]'
                      }`}
                    >
                      {askDiffPct > 0 ? `+${askDiffPct}% above est.` : askDiffPct < 0 ? `${askDiffPct}% quick sale` : 'Fair market est.'}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5">
                    {SELLER_ASK_PRESETS.map((preset) => {
                      const active = customAskInput.trim() === '' && customAskMultiplier === preset.mult;
                      return (
                        <button
                          key={preset.label}
                          type="button"
                          onClick={() => handleApplyPreset(preset.mult)}
                          className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold transition-colors ${
                            active
                              ? 'border-[#FF2800] bg-[#FF2800]/20 text-white'
                              : 'border-[#1B2D52] bg-[#0D1629] text-slate-300 hover:border-[#0088FF]/60'
                          }`}
                        >
                          {preset.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Slider to ask up to 200% of estimated price */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-mono text-slate-400">
                    <span>Fine-Tune Ask (80% – 200%)</span>
                    <span className="text-white font-bold tabular-nums">
                      {formatMoney(computedAskPrice)}
                    </span>
                  </div>
                  <input
                    type="range"
                    min={80}
                    max={200}
                    step={5}
                    value={Math.round(customAskMultiplier * 100)}
                    onChange={(e) => {
                      setCustomAskMultiplier(Number(e.target.value) / 100);
                      setCustomAskInput('');
                    }}
                    className="w-full accent-[#0088FF] cursor-pointer"
                  />
                </div>

                {/* Direct Custom EUR Input */}
                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase text-slate-400 block">
                    Or Enter Custom Asking Price (€)
                  </label>
                  <input
                    type="number"
                    min={50000}
                    step={50000}
                    placeholder={String(computedAskPrice)}
                    value={customAskInput}
                    onChange={(e) => setCustomAskInput(e.target.value)}
                    className="w-full h-9 px-3 rounded-lg bg-[#0D1629] border border-[#1B2D52] focus:border-[#0088FF] text-xs font-mono font-bold text-white focus:outline-none"
                  />
                </div>

                {/* Seller Payout Breakdown */}
                <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/35 px-3 py-2 flex items-center justify-between text-xs">
                  <span className="text-emerald-200 flex items-center gap-1.5">
                    <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
                    <span>Your 100% Min. Payout</span>
                  </span>
                  <span className="font-mono font-bold text-emerald-300 tabular-nums">
                    {formatMoney(computedAskPrice)}
                  </span>
                </div>

                <button
                  type="button"
                  disabled={club.squad.length <= 14}
                  onClick={handlePublishListing}
                  className="w-full py-2.5 px-3 rounded-lg bg-gradient-to-r from-[#0088FF] to-[#FF2800] hover:brightness-110 disabled:from-slate-800 disabled:to-slate-800 disabled:text-slate-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                >
                  <ArrowUpRight className="w-4 h-4" />
                  <span>
                    {club.squad.length <= 14
                      ? 'Minimum 14 Squad Players Required'
                      : `List on 4-Min User Auction · ${formatMoney(computedAskPrice)}`}
                  </span>
                </button>
              </div>
            )}
          </div>

          {/* Global Prodigy Scout Mission -> Adds to Live Auction */}
          <div className="rounded-xl border border-[#1B2D52] bg-[#0D1629] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Binoculars className="w-4 h-4 text-[#38BDF8]" />
                <h3 className="font-display text-lg font-bold text-white flex items-center gap-1.5">
                  <span>Scout New Auction Talent</span>
                  <HelpTip
                    title="Prodigy Scout Mission"
                    text="Send your chief scout for €350K (or free via Video Perks) to uncover a young red PRODIGY for your chosen position and place them directly into the live 4-minute auction. Any bid in the last 10 seconds extends the timer."
                    align="right"
                  />
                </h3>
              </div>
              <span className="text-[11px] font-mono text-[#38BDF8]">€350K</span>
            </div>
            <p className="text-xs text-slate-400">
              Dispatch your chief scout to uncover a high-potential <span className="font-special-player">PRODIGY</span> and drop them straight into the live 4-minute auction.
            </p>
            <div className="grid grid-cols-4 gap-1.5">
              {(['GK', 'DEF', 'MID', 'FWD'] as Position[]).map((pos) => (
                <button
                  key={pos}
                  type="button"
                  onClick={() => setScoutPos(pos)}
                  className={`py-1.5 rounded-lg border text-xs font-mono font-bold transition-colors ${
                    scoutPos === pos
                      ? 'border-[#0088FF] bg-[#0088FF]/20 text-white'
                      : 'border-[#1B2D52] bg-[#070D1B] text-slate-400 hover:text-white'
                  }`}
                >
                  {pos}
                </button>
              ))}
            </div>
            <button
              type="button"
              disabled={career.scoutCooldown || availableBiddingBudget < 350_000}
              onClick={() => onRunScout(scoutPos)}
              className="w-full py-2 px-3 rounded-lg bg-[#0088FF] hover:bg-[#009DFF] disabled:bg-slate-800 disabled:text-slate-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 transition-colors"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {career.scoutCooldown
                  ? 'Scout Cooldown (Next Round)'
                  : `Scout ${scoutPos} Prodigy · €350K`}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
