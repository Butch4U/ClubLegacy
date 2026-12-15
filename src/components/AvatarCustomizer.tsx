import React from 'react';
import { Shuffle, Sparkles, UserRound } from 'lucide-react';
import {
  AvatarAccessory,
  AvatarExpression,
  AvatarFacialHair,
  AvatarGender,
  AvatarGlasses,
  AvatarHairStyle,
  AvatarOutfit,
  ManagerAvatarConfig,
} from '../types/game';
import { MANAGER_NAME_MAX_LENGTH } from '../utils/contentFilter';
import { generateRandomFunnyManagerName } from '../utils/funnyManagerNames';
import { ManagerAvatar } from './ManagerAvatar';

interface AvatarCustomizerProps {
  value: ManagerAvatarConfig;
  onChange: (next: ManagerAvatarConfig) => void;
  compact?: boolean;
  managerName?: string;
  onManagerNameChange?: (name: string) => void;
  managerNameError?: string | null;
}

const SKIN_TONES = [
  { label: 'Fair', hex: '#FDE0C8' },
  { label: 'Light', hex: '#F1C29B' },
  { label: 'Warm', hex: '#E0A373' },
  { label: 'Tan', hex: '#C68652' },
  { label: 'Deep', hex: '#945B37' },
  { label: 'Rich', hex: '#633922' },
];

const HAIR_COLORS = [
  { label: 'Jet Black', hex: '#1C1917' },
  { label: 'Espresso', hex: '#2B1F19' },
  { label: 'Chestnut', hex: '#5C3A21' },
  { label: 'Auburn', hex: '#9A3412' },
  { label: 'Blonde', hex: '#D4A359' },
  { label: 'Silver', hex: '#94A3B8' },
  { label: 'Platinum', hex: '#E2E8F0' },
];

const OUTFIT_COLORS = [
  { label: 'Navy', hex: '#1E3A5F' },
  { label: 'Obsidian', hex: '#1E293B' },
  { label: 'Emerald', hex: '#059669' },
  { label: 'Crimson', hex: '#B91C1C' },
  { label: 'Royal', hex: '#1D4ED8' },
  { label: 'Camel', hex: '#92673E' },
];

const MALE_HAIR: { id: AvatarHairStyle; label: string }[] = [
  { id: 'slick_back', label: 'Slick Back' },
  { id: 'short_fade', label: 'Short Fade' },
  { id: 'side_part', label: 'Side Part' },
  { id: 'curly', label: 'Curly' },
  { id: 'buzz', label: 'Buzz' },
  { id: 'bald', label: 'Clean' },
];

const FEMALE_HAIR: { id: AvatarHairStyle; label: string }[] = [
  { id: 'ponytail', label: 'Ponytail' },
  { id: 'sleek_bob', label: 'Sleek Bob' },
  { id: 'long_waves', label: 'Long Waves' },
  { id: 'layered', label: 'Layered' },
  { id: 'braided_bun', label: 'Top Bun' },
  { id: 'pixie', label: 'Pixie' },
];

const FACIAL_HAIR: { id: AvatarFacialHair; label: string }[] = [
  { id: 'none', label: 'Clean' },
  { id: 'stubble', label: 'Stubble' },
  { id: 'beard', label: 'Full Beard' },
  { id: 'goatee', label: 'Goatee' },
];

const EXPRESSIONS: { id: AvatarExpression; label: string }[] = [
  { id: 'confident', label: 'Confident' },
  { id: 'focused', label: 'Focused' },
  { id: 'passionate', label: 'Passionate' },
  { id: 'smile', label: 'Smile' },
];

const OUTFITS: { id: AvatarOutfit; label: string }[] = [
  { id: 'suit', label: 'Suit & Tie' },
  { id: 'tracksuit', label: 'Tracksuit' },
  { id: 'polo', label: 'Polo' },
  { id: 'trench', label: 'Coat' },
];

const GLASSES: { id: AvatarGlasses; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'classic', label: 'Classic' },
  { id: 'tactical', label: 'Round' },
];

const ACCESSORIES: { id: AvatarAccessory; label: string }[] = [
  { id: 'none', label: 'None' },
  { id: 'tactics_board', label: 'Tactics Board' },
  { id: 'whistle', label: 'Whistle' },
  { id: 'stopwatch', label: 'Stopwatch' },
  { id: 'headset', label: 'Headset' },
  { id: 'cap', label: 'Coach Cap' },
  { id: 'scarf', label: 'Club Scarf' },
  { id: 'coffee_mug', label: 'Coffee Mug' },
  { id: 'trophy_pin', label: 'VIP Pass & Pin' },
];

function pickRandom<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export const AvatarCustomizer: React.FC<AvatarCustomizerProps> = ({
  value,
  onChange,
  compact = false,
  managerName,
  onManagerNameChange,
  managerNameError,
}) => {
  const hairOptions = value.gender === 'female' ? FEMALE_HAIR : MALE_HAIR;

  const handleGenderSwitch = (gender: AvatarGender) => {
    const nextHair = gender === 'female' ? 'ponytail' : 'slick_back';
    onChange({
      ...value,
      gender,
      hairStyle: nextHair,
      facialHair: gender === 'female' ? 'none' : value.facialHair,
    });
  };

  const handleRandomize = () => {
    const g = value.gender;
    const pool = g === 'female' ? FEMALE_HAIR : MALE_HAIR;
    onChange({
      gender: g,
      skinTone: pickRandom(SKIN_TONES).hex,
      hairStyle: pickRandom(pool).id,
      hairColor: pickRandom(HAIR_COLORS).hex,
      facialHair: g === 'female' ? 'none' : pickRandom(FACIAL_HAIR).id,
      glasses: pickRandom(GLASSES).id,
      outfit: pickRandom(OUTFITS).id,
      outfitColor: pickRandom(OUTFIT_COLORS).hex,
      expression: pickRandom(EXPRESSIONS).id,
      accessory: pickRandom(ACCESSORIES).id,
    });
  };

  return (
    <div className={`grid grid-cols-1 ${compact ? 'md:grid-cols-12' : 'lg:grid-cols-12'} gap-5 items-start`}>
      {/* Left Live Portrait Preview */}
      <div className="md:col-span-4 rounded-xl border border-slate-800 bg-[#0B1117] p-5 flex flex-col items-center gap-4">
        <ManagerAvatar config={value} size={148} rounded="xl" />

        {typeof managerName === 'string' && (
          <div className="w-full text-center px-2">
            <div className="text-[10px] font-mono uppercase tracking-wider text-[#38BDF8]">
              Head Coach
            </div>
            <div className="text-sm font-bold text-white truncate mt-0.5">
              {managerName.trim() || 'Manager Name'}
            </div>
          </div>
        )}

        {/* Male / Female Toggle */}
        <div className="w-full grid grid-cols-2 gap-1.5 p-1 rounded-lg bg-[#131B24] border border-slate-800">
          {(['male', 'female'] as const).map((g) => (
            <button
              key={g}
              type="button"
              onClick={() => handleGenderSwitch(g)}
              className={`py-1.5 text-xs font-semibold rounded-md transition-colors capitalize ${
                value.gender === g
                  ? 'bg-emerald-500 text-slate-950'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              {g}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={handleRandomize}
          className="w-full py-2 px-3 rounded-lg border border-slate-700 text-xs font-medium text-slate-300 hover:text-white hover:bg-slate-800 transition-colors flex items-center justify-center gap-1.5"
        >
          <Shuffle className="w-3.5 h-3.5" />
          Randomize Look
        </button>
      </div>

      {/* Right Personalization Controls */}
      <div className="md:col-span-8 space-y-4">
        {/* Manager Name Input (Visible to Other Players · with Funny Name Roller & Profanity Filter) */}
        {onManagerNameChange && (
          <div className="rounded-xl border border-[#0088FF]/45 bg-[#0B1117] p-3.5 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="personalize-manager-name"
                className="text-xs font-semibold text-white flex items-center gap-1.5"
              >
                <UserRound className="w-3.5 h-3.5 text-[#38BDF8] shrink-0" />
                <span>Manager Name</span>
                <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 px-1.5 py-0.5 rounded">
                  Public
                </span>
              </label>
              <span className="text-[10px] font-mono text-slate-400 tabular-nums">
                {(managerName ?? '').trim().length}/{MANAGER_NAME_MAX_LENGTH}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <input
                id="personalize-manager-name"
                type="text"
                value={managerName ?? ''}
                onChange={(e) => onManagerNameChange(e.target.value)}
                maxLength={MANAGER_NAME_MAX_LENGTH}
                placeholder="Enter your custom manager name (e.g. Sir Kicks-a-Lot)"
                className={`flex-1 min-w-0 h-10 px-3 rounded-lg bg-[#060B16] border text-sm text-white placeholder:text-slate-500 focus:outline-none transition-colors ${
                  managerNameError
                    ? 'border-[#FF2800] focus:border-[#FF5733]'
                    : 'border-[#1B2D52] focus:border-[#0088FF]'
                }`}
              />
              <button
                type="button"
                onClick={() => onManagerNameChange(generateRandomFunnyManagerName(managerName))}
                title="Roll a random funny football manager name"
                className="h-10 px-3 rounded-lg border border-[#0088FF]/50 bg-[#0088FF]/15 hover:bg-[#0088FF]/25 text-[#38BDF8] hover:text-white text-xs font-bold flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span>Funny Name</span>
              </button>
            </div>
            {managerNameError ? (
              <p role="alert" className="text-xs text-[#FF7A63] leading-snug">
                {managerNameError}
              </p>
            ) : (
              <p className="text-[11px] text-slate-400 leading-snug">
                Other players see this name in Online Leagues, GOAT League, Friends, and Chat. Profanities and impersonation names are blocked.
              </p>
            )}
          </div>
        )}

        {/* Skin Tone & Hair Color */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-slate-300">Skin Tone</div>
            <div className="flex flex-wrap gap-2">
              {SKIN_TONES.map((s) => (
                <button
                  key={s.hex}
                  type="button"
                  title={s.label}
                  aria-label={`Skin tone ${s.label}`}
                  onClick={() => onChange({ ...value, skinTone: s.hex })}
                  className={`w-7 h-7 rounded-md border-2 transition-transform ${
                    value.skinTone === s.hex ? 'border-emerald-400 scale-110' : 'border-slate-700'
                  }`}
                  style={{ backgroundColor: s.hex }}
                />
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-medium text-slate-300">Hair Color</div>
            <div className="flex flex-wrap gap-2">
              {HAIR_COLORS.map((h) => (
                <button
                  key={h.hex}
                  type="button"
                  title={h.label}
                  aria-label={`Hair color ${h.label}`}
                  onClick={() => onChange({ ...value, hairColor: h.hex })}
                  className={`w-7 h-7 rounded-md border-2 transition-transform ${
                    value.hairColor === h.hex ? 'border-emerald-400 scale-110' : 'border-slate-700'
                  }`}
                  style={{ backgroundColor: h.hex }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Hair Style */}
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-slate-300">Hairstyle</div>
          <div className="flex flex-wrap gap-1.5">
            {hairOptions.map((hs) => (
              <button
                key={hs.id}
                type="button"
                onClick={() => onChange({ ...value, hairStyle: hs.id })}
                className={`px-3 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                  value.hairStyle === hs.id
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-800 bg-[#0B1117] text-slate-300 hover:border-slate-700'
                }`}
              >
                {hs.label}
              </button>
            ))}
          </div>
        </div>

        {/* Expression & Facial Hair / Eyewear */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-slate-300">Expression</div>
            <div className="flex flex-wrap gap-1.5">
              {EXPRESSIONS.map((ex) => (
                <button
                  key={ex.id}
                  type="button"
                  onClick={() => onChange({ ...value, expression: ex.id })}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                    value.expression === ex.id
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                      : 'border-slate-800 bg-[#0B1117] text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {ex.label}
                </button>
              ))}
            </div>
          </div>

          {value.gender === 'male' ? (
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-300">Facial Hair</div>
              <div className="flex flex-wrap gap-1.5">
                {FACIAL_HAIR.map((fh) => (
                  <button
                    key={fh.id}
                    type="button"
                    onClick={() => onChange({ ...value, facialHair: fh.id })}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                      value.facialHair === fh.id
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                        : 'border-slate-800 bg-[#0B1117] text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {fh.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <div className="space-y-1.5">
              <div className="text-xs font-medium text-slate-300">Glasses</div>
              <div className="flex flex-wrap gap-1.5">
                {GLASSES.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => onChange({ ...value, glasses: g.id })}
                    className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                      value.glasses === g.id
                        ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                        : 'border-slate-800 bg-[#0B1117] text-slate-300 hover:border-slate-700'
                    }`}
                  >
                    {g.label}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Outfit & Outfit Color */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-slate-300">Touchline Outfit</div>
            <div className="flex flex-wrap gap-1.5">
              {OUTFITS.map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => onChange({ ...value, outfit: o.id })}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                    value.outfit === o.id
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                      : 'border-slate-800 bg-[#0B1117] text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {o.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="text-xs font-medium text-slate-300">Outfit Color</div>
            <div className="flex flex-wrap gap-2">
              {OUTFIT_COLORS.map((c) => (
                <button
                  key={c.hex}
                  type="button"
                  title={c.label}
                  aria-label={`Outfit color ${c.label}`}
                  onClick={() => onChange({ ...value, outfitColor: c.hex })}
                  className={`w-7 h-7 rounded-md border-2 transition-transform ${
                    value.outfitColor === c.hex ? 'border-emerald-400 scale-110' : 'border-slate-700'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>
        </div>

        {/* Male Glasses */}
        {value.gender === 'male' && (
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-slate-300">Glasses</div>
            <div className="flex flex-wrap gap-1.5">
              {GLASSES.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => onChange({ ...value, glasses: g.id })}
                  className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                    value.glasses === g.id
                      ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                      : 'border-slate-800 bg-[#0B1117] text-slate-300 hover:border-slate-700'
                  }`}
                >
                  {g.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Coaching Touchline Gear (Full catalog for both male & female managers!) */}
        <div className="space-y-1.5">
          <div className="text-xs font-medium text-slate-300">Coach Touchline Gear & Props</div>
          <div className="flex flex-wrap gap-1.5">
            {ACCESSORIES.map((acc) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => onChange({ ...value, accessory: acc.id })}
                className={`px-2.5 py-1.5 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
                  value.accessory === acc.id
                    ? 'border-emerald-500 bg-emerald-500/15 text-emerald-300'
                    : 'border-slate-800 bg-[#0B1117] text-slate-300 hover:border-slate-700'
                }`}
              >
                {acc.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
