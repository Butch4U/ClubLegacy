import React, { useMemo, useState } from 'react';
import { Loader2, PlaySquare, ShoppingBag, X, Zap } from 'lucide-react';
import { formatMoney } from '../data/assets';
import {
  BOOST_SHOT_ACTIONS,
  BOOST_SHOT_PACKS,
  BoostShotType,
  getPlayerShirtNumber,
  getStaminaDotColor,
} from '../data/clubExtras';
import { STORE_BOOST_PACKS } from '../data/liveOpsCatalog';
import { PlayProductSku } from '../services/playBilling';
import { Club, Player } from '../types/game';

interface BoostShotsModalProps {
  open: boolean;
  club: Club;
  boostShots: number;
  initialPlayerId?: string | null;
  videoBoostsRemaining: number;
  onClose: () => void;
  onApplyBoostShot: (playerId: string, type: BoostShotType) => void;
  onBuyBoostPack: (packId: string) => void;
  onBuyPaidBoostPack?: (packId: PlayProductSku) => Promise<void> | void;
  onWatchVideoForShots: () => void;
}

export const BoostShotVialIcon: React.FC<{ size?: number; count?: number }> = ({
  size = 38,
  count = 1,
}) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 48 48"
    fill="none"
    aria-hidden="true"
    className="shrink-0"
  >
    {/* Background pack glow */}
    <rect x="6" y="4" width="36" height="40" rx="8" fill="#0B1117" stroke="#10B981" strokeOpacity="0.45" />
    {count >= 3 && (
      <>
        <g transform="translate(-8, 2) rotate(-10 24 24)" opacity="0.72">
          <rect x="19" y="13" width="10" height="24" rx="4" fill="#064E3B" stroke="#34D399" strokeWidth="1.2" />
          <rect x="21" y="9" width="6" height="4" rx="1" fill="#A7F3D0" />
        </g>
        <g transform="translate(8, 2) rotate(10 24 24)" opacity="0.72">
          <rect x="19" y="13" width="10" height="24" rx="4" fill="#064E3B" stroke="#34D399" strokeWidth="1.2" />
          <rect x="21" y="9" width="6" height="4" rx="1" fill="#A7F3D0" />
        </g>
      </>
    )}
    {/* Center hero energy shot tube */}
    <rect x="17.5" y="12" width="13" height="26" rx="5" fill="#065F46" stroke="#34D399" strokeWidth="1.6" />
    <rect x="19.5" y="18" width="9" height="17" rx="3" fill="#10B981" />
    <rect x="20.5" y="7" width="7" height="5" rx="1.5" fill="#ECFDF5" />
    <path
      d="M25.5 20L21.5 26.5H24.3L22.8 32L27 25.2H24.2L25.5 20Z"
      fill="#022C22"
    />
  </svg>
);

export const BoostShotsModal: React.FC<BoostShotsModalProps> = ({
  open,
  club,
  boostShots,
  initialPlayerId,
  videoBoostsRemaining,
  onClose,
  onApplyBoostShot,
  onBuyBoostPack,
  onBuyPaidBoostPack,
  onWatchVideoForShots,
}) => {
  const [tab, setTab] = useState<'players' | 'packs'>('players');
  const [filter, setFilter] = useState<'xi' | 'tired' | 'all'>('xi');
  const [selectedPlayerId, setSelectedPlayerId] = useState<string>(
    initialPlayerId || club.startingIds[0] || club.squad[0]?.id || ''
  );
  const [confirmPaidSku, setConfirmPaidSku] = useState<PlayProductSku | null>(null);
  const [buyingPaidSku, setBuyingPaidSku] = useState<PlayProductSku | null>(null);

  React.useEffect(() => {
    if (open) {
      if (initialPlayerId) {
        setSelectedPlayerId(initialPlayerId);
        setFilter('all');
        setTab('players');
      } else if (!club.squad.some((p) => p.id === selectedPlayerId)) {
        setSelectedPlayerId(club.startingIds[0] || club.squad[0]?.id || '');
      }
    }
  }, [open, initialPlayerId, club.squad, club.startingIds, selectedPlayerId]);

  const playerIndexMap = useMemo(() => {
    const map = new Map<string, number>();
    club.squad.forEach((p, idx) => map.set(p.id, idx));
    return map;
  }, [club.squad]);

  const visiblePlayers = useMemo(() => {
    let list: Player[] = [...club.squad];
    if (filter === 'xi') {
      list = list.filter((p) => club.startingIds.includes(p.id));
    } else if (filter === 'tired') {
      list = list.sort((a, b) => a.stamina - b.stamina);
    }
    if (filter !== 'tired') {
      list.sort((a, b) => b.rating - a.rating);
    }
    return list;
  }, [club.squad, club.startingIds, filter]);

  const activePlayer =
    club.squad.find((p) => p.id === selectedPlayerId) ?? visiblePlayers[0] ?? club.squad[0];

  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="boost-shots-title"
      className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-3 overflow-y-auto"
    >
      <div className="w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-xl border border-[#0088FF]/45 bg-[#0C1426] shadow-2xl my-auto">
        {/* Header */}
        <div className="px-5 py-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <BoostShotVialIcon size={42} count={3} />
            <div>
              <p className="text-xs font-mono text-emerald-400">
                Sports Science Lab · Matchday Energy Packs
              </p>
              <h3 id="boost-shots-title" className="font-display text-2xl font-bold text-white leading-tight">
                Boost Shots Station
              </h3>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="px-3.5 py-2 rounded-lg bg-[#0B1117] border border-emerald-500/35 flex items-center gap-2">
              <Zap className="w-4 h-4 text-emerald-400" />
              <span className="font-mono text-sm font-bold text-white tabular-nums">
                {boostShots}
              </span>
              <span className="text-xs text-slate-400">Shots Available</span>
            </div>

            <div className="flex items-center p-1 rounded-lg bg-[#0B1117] border border-slate-800">
              <button
                type="button"
                onClick={() => setTab('players')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                  tab === 'players'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Boost Players
              </button>
              <button
                type="button"
                onClick={() => setTab('packs')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap flex items-center gap-1.5 ${
                  tab === 'packs'
                    ? 'bg-emerald-500 text-slate-950'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5" />
                Refill Packs
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Boost Shots modal"
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 max-h-[75vh] overflow-y-auto">
          {tab === 'players' ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Left: Squad Roster Picker (6 cols) */}
              <div className="lg:col-span-6 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-semibold text-slate-300">Select Player to Boost</div>
                  <div className="flex items-center p-0.5 rounded-md bg-[#0B1117] border border-slate-800 text-[11px]">
                    {([
                      { id: 'xi', label: 'Starting XI' },
                      { id: 'tired', label: 'Lowest STA' },
                      { id: 'all', label: 'Full Squad' },
                    ] as const).map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => setFilter(f.id)}
                        className={`px-2.5 py-1 rounded transition-colors ${
                          filter === f.id
                            ? 'bg-slate-800 text-white font-semibold'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-1.5 max-h-[380px] overflow-y-auto pr-1">
                  {visiblePlayers.map((p) => {
                    const selected = activePlayer?.id === p.id;
                    const shirtNum = getPlayerShirtNumber(p, playerIndexMap.get(p.id) ?? 0);
                    const dotColor = getStaminaDotColor(p.stamina);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => setSelectedPlayerId(p.id)}
                        className={`w-full px-3 py-2.5 rounded-lg border text-left flex items-center justify-between gap-3 transition-colors ${
                          selected
                            ? 'border-emerald-500 bg-emerald-500/12'
                            : 'border-slate-800 bg-[#0B1117] hover:border-slate-700'
                        }`}
                      >
                        <div className="min-w-0 flex items-center gap-2.5">
                          <span className="font-mono text-xs text-slate-400 w-7 tabular-nums">
                            #{shirtNum}
                          </span>
                          <span className="font-mono text-xs font-semibold text-emerald-400 w-8">
                            {p.position}
                          </span>
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-white truncate flex items-center gap-1.5">
                              <span>{p.name}</span>
                              {(p.matchBoost ?? 0) > 0 && (
                                <span className="text-[11px] font-mono text-emerald-400">
                                  +{p.matchBoost} OVR
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                              OVR {p.rating} · Form {p.form.toFixed(1)} · Morale {p.morale}%
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0 font-mono text-xs tabular-nums">
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: dotColor }}
                          />
                          <span className={p.stamina < 65 ? 'text-amber-400 font-semibold' : 'text-slate-200'}>
                            {p.stamina}%
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Right: Active Player + 3 Boost Shot Cards (6 cols) */}
              <div className="lg:col-span-6 space-y-4">
                {activePlayer && (
                  <div className="rounded-lg border border-slate-800 bg-[#0B1117] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-3">
                      <div>
                        <div className="text-xs font-mono text-emerald-400">
                          #{getPlayerShirtNumber(activePlayer, playerIndexMap.get(activePlayer.id) ?? 0)} · {activePlayer.position} · Age {activePlayer.age}
                        </div>
                        <h4 className="font-display text-2xl font-bold text-white leading-tight mt-0.5">
                          {activePlayer.name}
                        </h4>
                      </div>
                      <div className="text-right">
                        <div className="text-[11px] text-slate-400">Effective OVR</div>
                        <div className="font-mono text-2xl font-bold text-white tabular-nums">
                          {activePlayer.rating + (activePlayer.matchBoost ?? 0)}
                          {(activePlayer.matchBoost ?? 0) > 0 && (
                            <span className="text-xs text-emerald-400 ml-1">
                              (+{activePlayer.matchBoost})
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-3 gap-2 text-xs font-mono pt-1 border-t border-slate-800">
                      <div>
                        <span className="text-slate-400">Stamina: </span>
                        <strong className="text-white tabular-nums">{activePlayer.stamina}%</strong>
                      </div>
                      <div>
                        <span className="text-slate-400">Morale: </span>
                        <strong className="text-white tabular-nums">{activePlayer.morale}%</strong>
                      </div>
                      <div>
                        <span className="text-slate-400">Sharp: </span>
                        <strong className="text-emerald-400 tabular-nums">
                          {(activePlayer.sharpness ?? 2).toFixed(1)}/5
                        </strong>
                      </div>
                    </div>
                  </div>
                )}

                <div className="space-y-2.5">
                  {BOOST_SHOT_ACTIONS.map((action) => {
                    const alreadyFullSta = action.id === 'recovery' && (activePlayer?.stamina ?? 0) >= 100;
                    const alreadyOverdrive =
                      action.id === 'overdrive' && (activePlayer?.matchBoost ?? 0) >= 4;
                    const notEnough = boostShots < action.costShots;
                    const disabled = !activePlayer || notEnough || alreadyFullSta || alreadyOverdrive;

                    return (
                      <div
                        key={action.id}
                        className="rounded-lg border border-slate-800 bg-[#0B1117] p-3.5 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <BoostShotVialIcon size={36} count={action.costShots >= 2 ? 3 : 1} />
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-semibold text-white">{action.name}</span>
                              <span className="text-xs font-mono text-emerald-400">
                                {action.effectShort}
                              </span>
                            </div>
                            <p className="text-xs text-slate-400 mt-0.5 leading-snug">
                              {action.description}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={disabled}
                          onClick={() => activePlayer && onApplyBoostShot(activePlayer.id, action.id)}
                          className="px-3.5 py-2 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-xs hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
                        >
                          {alreadyFullSta
                            ? 'Full STA'
                            : alreadyOverdrive
                            ? 'Boosted'
                            : `Use ${action.costShots} Shot${action.costShots > 1 ? 's' : ''}`}
                        </button>
                      </div>
                    );
                  })}
                </div>

                {boostShots < 2 && (
                  <div className="rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 flex items-center justify-between gap-3">
                    <span className="text-xs text-emerald-200">
                      Running low on Boost Shots? Grab a free 3x Sponsor Shot Pack or restock in Refill Packs.
                    </span>
                    <button
                      type="button"
                      onClick={() => setTab('packs')}
                      className="px-3 py-1.5 rounded-md bg-emerald-500 text-slate-950 text-xs font-semibold whitespace-nowrap shrink-0"
                    >
                      Get Packs
                    </button>
                  </div>
                )}
              </div>
            </div>
          ) : (
            /* Refill Boost Shot Packs Tab */
            <div className="space-y-5">
              <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-400">
                <span>
                  Earn Boost Shots naturally from League Wins (+1), Club Ambitions (+4 to +6), Sponsor Signing Bonuses, or Club Lab Packs below.
                </span>
                <span className="font-mono text-emerald-400 tabular-nums">
                  Club Treasury: {formatMoney(club.budget)}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {/* Free Sponsor Video Shot Pack */}
                <div className="rounded-xl border border-emerald-500/40 bg-[#0B1117] p-5 flex flex-col justify-between gap-4">
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <BoostShotVialIcon size={46} count={3} />
                      <span className="font-mono text-2xl font-bold text-emerald-400 tabular-nums">
                        x3
                      </span>
                    </div>
                    <div>
                      <div className="text-base font-semibold text-white">Sponsor Shot Pack</div>
                      <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                        Watch a quick 5-second partner spot to claim 3 free Boost Shots for your dugout kit.
                      </p>
                    </div>
                  </div>

                  <div className="border-t border-slate-800 pt-3.5 space-y-2">
                    <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                      {videoBoostsRemaining} free pack{videoBoostsRemaining === 1 ? '' : 's'} remaining today
                    </div>
                    <button
                      type="button"
                      disabled={videoBoostsRemaining <= 0}
                      onClick={onWatchVideoForShots}
                      className="w-full py-2.5 px-4 rounded-lg bg-emerald-500 text-slate-950 font-semibold text-xs hover:bg-emerald-400 disabled:bg-slate-800 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap"
                    >
                      <PlaySquare className="w-3.5 h-3.5" />
                      {videoBoostsRemaining > 0 ? 'Watch Video · Free +3 Shots' : 'Daily Limit Reached'}
                    </button>
                  </div>
                </div>

                {/* Club Treasury Lab Packs */}
                {BOOST_SHOT_PACKS.map((pack) => {
                  const canAfford = club.budget >= pack.costCash;
                  return (
                    <div
                      key={pack.id}
                      className="rounded-xl border border-slate-800 bg-[#0B1117] p-5 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <BoostShotVialIcon size={46} count={3} />
                          <span className="font-mono text-2xl font-bold text-white tabular-nums">
                            x{pack.shots}
                          </span>
                        </div>
                        <div>
                          <div className="text-base font-semibold text-white">{pack.name}</div>
                          <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                            {pack.tagline}
                          </p>
                        </div>
                      </div>

                      <div className="border-t border-slate-800 pt-3.5 space-y-2">
                        <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                          {formatMoney(Math.round(pack.costCash / pack.shots))} per shot
                        </div>
                        <button
                          type="button"
                          disabled={!canAfford}
                          onClick={() => onBuyBoostPack(pack.id)}
                          className="w-full py-2.5 px-4 rounded-lg border border-emerald-500/40 bg-emerald-500/15 text-emerald-300 font-semibold text-xs hover:bg-emerald-500/25 disabled:border-slate-800 disabled:bg-slate-900 disabled:text-slate-500 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                        >
                          Order Pack · {formatMoney(pack.costCash)}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Paid Store Boost Shot Packs (€4.99 / €9.99 / €19.99) */}
              {onBuyPaidBoostPack && (
                <div className="pt-4 border-t border-slate-800 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs font-mono font-bold uppercase tracking-wider text-[#FF5733] flex items-center gap-1.5">
                      <Zap className="w-3.5 h-3.5" />
                      <span>Premium Google Play Boost Packs (€4.99 · €9.99 · €19.99)</span>
                    </div>
                    <span className="text-[11px] text-slate-400">Instant Boost Shots + Bonus Cash</span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                    {STORE_BOOST_PACKS.map((pack) => {
                      const isTop = pack.id === 'boost_pack_1999';
                      const isBusy = buyingPaidSku === pack.id;
                      return (
                        <div
                          key={pack.id}
                          className={`rounded-xl border-2 p-4 flex flex-col justify-between gap-3 ${
                            isTop
                              ? 'border-[#FF2800] bg-gradient-to-br from-[#230B14] to-[#0B1426]'
                              : 'border-[#0088FF]/55 bg-[#091224]'
                          }`}
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2">
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-[#FF2800]/20 text-[#FF7A63]">
                                {pack.badge}
                              </span>
                              <span className="font-mono text-lg font-extrabold text-[#38BDF8]">
                                +{pack.boostShots} Shots
                              </span>
                            </div>
                            <div className="text-sm font-bold text-white">{pack.title}</div>
                            <div className="text-[11px] text-slate-300">
                              Includes +{formatMoney(pack.cashAmount)} club cash
                              {pack.bonusPackOpens > 0
                                ? ` · ${pack.bonusPackOpens}x Collection Pull`
                                : ''}
                              {pack.fullMaintenancePass ? ' · 100% Campus Repair' : ''}
                            </div>
                          </div>

                          <button
                            type="button"
                            disabled={buyingPaidSku !== null}
                            onClick={() => setConfirmPaidSku(pack.id)}
                            className={`w-full py-2.5 rounded-lg text-xs font-bold text-white flex items-center justify-center gap-1.5 disabled:opacity-60 transition-all ${
                              isTop
                                ? 'bg-gradient-to-r from-[#FF2800] to-[#FF5733] hover:brightness-110'
                                : 'bg-gradient-to-r from-[#0088FF] to-[#FF2800] hover:brightness-110'
                            }`}
                          >
                            {isBusy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
                            <span>{isBusy ? 'Verifying...' : `Buy ${pack.priceEur}`}</span>
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {confirmPaidSku && (() => {
                    const pack = STORE_BOOST_PACKS.find((p) => p.id === confirmPaidSku);
                    if (!pack) return null;
                    return (
                      <div className="rounded-xl border border-[#FF2800]/65 bg-[#121C35] p-3.5 flex flex-wrap items-center justify-between gap-3">
                        <div className="text-xs text-slate-200">
                          Confirm <strong className="text-white">{pack.title} ({pack.priceEur})</strong> for{' '}
                          <strong className="text-[#FF7A63]">+{pack.boostShots} Boost Shots</strong> &amp;{' '}
                          <strong className="text-[#38BDF8]">+{formatMoney(pack.cashAmount)}</strong>?
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={buyingPaidSku !== null}
                            onClick={() => setConfirmPaidSku(null)}
                            className="px-3 py-1.5 rounded-lg border border-slate-700 text-xs text-slate-300 hover:bg-slate-800"
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            disabled={buyingPaidSku !== null}
                            onClick={async () => {
                              setBuyingPaidSku(pack.id);
                              try {
                                await onBuyPaidBoostPack(pack.id);
                              } finally {
                                setBuyingPaidSku(null);
                                setConfirmPaidSku(null);
                              }
                            }}
                            className="px-3.5 py-1.5 rounded-lg bg-[#FF2800] hover:bg-[#FF3D1A] text-white text-xs font-bold flex items-center gap-1.5"
                          >
                            {buyingPaidSku === pack.id && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                            <span>Confirm {pack.priceEur}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })()}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
