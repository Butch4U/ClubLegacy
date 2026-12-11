import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Lock,
  Palette,
  Play,
  Shuffle,
  Sparkles,
  Type,
  X,
} from 'lucide-react';
import {
  CrestConfig,
  CrestEmblem,
  CrestFontId,
  CrestPattern,
  CrestShape,
} from '../types/game';
import { validateCleanText } from '../utils/contentFilter';
import { ClubCrest, CREST_FONTS } from './ClubCrest';

const CREST_SHAPES: { id: CrestShape; label: string }[] = [
  { id: 'shield', label: 'Shield' },
  { id: 'classic', label: 'Classic' },
  { id: 'crest_crown', label: 'Royal Top' },
  { id: 'hexagon', label: 'Hexagon' },
  { id: 'diamond', label: 'Diamond' },
  { id: 'rounded', label: 'Circle' },
  { id: 'pennant', label: 'Pennant' },
  { id: 'octagon', label: 'Octagon' },
];

const CREST_PATTERNS: { id: CrestPattern; label: string }[] = [
  { id: 'solid', label: 'Solid' },
  { id: 'stripes', label: 'Stripes' },
  { id: 'halves', label: 'Halves' },
  { id: 'sash', label: 'Diagonal Sash' },
  { id: 'hoops', label: 'Hoops' },
  { id: 'quarters', label: 'Quarters' },
  { id: 'chevron', label: 'Chevron' },
];

const CREST_EMBLEMS: { id: CrestEmblem; label: string }[] = [
  { id: 'crown', label: 'Crown' },
  { id: 'star', label: 'Star' },
  { id: 'ball', label: 'Football' },
  { id: 'eagle', label: 'Eagle' },
  { id: 'flame', label: 'Flame' },
  { id: 'anchor', label: 'Anchor' },
  { id: 'lion', label: 'Lion' },
  { id: 'lightning', label: 'Bolt' },
  { id: 'sword', label: 'Sword' },
  { id: 'laurel', label: 'Laurel' },
];

const RARE_GOAT_EMBLEMS: { id: CrestEmblem; label: string; requirement: string }[] = [
  { id: 'goat_phoenix', label: 'Solar Phoenix', requirement: 'GOAT #1' },
  { id: 'goat_dragon', label: 'Imperial Dragon', requirement: 'GOAT #2' },
  { id: 'goat_obsidian_crown', label: 'Obsidian Crown', requirement: 'GOAT #3' },
  { id: 'goat_titan_wing', label: 'Titan Wing', requirement: 'GOAT Top 3 / 25G' },
];

const COLOR_SWATCHES = [
  '#0088FF',
  '#FF2800',
  '#0F172A',
  '#FFFFFF',
  '#F59E0B',
  '#10B981',
  '#7C3AED',
  '#EC4899',
  '#06B6D4',
  '#DC2626',
  '#1D4ED8',
  '#84CC16',
];

interface LogoMakerModalProps {
  open: boolean;
  clubName: string;
  shortName: string;
  initialCrest: CrestConfig;
  unlockedFonts: CrestFontId[];
  unlockedRareEmblems?: CrestEmblem[];
  videosRemaining: number;
  onClose: () => void;
  onSaveCrest: (crest: CrestConfig) => void;
  onUnlockFontWithVideo: (fontId: CrestFontId, fontLabel: string) => void;
}

export const LogoMakerModal: React.FC<LogoMakerModalProps> = ({
  open,
  clubName,
  shortName,
  initialCrest,
  unlockedFonts,
  unlockedRareEmblems = [],
  videosRemaining,
  onClose,
  onSaveCrest,
  onUnlockFontWithVideo,
}) => {
  const [draft, setDraft] = useState<CrestConfig>(initialCrest);
  const [monogramError, setMonogramError] = useState<string | null>(null);

  const wasOpenRef = useRef(false);
  useEffect(() => {
    if (open && !wasOpenRef.current) {
      setDraft({
        ...initialCrest,
        accentColor: initialCrest.accentColor || '#FFFFFF',
        monogram: initialCrest.monogram ?? shortName.slice(0, 3).toUpperCase(),
        font: initialCrest.font || 'sans_bold',
      });
      setMonogramError(null);
    }
    wasOpenRef.current = open;
  }, [open, initialCrest, shortName]);

  if (!open) return null;

  const unlockedSet = new Set<CrestFontId>(unlockedFonts);

  const isFontUnlocked = (fontId: CrestFontId): boolean => {
    const spec = CREST_FONTS.find((f) => f.id === fontId);
    if (!spec) return true;
    return !spec.videoLocked || unlockedSet.has(fontId);
  };

  const handleMonogramChange = (val: string) => {
    const cleaned = val.replace(/[^a-zA-Z0-9]/g, '').toUpperCase().slice(0, 4);
    const check = validateCleanText(cleaned, 'Logo monogram');
    setMonogramError(check.ok ? null : check.error ?? 'Inappropriate text blocked.');
    setDraft((prev) => ({ ...prev, monogram: cleaned }));
  };

  const handleRandomize = () => {
    const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];
    const availableFonts = CREST_FONTS.filter((f) => !f.videoLocked || unlockedSet.has(f.id));
    const pColor = pick(COLOR_SWATCHES);
    let sColor = pick(COLOR_SWATCHES);
    if (sColor === pColor) sColor = '#FFFFFF';
    setDraft((prev) => ({
      ...prev,
      shape: pick(CREST_SHAPES).id,
      pattern: pick(CREST_PATTERNS).id,
      emblem: pick(CREST_EMBLEMS).id,
      primaryColor: pColor,
      secondaryColor: sColor,
      accentColor: '#FFFFFF',
      font: pick(availableFonts).id,
    }));
  };

  const handleSave = () => {
    const mono = (draft.monogram ?? '').trim();
    if (mono) {
      const check = validateCleanText(mono, 'Logo monogram');
      if (!check.ok) {
        setMonogramError(check.error ?? 'Prohibited language detected.');
        return;
      }
    }
    const safeFont: CrestFontId =
      draft.font && isFontUnlocked(draft.font) ? draft.font : 'sans_bold';
    onSaveCrest({
      ...draft,
      monogram: mono,
      font: safeFont,
      accentColor: draft.accentColor || '#FFFFFF',
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Club Logo Maker Kit"
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-sm flex items-center justify-center p-2.5 sm:p-4 overflow-y-auto"
    >
      <div className="w-full max-w-4xl max-h-[92vh] rounded-2xl border-2 border-[#0088FF]/60 bg-[#081020] shadow-2xl shadow-[#0088FF]/20 flex flex-col overflow-hidden my-auto">
        {/* Header */}
        <div className="px-4 sm:px-5 py-3.5 border-b border-[#1B2D52] bg-gradient-to-r from-[#0E1C3D] via-[#0B1325] to-[#230B14] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#0088FF] to-[#FF2800] flex items-center justify-center text-white shadow-lg shrink-0">
              <Palette className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] font-mono uppercase tracking-wider text-[#38BDF8]">
                Club Identity Studio · Logo Maker Kit
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-tight truncate">
                {clubName} Crest Designer
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleRandomize}
              className="px-3 py-1.5 rounded-lg border border-[#0088FF]/50 bg-[#0D1A35] hover:bg-[#15284F] text-xs font-semibold text-[#38BDF8] flex items-center gap-1.5 transition-colors"
            >
              <Shuffle className="w-3.5 h-3.5" />
              <span>Randomize</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close Logo Maker Kit"
              className="p-2 rounded-lg border border-[#1B2D52] text-slate-300 hover:text-white hover:bg-[#1B2D52] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* Left: Live Crest Preview + Monogram + Colors */}
          <div className="lg:col-span-5 space-y-4">
            <div className="rounded-2xl border border-[#1B2D52] bg-gradient-to-b from-[#0E1B36] to-[#060B16] p-5 flex flex-col items-center gap-4">
              <div className="relative flex items-center justify-center p-4 rounded-2xl bg-[#081020] border border-[#0088FF]/30 shadow-inner">
                <ClubCrest crest={draft} size={136} />
              </div>
              <div className="text-center">
                <div className="font-display text-lg font-bold text-white">{clubName}</div>
                <div className="text-[11px] font-mono text-[#38BDF8]">
                  Shape: {draft.shape} · Pattern: {draft.pattern} · Emblem: {draft.emblem}
                </div>
              </div>
              {/* Mini Light/Dark Kit Badge Preview */}
              <div className="w-full grid grid-cols-2 gap-2.5 pt-2 border-t border-[#1B2D52]">
                <div className="rounded-lg bg-[#050912] border border-[#1B2D52] p-2 flex items-center justify-center gap-2">
                  <ClubCrest crest={draft} size={28} />
                  <span className="text-[11px] font-mono text-slate-300">Dark Kit</span>
                </div>
                <div className="rounded-lg bg-slate-100 border border-slate-300 p-2 flex items-center justify-center gap-2">
                  <ClubCrest crest={draft} size={28} />
                  <span className="text-[11px] font-mono text-slate-900 font-bold">Away Kit</span>
                </div>
              </div>
            </div>

            {/* Monogram Text Input */}
            <div className="rounded-xl border border-[#1B2D52] bg-[#0B1428] p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="logo-monogram-input"
                  className="text-xs font-bold text-white flex items-center gap-1.5"
                >
                  <Type className="w-3.5 h-3.5 text-[#38BDF8]" />
                  <span>Crest Text / Monogram (0–4 chars)</span>
                </label>
                {draft.monogram && (
                  <button
                    type="button"
                    onClick={() => handleMonogramChange('')}
                    className="text-[11px] text-slate-400 hover:text-white underline"
                  >
                    Hide text
                  </button>
                )}
              </div>
              <input
                id="logo-monogram-input"
                type="text"
                maxLength={4}
                value={draft.monogram ?? ''}
                onChange={(e) => handleMonogramChange(e.target.value)}
                placeholder="e.g. FCL"
                className="w-full h-9 px-3 rounded-lg bg-[#060B16] border border-[#1B2D52] focus:border-[#0088FF] text-sm font-mono uppercase tracking-widest text-white focus:outline-none"
              />
              {monogramError && (
                <p className="text-[11px] text-[#FF7A63] font-medium">{monogramError}</p>
              )}
            </div>

            {/* Color Pickers */}
            <div className="rounded-xl border border-[#1B2D52] bg-[#0B1428] p-3.5 space-y-3">
              {([
                { key: 'primaryColor', label: 'Primary Color' },
                { key: 'secondaryColor', label: 'Secondary Pattern Color' },
                { key: 'accentColor', label: 'Emblem & Text Accent' },
              ] as const).map((group) => (
                <div key={group.key} className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-slate-300">{group.label}</div>
                  <div className="flex flex-wrap gap-1.5">
                    {COLOR_SWATCHES.map((hex) => {
                      const active = (draft[group.key] || '#FFFFFF') === hex;
                      return (
                        <button
                          key={`${group.key}-${hex}`}
                          type="button"
                          onClick={() => setDraft((prev) => ({ ...prev, [group.key]: hex }))}
                          aria-label={`${group.label} ${hex}`}
                          className={`w-6 h-6 rounded-md border-2 transition-transform ${
                            active ? 'border-white scale-110 ring-2 ring-[#0088FF]' : 'border-slate-700'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Right: Shapes, Patterns, Emblems, and Free + Video-Locked Fonts */}
          <div className="lg:col-span-7 space-y-4">
            {/* Shapes */}
            <div className="rounded-xl border border-[#1B2D52] bg-[#0B1428] p-3.5 space-y-2.5">
              <div className="text-xs font-bold text-white uppercase tracking-wider font-mono text-[#38BDF8]">
                1. Crest Shape ({CREST_SHAPES.length} Shapes)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {CREST_SHAPES.map((s) => {
                  const active = draft.shape === s.id;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, shape: s.id }))}
                      className={`px-2.5 py-2 rounded-lg border text-xs font-semibold flex items-center gap-2 transition-colors ${
                        active
                          ? 'border-[#0088FF] bg-[#0088FF]/20 text-white'
                          : 'border-[#1B2D52] bg-[#060B16] text-slate-300 hover:border-[#0088FF]/50'
                      }`}
                    >
                      <ClubCrest crest={{ ...draft, shape: s.id, monogram: '' }} size={22} />
                      <span className="truncate">{s.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Patterns */}
            <div className="rounded-xl border border-[#1B2D52] bg-[#0B1428] p-3.5 space-y-2.5">
              <div className="text-xs font-bold text-white uppercase tracking-wider font-mono text-[#38BDF8]">
                2. Shield Pattern ({CREST_PATTERNS.length} Styles)
              </div>
              <div className="flex flex-wrap gap-2">
                {CREST_PATTERNS.map((p) => {
                  const active = draft.pattern === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, pattern: p.id }))}
                      className={`px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                        active
                          ? 'border-[#0088FF] bg-[#0088FF] text-white'
                          : 'border-[#1B2D52] bg-[#060B16] text-slate-300 hover:border-[#0088FF]/50'
                      }`}
                    >
                      {p.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Emblems */}
            <div className="rounded-xl border border-[#1B2D52] bg-[#0B1428] p-3.5 space-y-2.5">
              <div className="text-xs font-bold text-white uppercase tracking-wider font-mono text-[#38BDF8]">
                3. Center Emblem ({CREST_EMBLEMS.length} Icons)
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {CREST_EMBLEMS.map((e) => {
                  const active = draft.emblem === e.id;
                  return (
                    <button
                      key={e.id}
                      type="button"
                      onClick={() => setDraft((prev) => ({ ...prev, emblem: e.id }))}
                      className={`px-2 py-2 rounded-lg border text-xs font-semibold text-center transition-colors ${
                        active
                          ? 'border-[#FF2800] bg-[#FF2800]/20 text-white'
                          : 'border-[#1B2D52] bg-[#060B16] text-slate-300 hover:border-[#0088FF]/50'
                      }`}
                    >
                      {e.label}
                    </button>
                  );
                })}
              </div>

              {/* Rare GOAT League Exclusive Emblems */}
              <div className="pt-2.5 border-t border-[#1B2D52] space-y-2">
                <div className="flex items-center justify-between text-[11px] font-mono">
                  <span className="text-amber-300 font-bold uppercase tracking-wider">
                    ★ Rare GOAT League Emblems
                  </span>
                  <span className="text-slate-400">
                    {unlockedRareEmblems.length}/{RARE_GOAT_EMBLEMS.length} Unlocked
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {RARE_GOAT_EMBLEMS.map((rare) => {
                    const unlocked = unlockedRareEmblems.includes(rare.id);
                    const active = draft.emblem === rare.id && unlocked;
                    return (
                      <button
                        key={rare.id}
                        type="button"
                        disabled={!unlocked}
                        onClick={() => unlocked && setDraft((prev) => ({ ...prev, emblem: rare.id }))}
                        className={`px-2 py-2 rounded-lg border text-xs font-semibold flex flex-col items-center gap-1 transition-colors ${
                          active
                            ? 'border-amber-400 bg-amber-500/20 text-white'
                            : unlocked
                            ? 'border-[#0088FF]/60 bg-[#07142B] text-amber-200 hover:border-amber-400'
                            : 'border-[#1B2D52] bg-[#050A14] text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        <ClubCrest
                          crest={{ ...draft, emblem: rare.id, monogram: '' }}
                          size={26}
                          className={unlocked ? '' : 'opacity-45 grayscale'}
                        />
                        <span className="truncate max-w-full text-[11px]">{rare.label}</span>
                        <span className="text-[9px] font-mono text-amber-400/90 flex items-center gap-0.5">
                          {!unlocked && <Lock className="w-2.5 h-2.5" />}
                          {unlocked ? 'Equipped' : rare.requirement}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Fonts (4 Free + 4 Video-Locked) */}
            <div className="rounded-xl border border-[#1B2D52] bg-[#0B1428] p-3.5 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-bold uppercase tracking-wider font-mono text-[#FF5733] flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>4. Crest Fonts (4 Free · 4 Unlockable via Video)</span>
                </div>
                <span className="text-[11px] font-mono text-slate-400">
                  Videos left today: <strong className="text-white">{videosRemaining}</strong>
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {CREST_FONTS.map((font) => {
                  const unlocked = isFontUnlocked(font.id);
                  const active = (draft.font || 'sans_bold') === font.id && unlocked;
                  return (
                    <div
                      key={font.id}
                      className={`rounded-xl border p-2.5 flex items-center justify-between gap-2 transition-colors ${
                        active
                          ? 'border-[#0088FF] bg-[#0088FF]/18'
                          : unlocked
                          ? 'border-[#1B2D52] bg-[#060B16]'
                          : 'border-[#FF2800]/35 bg-[#140B14]'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => {
                          if (unlocked) {
                            setDraft((prev) => ({ ...prev, font: font.id }));
                          }
                        }}
                        disabled={!unlocked}
                        className="text-left min-w-0 flex-1 disabled:cursor-default"
                      >
                        <div className="flex items-center gap-1.5">
                          <span
                            className="text-sm text-white truncate"
                            style={{
                              fontFamily: font.family,
                              fontWeight: font.weight,
                              fontStyle: font.italic ? 'italic' : 'normal',
                              letterSpacing: font.letterSpacing,
                            }}
                          >
                            {draft.monogram || 'FCL'} · {font.label}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 truncate mt-0.5">
                          {font.tagline}
                        </div>
                      </button>

                      {unlocked ? (
                        <button
                          type="button"
                          onClick={() => setDraft((prev) => ({ ...prev, font: font.id }))}
                          className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold shrink-0 flex items-center gap-1 ${
                            active
                              ? 'bg-[#0088FF] text-white'
                              : 'bg-[#101C36] text-slate-200 hover:bg-[#192D55]'
                          }`}
                        >
                          {active ? <Check className="w-3 h-3" /> : null}
                          <span>{active ? 'Selected' : 'Use'}</span>
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={videosRemaining <= 0}
                          onClick={() => onUnlockFontWithVideo(font.id, font.label)}
                          className="px-2.5 py-1.5 rounded-lg bg-[#FF2800] hover:bg-[#FF3D1A] disabled:bg-slate-800 disabled:text-slate-500 text-white text-[11px] font-bold shrink-0 flex items-center gap-1 whitespace-nowrap transition-colors"
                        >
                          {videosRemaining > 0 ? (
                            <Play className="w-3 h-3 fill-current" />
                          ) : (
                            <Lock className="w-3 h-3" />
                          )}
                          <span>{videosRemaining > 0 ? 'Watch Video' : 'Limit'}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 sm:px-5 py-3 border-t border-[#1B2D52] bg-[#0A1326] flex flex-wrap items-center justify-between gap-3 shrink-0">
          <span className="text-xs text-slate-400">
            Video-unlocked fonts stay permanently unlocked in your career.
          </span>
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
              disabled={Boolean(monogramError)}
              onClick={handleSave}
              className="px-5 py-2 rounded-xl bg-gradient-to-r from-[#0088FF] to-[#FF2800] hover:brightness-110 disabled:opacity-50 text-white text-xs font-bold shadow-lg transition-all"
            >
              Save Club Logo
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
