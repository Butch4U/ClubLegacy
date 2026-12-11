import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Copy,
  Loader2,
  Lock,
  Palette,
  RotateCcw,
  Shirt,
  Shuffle,
  Sparkles,
  Type,
  X,
} from 'lucide-react';
import {
  KIT_ADDON_DEFINITIONS,
  KIT_COLLARS,
  KIT_NUMBER_FONTS,
  KIT_PATTERNS,
  KIT_PRESETS,
  KIT_PRO_METALLIC_SWATCHES,
  KIT_SLEEVE_BADGES,
  KIT_SLEEVE_TRIMS,
  KIT_SWATCHES,
  createDefaultClubKits,
  getColorDistance,
  getReadableNumberColor,
  isKitAddonUnlocked,
  normalizeKitConfig,
} from '../data/kitCatalog';
import { PlayProductSku } from '../services/playBilling';
import {
  ActiveSponsorDeal,
  ClubKits,
  CrestConfig,
  KitAddonId,
  KitConfig,
  KitSlot,
} from '../types/game';
import { validateCleanText } from '../utils/contentFilter';
import { KitPreview } from './KitPreview';

interface KitDesignerModalProps {
  open: boolean;
  clubName: string;
  crest: CrestConfig;
  activeSponsor?: ActiveSponsorDeal | null;
  initialKits: ClubKits;
  unlockedAddons: KitAddonId[];
  onClose: () => void;
  onSaveKits: (kits: ClubKits) => void;
  onBuyKitAddon: (addonId: PlayProductSku) => Promise<void> | void;
}

const SLOT_META: { id: KitSlot; title: string; subtitle: string }[] = [
  { id: 'home', title: 'Home Kit', subtitle: 'Primary matchday strip' },
  { id: 'away', title: 'Away Kit', subtitle: 'Travelling contrast strip' },
  { id: 'third', title: '3rd Kit', subtitle: 'Clash backup & special nights' },
];

type ColorTarget =
  | 'primaryColor'
  | 'secondaryColor'
  | 'accentColor'
  | 'shortsColor'
  | 'socksColor'
  | 'numberColor';

const COLOR_TARGETS: { id: ColorTarget; label: string }[] = [
  { id: 'primaryColor', label: 'Primary' },
  { id: 'secondaryColor', label: 'Pattern' },
  { id: 'accentColor', label: 'Trim' },
  { id: 'shortsColor', label: 'Shorts' },
  { id: 'socksColor', label: 'Socks' },
  { id: 'numberColor', label: 'Number' },
];

export const KitDesignerModal: React.FC<KitDesignerModalProps> = ({
  open,
  clubName,
  crest,
  activeSponsor,
  initialKits,
  unlockedAddons,
  onClose,
  onSaveKits,
  onBuyKitAddon,
}) => {
  const [kits, setKits] = useState<ClubKits>(initialKits);
  const [activeSlot, setActiveSlot] = useState<KitSlot>('home');
  const [colorTarget, setColorTarget] = useState<ColorTarget>('primaryColor');
  const [confirmAddonId, setConfirmAddonId] = useState<KitAddonId | null>(null);
  const [purchasingAddonId, setPurchasingAddonId] = useState<KitAddonId | null>(null);
  const [sponsorError, setSponsorError] = useState<string | null>(null);

  // IMPORTANT: Only seed draft state when modal transitions from closed -> open.
  // App.tsx ticks `nowMs` every second; resetting on `initialKits` reference changes would wipe edits!
  const wasOpenRef = useRef(false);
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setKits({
        home: normalizeKitConfig(initialKits.home),
        away: normalizeKitConfig(initialKits.away),
        third: normalizeKitConfig(initialKits.third),
      });
      setActiveSlot('home');
      setColorTarget('primaryColor');
      setConfirmAddonId(null);
      setPurchasingAddonId(null);
      setSponsorError(null);
    }
    wasOpenRef.current = open;
  }, [open, initialKits]);

  if (!open) return null;

  const activeKit = kits[activeSlot];
  const hasPatternsAddon = isKitAddonUnlocked(unlockedAddons, 'kit_addon_patterns');
  const hasMetallicsAddon = isKitAddonUnlocked(unlockedAddons, 'kit_addon_metallics');
  const hasFinishesAddon = isKitAddonUnlocked(unlockedAddons, 'kit_addon_finishes');
  const hasPrintAddon = isKitAddonUnlocked(unlockedAddons, 'kit_addon_print');

  const updateActiveKit = (patch: Partial<KitConfig>) => {
    setKits((prev) => ({
      ...prev,
      [activeSlot]: normalizeKitConfig({ ...prev[activeSlot], ...patch }),
    }));
  };

  const handleApplyColor = (hex: string) => {
    const cleanHex = hex.startsWith('#') ? hex : `#${hex}`;
    const nextPatch: Partial<KitConfig> = { [colorTarget]: cleanHex };
    if (colorTarget === 'primaryColor') {
      nextPatch.numberColor = getReadableNumberColor(cleanHex);
    }
    updateActiveKit(nextPatch);
  };

  const handleRandomizeActive = () => {
    const unlockedPatterns = KIT_PATTERNS.filter((p) =>
      isKitAddonUnlocked(unlockedAddons, p.requiredAddon)
    );
    const unlockedCollars = KIT_COLLARS.filter((c) =>
      isKitAddonUnlocked(unlockedAddons, c.requiredAddon)
    );
    const palette = hasMetallicsAddon
      ? [...KIT_SWATCHES, ...KIT_PRO_METALLIC_SWATCHES.map((m) => m.hex)]
      : KIT_SWATCHES;
    const p1 = palette[Math.floor(Math.random() * palette.length)];
    let p2 = palette[Math.floor(Math.random() * palette.length)];
    if (p2 === p1) p2 = '#FFFFFF';
    const acc = palette[Math.floor(Math.random() * palette.length)];
    const pat = unlockedPatterns[Math.floor(Math.random() * unlockedPatterns.length)].id;
    const col = unlockedCollars[Math.floor(Math.random() * unlockedCollars.length)].id;
    const unlockedTrims = KIT_SLEEVE_TRIMS.filter((t) =>
      isKitAddonUnlocked(unlockedAddons, t.requiredAddon)
    );
    const unlockedBadges = KIT_SLEEVE_BADGES.filter((b) =>
      isKitAddonUnlocked(unlockedAddons, b.requiredAddon)
    );

    updateActiveKit({
      pattern: pat,
      primaryColor: p1,
      secondaryColor: p2,
      accentColor: acc,
      shortsColor: Math.random() > 0.5 ? p2 : '#0B1120',
      socksColor: p1,
      collar: col,
      numberColor: getReadableNumberColor(p1),
      sleeveTrim: unlockedTrims[Math.floor(Math.random() * unlockedTrims.length)].id,
      sleeveBadge: unlockedBadges[Math.floor(Math.random() * unlockedBadges.length)].id,
      fabricSheen: hasMetallicsAddon ? Math.random() > 0.4 : false,
    });
  };

  const handleResetActive = () => {
    const defaults = createDefaultClubKits(crest);
    setKits((prev) => ({
      ...prev,
      [activeSlot]: defaults[activeSlot],
    }));
    setSponsorError(null);
  };

  const handleCopyColorsToOtherSlots = () => {
    setKits((prev) => ({
      ...prev,
      home:
        activeSlot === 'home'
          ? prev.home
          : normalizeKitConfig({
              ...prev.home,
              sponsorText: activeKit.sponsorText,
              numberFont: activeKit.numberFont,
              sleeveBadge: activeKit.sleeveBadge,
            }),
      away:
        activeSlot === 'away'
          ? prev.away
          : normalizeKitConfig({
              ...prev.away,
              sponsorText: activeKit.sponsorText,
              numberFont: activeKit.numberFont,
              sleeveBadge: activeKit.sleeveBadge,
            }),
      third:
        activeSlot === 'third'
          ? prev.third
          : normalizeKitConfig({
              ...prev.third,
              sponsorText: activeKit.sponsorText,
              numberFont: activeKit.numberFont,
              sleeveBadge: activeKit.sleeveBadge,
            }),
    }));
  };

  const handleSponsorTextChange = (val: string) => {
    const trimmed = val.slice(0, 14);
    if (trimmed.trim().length > 0) {
      const check = validateCleanText(trimmed, 'Sponsor text');
      if (!check.ok) {
        setSponsorError(check.error ?? 'Keep sponsor text clean and respectful.');
      } else {
        setSponsorError(null);
      }
    } else {
      setSponsorError(null);
    }
    updateActiveKit({ sponsorText: trimmed });
  };

  const handleSaveAll = () => {
    for (const slot of ['home', 'away', 'third'] as KitSlot[]) {
      const text = (kits[slot].sponsorText ?? '').trim();
      if (text.length > 0) {
        const check = validateCleanText(text, `${slot.toUpperCase()} sponsor text`);
        if (!check.ok) {
          setActiveSlot(slot);
          setSponsorError(check.error ?? 'Inappropriate sponsor text is not allowed.');
          return;
        }
      }
    }
    setSponsorError(null);
    onSaveKits(kits);
  };

  const homeAwayDist = getColorDistance(kits.home.primaryColor, kits.away.primaryColor);
  const hasGoodContrast = homeAwayDist >= 115;
  const confirmAddon = confirmAddonId
    ? KIT_ADDON_DEFINITIONS.find((a) => a.id === confirmAddonId) ?? null
    : null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Club 3-Kit Designer Studio"
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
    >
      <div className="w-full max-w-5xl max-h-[94vh] rounded-2xl border-2 border-[#0088FF]/60 bg-[#081020] shadow-2xl shadow-[#0088FF]/20 flex flex-col overflow-hidden my-auto">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#1B2D52] bg-gradient-to-r from-[#0E1C3D] via-[#0B1325] to-[#230B14] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0088FF] to-[#FF2800] flex items-center justify-center text-white shadow-lg shrink-0">
              <Shirt className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#38BDF8]">
                Official 3-Kit Studio · {clubName}
              </div>
              <h2 className="font-display text-lg sm:text-xl font-bold text-white leading-tight truncate">
                Design Home, Away &amp; 3rd Kits
              </h2>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close kit designer"
            className="p-2 rounded-lg border border-[#1B2D52] text-slate-300 hover:text-white hover:bg-[#1B2D52] transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* LEFT: Live Preview + All 3 Active Kits Switcher + €2.00 Add-ons Panel */}
          <div className="lg:col-span-5 space-y-4">
            {/* Slot Tabs */}
            <div className="grid grid-cols-3 gap-2">
              {SLOT_META.map((slot) => {
                const active = activeSlot === slot.id;
                return (
                  <button
                    key={slot.id}
                    type="button"
                    onClick={() => setActiveSlot(slot.id)}
                    className={`rounded-xl border p-2 text-center transition-all flex flex-col items-center gap-1 ${
                      active
                        ? 'border-[#0088FF] bg-gradient-to-b from-[#0088FF]/25 to-[#FF2800]/10 text-white shadow-md'
                        : 'border-[#1B2D52] bg-[#0B1325] text-slate-300 hover:border-[#0088FF]/50'
                    }`}
                  >
                    <KitPreview kit={kits[slot.id]} crest={crest} activeSponsor={activeSponsor} size="sm" />
                    <span className="text-[11px] font-bold">{slot.title}</span>
                  </button>
                );
              })}
            </div>

            {/* Large Active Kit Stage */}
            <div className="rounded-2xl border border-[#1B2D52] bg-gradient-to-b from-[#0F1E3C] via-[#0A1326] to-[#070D1A] p-4 flex flex-col items-center justify-center gap-2.5">
              <div className="w-full flex items-center justify-between text-[11px] font-mono">
                <span className="text-[#38BDF8] font-bold uppercase">
                  Editing: {SLOT_META.find((s) => s.id === activeSlot)?.title}
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={handleResetActive}
                    className="px-2 py-1 rounded-lg bg-[#060B16] border border-[#1B2D52] hover:border-[#0088FF] text-slate-300 hover:text-white flex items-center gap-1 transition-colors"
                    title="Reset this slot to club default"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Reset</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleRandomizeActive}
                    className="px-2.5 py-1 rounded-lg bg-[#112040] hover:bg-[#193060] text-white flex items-center gap-1 transition-colors"
                  >
                    <Shuffle className="w-3 h-3" />
                    <span>Shuffle</span>
                  </button>
                </div>
              </div>

              <KitPreview
                kit={activeKit}
                crest={crest}
                activeSponsor={activeSponsor}
                shirtNumber={activeKit.previewNumber ?? 10}
                size="lg"
              />
              {activeSponsor && (
                <div className="text-[11px] font-mono text-[#38BDF8] text-center">
                  Active Sleeve Sponsor: <strong className="text-white">{activeSponsor.name}</strong>
                </div>
              )}

              <div
                className={`w-full rounded-lg border px-3 py-2 text-[11px] flex items-center justify-between gap-2 ${
                  hasGoodContrast
                    ? 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                    : 'border-amber-500/40 bg-amber-500/10 text-amber-300'
                }`}
              >
                <span>
                  {hasGoodContrast
                    ? 'Home & Away contrast is FIFA-clear; 3rd Kit auto-activates on clashes.'
                    : 'Tip: Pick a contrasting Away color so Home & Away are distinct.'}
                </span>
                <Check className="w-3.5 h-3.5 shrink-0" />
              </div>
            </div>

            {/* €2.00 Kit Modifier Pro Add-ons */}
            <div className="rounded-xl border border-[#0088FF]/45 bg-[#0B1428] p-3.5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono uppercase tracking-wider font-bold text-[#38BDF8] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-[#FF5733]" />
                  <span>Kit Studio Pro Add-ons (€2.00 Each)</span>
                </span>
                <span className="text-[10px] font-mono text-slate-400">
                  {unlockedAddons.length}/{KIT_ADDON_DEFINITIONS.length} Owned
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {KIT_ADDON_DEFINITIONS.map((addon) => {
                  const owned = isKitAddonUnlocked(unlockedAddons, addon.id);
                  const isBusy = purchasingAddonId === addon.id;
                  return (
                    <div
                      key={addon.id}
                      className={`rounded-lg border p-2.5 flex flex-col justify-between gap-2 ${
                        owned
                          ? 'border-emerald-500/45 bg-emerald-500/10'
                          : 'border-[#1B2D52] bg-[#070E1C]'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-xs font-bold text-white leading-tight">
                            {addon.shortLabel}
                          </span>
                          <span
                            className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded shrink-0 ${
                              owned
                                ? 'bg-emerald-500/20 text-emerald-300'
                                : 'bg-[#FF2800]/20 text-[#FF7A63]'
                            }`}
                          >
                            {owned ? 'OWNED' : addon.priceEur}
                          </span>
                        </div>
                        <p className="text-[10px] text-slate-400 mt-1 leading-snug">
                          {addon.summary}
                        </p>
                      </div>

                      {!owned && (
                        <button
                          type="button"
                          disabled={purchasingAddonId !== null}
                          onClick={() => setConfirmAddonId(addon.id)}
                          className="w-full py-1.5 rounded-lg bg-gradient-to-r from-[#0088FF] to-[#FF2800] hover:brightness-110 disabled:opacity-60 text-white text-[11px] font-bold flex items-center justify-center gap-1 transition-all"
                        >
                          {isBusy ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <Sparkles className="w-3 h-3" />
                          )}
                          <span>{isBusy ? 'Unlocking...' : `Unlock ${addon.priceEur}`}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>

              {/* Inline €2.00 Confirmation Box (No window.confirm!) */}
              {confirmAddon && (
                <div className="rounded-lg border-2 border-[#FF2800]/75 bg-[#131E38] p-3 space-y-2">
                  <div className="text-xs font-bold text-white">
                    Unlock {confirmAddon.title} ({confirmAddon.priceEur})
                  </div>
                  <p className="text-[11px] text-slate-300">
                    Permanent cosmetic studio upgrade across Home, Away &amp; 3rd Kits. Verified via Google Play Billing.
                  </p>
                  <div className="flex items-center justify-end gap-2">
                    <button
                      type="button"
                      disabled={purchasingAddonId !== null}
                      onClick={() => setConfirmAddonId(null)}
                      className="px-3 py-1.5 rounded-lg border border-[#1B2D52] text-[11px] font-semibold text-slate-300 hover:bg-[#1B2D52]"
                    >
                      Cancel
                    </button>
                    <button
                      type="button"
                      disabled={purchasingAddonId !== null}
                      onClick={async () => {
                        const target = confirmAddon.id;
                        setPurchasingAddonId(target);
                        try {
                          await onBuyKitAddon(target);
                        } finally {
                          setPurchasingAddonId(null);
                          setConfirmAddonId(null);
                        }
                      }}
                      className="px-3.5 py-1.5 rounded-lg bg-[#FF2800] hover:bg-[#FF3D1A] text-white text-[11px] font-bold flex items-center gap-1.5"
                    >
                      {purchasingAddonId === confirmAddon.id && (
                        <Loader2 className="w-3 h-3 animate-spin" />
                      )}
                      <span>Confirm {confirmAddon.priceEur}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* RIGHT: Full Controls (Presets, Patterns, Colors + Metallics, Collars + Finishes, Sponsor & Number Fonts) */}
          <div className="lg:col-span-7 space-y-4">
            {/* Quick Pro Presets */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                Quick Base Presets
              </div>
              <div className="flex flex-wrap gap-1.5">
                {KIT_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() =>
                      updateActiveKit({
                        ...preset.kit,
                        sponsorText: activeKit.sponsorText,
                        numberFont: activeKit.numberFont,
                        previewNumber: activeKit.previewNumber,
                      })
                    }
                    className="px-2.5 py-1.5 rounded-lg border border-[#1B2D52] bg-[#0B1325] hover:border-[#0088FF] text-xs font-semibold text-slate-200 flex items-center gap-1.5 transition-colors"
                  >
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white/30"
                      style={{
                        background: `linear-gradient(135deg, ${preset.kit.primaryColor}, ${preset.kit.secondaryColor})`,
                      }}
                    />
                    <span>{preset.name}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Jersey Patterns (10 Free + 4 €2.00 Pro) */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-slate-400">
                  Jersey Pattern (10 Free + 4 Pro)
                </span>
                {!hasPatternsAddon && (
                  <button
                    type="button"
                    onClick={() => setConfirmAddonId('kit_addon_patterns')}
                    className="text-[10px] font-mono font-bold text-[#FF7A63] hover:text-white underline"
                  >
                    Unlock Pro Patterns (€2.00)
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-1.5">
                {KIT_PATTERNS.map((pat) => {
                  const locked = !isKitAddonUnlocked(unlockedAddons, pat.requiredAddon);
                  const active = activeKit.pattern === pat.id;
                  return (
                    <button
                      key={pat.id}
                      type="button"
                      onClick={() => {
                        if (locked && pat.requiredAddon) {
                          setConfirmAddonId(pat.requiredAddon);
                          return;
                        }
                        updateActiveKit({ pattern: pat.id });
                      }}
                      className={`px-2.5 py-2 rounded-lg border text-xs font-semibold transition-all flex items-center justify-between gap-1 ${
                        active
                          ? 'border-[#0088FF] bg-[#0088FF]/20 text-white'
                          : locked
                          ? 'border-[#1B2D52] bg-[#060B16] text-slate-400 hover:border-[#FF2800]/60 hover:text-white'
                          : 'border-[#1B2D52] bg-[#0B1325] text-slate-300 hover:border-[#0088FF]/50 hover:text-white'
                      }`}
                    >
                      <span className="truncate">{pat.label}</span>
                      {locked && (
                        <span className="inline-flex items-center gap-0.5 text-[9px] font-mono text-[#FF7A63] shrink-0">
                          <Lock className="w-2.5 h-2.5" />
                          €2
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Color Zone Picker + Free Swatches + €2.00 Metallics, Hex Picker & Gloss Sheen */}
            <div className="rounded-xl border border-[#1B2D52] bg-[#0B1325] p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-slate-300 font-bold">
                  <Palette className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>Colors &amp; Fabric Finish</span>
                </div>

                {/* Fabric Gloss Sheen Toggle (€2.00 Metallic Pack) */}
                <button
                  type="button"
                  onClick={() => {
                    if (!hasMetallicsAddon) {
                      setConfirmAddonId('kit_addon_metallics');
                      return;
                    }
                    updateActiveKit({ fabricSheen: !activeKit.fabricSheen });
                  }}
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 transition-colors ${
                    activeKit.fabricSheen && hasMetallicsAddon
                      ? 'border-[#0088FF] bg-[#0088FF]/25 text-white'
                      : 'border-[#1B2D52] bg-[#060B16] text-slate-300 hover:border-[#0088FF]/60'
                  }`}
                >
                  {!hasMetallicsAddon && <Lock className="w-3 h-3 text-[#FF7A63]" />}
                  <span>
                    Gloss Sheen: {activeKit.fabricSheen && hasMetallicsAddon ? 'ON' : 'OFF'}
                  </span>
                </button>
              </div>

              {/* Zone selector buttons */}
              <div className="flex flex-wrap gap-1.5">
                {COLOR_TARGETS.map((target) => {
                  const active = colorTarget === target.id;
                  return (
                    <button
                      key={target.id}
                      type="button"
                      onClick={() => setColorTarget(target.id)}
                      className={`px-2.5 py-1.5 rounded-lg border text-[11px] font-bold flex items-center gap-1.5 transition-colors ${
                        active
                          ? 'border-[#FF2800] bg-[#FF2800]/20 text-white'
                          : 'border-[#1B2D52] bg-[#060B16] text-slate-300 hover:border-[#0088FF]/50'
                      }`}
                    >
                      <span
                        className="w-3 h-3 rounded-full border border-white/40"
                        style={{ backgroundColor: activeKit[target.id] }}
                      />
                      <span>{target.label}</span>
                    </button>
                  );
                })}
              </div>

              {/* Standard 16 Free Swatches */}
              <div className="grid grid-cols-8 gap-2">
                {KIT_SWATCHES.map((hex) => {
                  const selected =
                    activeKit[colorTarget].toLowerCase() === hex.toLowerCase();
                  return (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => handleApplyColor(hex)}
                      aria-label={`Set ${colorTarget} to ${hex}`}
                      className={`h-8 rounded-lg border-2 transition-transform hover:scale-105 ${
                        selected
                          ? 'border-white ring-2 ring-[#0088FF]'
                          : 'border-white/20'
                      }`}
                      style={{ backgroundColor: hex }}
                    />
                  );
                })}
              </div>

              {/* Pro Metallic/Neon Swatches + Custom Color Picker (€2.00) */}
              <div className="pt-2 border-t border-[#1B2D52] space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[10px] font-mono uppercase tracking-wider text-[#38BDF8] font-bold">
                    Pro Metallic / Neon Palette &amp; Custom Hex Picker
                  </span>
                  {!hasMetallicsAddon && (
                    <button
                      type="button"
                      onClick={() => setConfirmAddonId('kit_addon_metallics')}
                      className="text-[10px] font-mono font-bold text-[#FF7A63] hover:text-white underline"
                    >
                      Unlock €2.00
                    </button>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {KIT_PRO_METALLIC_SWATCHES.map((swatch) => {
                    const selected =
                      activeKit[colorTarget].toLowerCase() === swatch.hex.toLowerCase();
                    return (
                      <button
                        key={swatch.hex}
                        type="button"
                        title={
                          hasMetallicsAddon
                            ? swatch.label
                            : `${swatch.label} (Unlock €2.00)`
                        }
                        onClick={() => {
                          if (!hasMetallicsAddon) {
                            setConfirmAddonId('kit_addon_metallics');
                            return;
                          }
                          handleApplyColor(swatch.hex);
                        }}
                        className={`relative h-8 w-8 rounded-lg border-2 transition-transform hover:scale-105 flex items-center justify-center ${
                          selected
                            ? 'border-white ring-2 ring-[#FF2800]'
                            : 'border-white/25'
                        }`}
                        style={{ backgroundColor: swatch.hex }}
                      >
                        {!hasMetallicsAddon && (
                          <Lock className="w-3 h-3 text-black/75 drop-shadow-[0_0_2px_rgba(255,255,255,0.9)]" />
                        )}
                      </button>
                    );
                  })}

                  {/* Full-spectrum Custom Hex Color Picker */}
                  {hasMetallicsAddon ? (
                    <label className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg border border-[#0088FF]/55 bg-[#060B16] text-[11px] font-mono text-white cursor-pointer hover:border-[#0088FF]">
                      <input
                        type="color"
                        value={activeKit[colorTarget]}
                        onChange={(e) => handleApplyColor(e.target.value)}
                        className="w-5 h-5 rounded cursor-pointer bg-transparent border-0 p-0"
                        aria-label={`Custom hex color for ${colorTarget}`}
                      />
                      <span>{activeKit[colorTarget].toUpperCase()}</span>
                    </label>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmAddonId('kit_addon_metallics')}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[#1B2D52] bg-[#060B16] text-[11px] font-mono text-slate-300 hover:border-[#FF2800]/70 hover:text-white"
                    >
                      <Lock className="w-3 h-3 text-[#FF7A63]" />
                      <span>Custom Hex (€2.00)</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Collars, Sleeve Trim & Sleeve Badges (Free + €2.00 Finishes Pack) */}
            <div className="rounded-xl border border-[#1B2D52] bg-[#0B1325] p-3.5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-mono uppercase tracking-wider text-slate-300 font-bold">
                  Collar, Sleeve Trim &amp; Badges
                </span>
                {!hasFinishesAddon && (
                  <button
                    type="button"
                    onClick={() => setConfirmAddonId('kit_addon_finishes')}
                    className="text-[10px] font-mono font-bold text-[#FF7A63] hover:text-white underline"
                  >
                    Unlock Elite Finishes (€2.00)
                  </button>
                )}
              </div>

              {/* Collar Row */}
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                {KIT_COLLARS.map((col) => {
                  const locked = !isKitAddonUnlocked(unlockedAddons, col.requiredAddon);
                  const active = activeKit.collar === col.id;
                  return (
                    <button
                      key={col.id}
                      type="button"
                      onClick={() => {
                        if (locked && col.requiredAddon) {
                          setConfirmAddonId(col.requiredAddon);
                          return;
                        }
                        updateActiveKit({ collar: col.id });
                      }}
                      className={`px-2 py-2 rounded-lg border text-[11px] font-bold transition-colors flex items-center justify-center gap-1 ${
                        active
                          ? 'border-[#0088FF] bg-[#0088FF]/20 text-white'
                          : locked
                          ? 'border-[#1B2D52] bg-[#060B16] text-slate-400 hover:border-[#FF2800]/60'
                          : 'border-[#1B2D52] bg-[#060B16] text-slate-300 hover:border-[#0088FF]/50'
                      }`}
                    >
                      <span className="truncate">{col.label}</span>
                      {locked && <Lock className="w-2.5 h-2.5 text-[#FF7A63] shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {/* Sleeve Trim + Sleeve Badges */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="space-y-1.5">
                  <div className="text-[10px] font-mono uppercase text-slate-400">
                    Sleeve Trim
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {KIT_SLEEVE_TRIMS.map((trim) => {
                      const locked = !isKitAddonUnlocked(unlockedAddons, trim.requiredAddon);
                      const active = (activeKit.sleeveTrim ?? 'none') === trim.id;
                      return (
                        <button
                          key={trim.id}
                          type="button"
                          onClick={() => {
                            if (locked && trim.requiredAddon) {
                              setConfirmAddonId(trim.requiredAddon);
                              return;
                            }
                            updateActiveKit({ sleeveTrim: trim.id });
                          }}
                          className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center justify-between gap-1 transition-colors ${
                            active
                              ? 'border-[#0088FF] bg-[#0088FF]/20 text-white'
                              : locked
                              ? 'border-[#1B2D52] bg-[#060B16] text-slate-400 hover:border-[#FF2800]/60'
                              : 'border-[#1B2D52] bg-[#060B16] text-slate-300 hover:border-[#0088FF]/50'
                          }`}
                        >
                          <span className="truncate">{trim.label}</span>
                          {locked && <Lock className="w-2.5 h-2.5 text-[#FF7A63] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="text-[10px] font-mono uppercase text-slate-400">
                    Sleeve Badge
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {KIT_SLEEVE_BADGES.map((badge) => {
                      const locked = !isKitAddonUnlocked(unlockedAddons, badge.requiredAddon);
                      const active = (activeKit.sleeveBadge ?? 'none') === badge.id;
                      return (
                        <button
                          key={badge.id}
                          type="button"
                          onClick={() => {
                            if (locked && badge.requiredAddon) {
                              setConfirmAddonId(badge.requiredAddon);
                              return;
                            }
                            updateActiveKit({ sleeveBadge: badge.id });
                          }}
                          className={`px-2 py-1.5 rounded-lg border text-[11px] font-semibold flex items-center justify-between gap-1 transition-colors ${
                            active
                              ? 'border-[#0088FF] bg-[#0088FF]/20 text-white'
                              : locked
                              ? 'border-[#1B2D52] bg-[#060B16] text-slate-400 hover:border-[#FF2800]/60'
                              : 'border-[#1B2D52] bg-[#060B16] text-slate-300 hover:border-[#0088FF]/50'
                          }`}
                        >
                          <span className="truncate">{badge.label}</span>
                          {locked && <Lock className="w-2.5 h-2.5 text-[#FF7A63] shrink-0" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>

            {/* Custom Chest Sponsor Text, Shirt Number & Number Fonts (€2.00 Print Pack) */}
            <div className="rounded-xl border border-[#1B2D52] bg-[#0B1325] p-3.5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-wider text-slate-300 font-bold">
                  <Type className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>Sponsor Print &amp; Number Styling</span>
                </div>
                {!hasPrintAddon ? (
                  <button
                    type="button"
                    onClick={() => setConfirmAddonId('kit_addon_print')}
                    className="text-[10px] font-mono font-bold text-[#FF7A63] hover:text-white underline"
                  >
                    Unlock Sponsor &amp; Fonts (€2.00)
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={handleCopyColorsToOtherSlots}
                    className="text-[10px] font-mono font-bold text-[#38BDF8] hover:text-white inline-flex items-center gap-1"
                  >
                    <Copy className="w-3 h-3" />
                    <span>Apply Print &amp; Badge to All 3 Kits</span>
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <div className="sm:col-span-2 space-y-1">
                  <label className="text-[10px] font-mono uppercase text-slate-400 block">
                    Chest Sponsor Text (Max 14)
                  </label>
                  {hasPrintAddon ? (
                    <input
                      type="text"
                      maxLength={14}
                      value={activeKit.sponsorText ?? ''}
                      onChange={(e) => handleSponsorTextChange(e.target.value)}
                      placeholder="e.g. NORDIC VOLT"
                      className="w-full h-9 px-3 rounded-lg bg-[#060B16] border border-[#1B2D52] focus:border-[#0088FF] text-xs font-bold uppercase text-white placeholder:text-slate-500 focus:outline-none"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmAddonId('kit_addon_print')}
                      className="w-full h-9 px-3 rounded-lg bg-[#060B16] border border-[#1B2D52] hover:border-[#FF2800]/60 text-xs text-slate-400 hover:text-white flex items-center justify-between"
                    >
                      <span>Add custom chest sponsor text</span>
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] text-[#FF7A63]">
                        <Lock className="w-3 h-3" />
                        €2.00
                      </span>
                    </button>
                  )}
                  {sponsorError && (
                    <p className="text-[11px] text-[#FF5733] font-medium">{sponsorError}</p>
                  )}
                </div>

                <div className="space-y-1">
                  <label className="text-[10px] font-mono uppercase text-slate-400 block">
                    Shirt Number (1–99)
                  </label>
                  {hasPrintAddon ? (
                    <input
                      type="number"
                      min={1}
                      max={99}
                      value={activeKit.previewNumber ?? 10}
                      onChange={(e) => {
                        const num = Math.max(1, Math.min(99, Number(e.target.value) || 10));
                        updateActiveKit({ previewNumber: num });
                      }}
                      className="w-full h-9 px-3 rounded-lg bg-[#060B16] border border-[#1B2D52] focus:border-[#0088FF] text-xs font-mono font-bold text-white focus:outline-none"
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmAddonId('kit_addon_print')}
                      className="w-full h-9 px-3 rounded-lg bg-[#060B16] border border-[#1B2D52] hover:border-[#FF2800]/60 text-xs font-mono text-slate-400 hover:text-white flex items-center justify-between"
                    >
                      <span>#10</span>
                      <Lock className="w-3 h-3 text-[#FF7A63]" />
                    </button>
                  )}
                </div>
              </div>

              {/* Number Font Selector */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
                {KIT_NUMBER_FONTS.map((font) => {
                  const locked = !isKitAddonUnlocked(unlockedAddons, font.requiredAddon);
                  const active = (activeKit.numberFont ?? 'standard') === font.id;
                  return (
                    <button
                      key={font.id}
                      type="button"
                      onClick={() => {
                        if (locked && font.requiredAddon) {
                          setConfirmAddonId(font.requiredAddon);
                          return;
                        }
                        updateActiveKit({ numberFont: font.id });
                      }}
                      className={`px-2 py-2 rounded-lg border text-[11px] font-bold flex items-center justify-between gap-1 transition-colors ${
                        active
                          ? 'border-[#0088FF] bg-[#0088FF]/20 text-white'
                          : locked
                          ? 'border-[#1B2D52] bg-[#060B16] text-slate-400 hover:border-[#FF2800]/60'
                          : 'border-[#1B2D52] bg-[#060B16] text-slate-300 hover:border-[#0088FF]/50'
                      }`}
                      style={{
                        fontFamily: font.fontFamily,
                        fontStyle: font.italic ? 'italic' : 'normal',
                      }}
                    >
                      <span className="truncate">{font.label}</span>
                      {locked && <Lock className="w-2.5 h-2.5 text-[#FF7A63] shrink-0" />}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3.5 border-t border-[#1B2D52] bg-[#0A1326] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="text-[11px] text-slate-400">
            All 3 kits (Home, Away, 3rd) are active immediately on matchday with automatic clash protection.
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-[#1B2D52] text-xs font-semibold text-slate-300 hover:bg-[#1B2D52] transition-colors"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSaveAll}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#0088FF] to-[#FF2800] hover:brightness-110 text-white text-xs font-bold shadow-lg flex items-center gap-1.5 transition-all"
            >
              <Check className="w-4 h-4" />
              <span>Save All 3 Kits</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
