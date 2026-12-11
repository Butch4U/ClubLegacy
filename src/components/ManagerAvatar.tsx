import React from 'react';
import { ManagerAvatarConfig } from '../types/game';

export const DEFAULT_MALE_AVATAR: ManagerAvatarConfig = {
  gender: 'male',
  skinTone: '#F1C29B',
  hairStyle: 'slick_back',
  hairColor: '#2B1F19',
  facialHair: 'beard',
  glasses: 'classic',
  outfit: 'suit',
  outfitColor: '#1E3A5F',
  expression: 'confident',
  accessory: 'tactics_board',
};

export const DEFAULT_FEMALE_AVATAR: ManagerAvatarConfig = {
  gender: 'female',
  skinTone: '#F3C6A5',
  hairStyle: 'ponytail',
  hairColor: '#5C3A21',
  facialHair: 'none',
  glasses: 'none',
  outfit: 'suit',
  outfitColor: '#059669',
  expression: 'confident',
  accessory: 'headset',
};

export function resolveAvatarConfig(config?: ManagerAvatarConfig): ManagerAvatarConfig {
  return config ? { ...DEFAULT_MALE_AVATAR, ...config } : DEFAULT_MALE_AVATAR;
}

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function parseHex(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return [120, 120, 130];
  return [
    parseInt(clean.slice(0, 2), 16),
    parseInt(clean.slice(2, 4), 16),
    parseInt(clean.slice(4, 6), 16),
  ];
}

function toHex(r: number, g: number, b: number): string {
  return `#${clamp(Math.round(r), 0, 255).toString(16).padStart(2, '0')}${clamp(Math.round(g), 0, 255)
    .toString(16)
    .padStart(2, '0')}${clamp(Math.round(b), 0, 255).toString(16).padStart(2, '0')}`;
}

function darkenHex(hex: string, amount = 26): string {
  const [r, g, b] = parseHex(hex);
  return toHex(r - amount, g - amount * 1.04, b - amount * 0.94);
}

function lightenHex(hex: string, amount = 34): string {
  const [r, g, b] = parseHex(hex);
  return toHex(r + amount * 1.06, g + amount * 0.98, b + amount * 0.88);
}

function mixHex(hexA: string, hexB: string, t: number): string {
  const [r1, g1, b1] = parseHex(hexA);
  const [r2, g2, b2] = parseHex(hexB);
  return toHex(r1 + (r2 - r1) * t, g1 + (g2 - g1) * t, b1 + (b2 - b1) * t);
}

interface ManagerAvatarProps {
  config?: ManagerAvatarConfig;
  size?: number;
  className?: string;
  rounded?: 'full' | 'lg' | 'xl';
}

const SOFT_INK = '#1E1B24';

export const ManagerAvatar: React.FC<ManagerAvatarProps> = ({
  config,
  size = 64,
  className = '',
  rounded = 'xl',
}) => {
  const cfg = resolveAvatarConfig(config);
  const isFemale = cfg.gender === 'female';
  const uid = React.useId().replace(/:/g, '');

  // Painterly shaded caricature palette
  const skinBase = cfg.skinTone;
  const skinLight = lightenHex(skinBase, 26);
  const skinMidShadow = mixHex(darkenHex(skinBase, 22), '#9E584B', 0.24);
  const skinDeepShadow = mixHex(darkenHex(skinBase, 46), '#6E3830', 0.28);
  const lipUpperColor = isFemale
    ? mixHex(skinBase, '#B93B5E', 0.62)
    : mixHex(skinBase, '#A65452', 0.54);
  const lipLowerColor = isFemale
    ? mixHex(skinBase, '#D85A7A', 0.55)
    : mixHex(skinBase, '#C4746C', 0.48);
  const lipHighlight = lightenHex(lipLowerColor, 36);
  const cheekBlush = mixHex(skinBase, '#DE6B6B', isFemale ? 0.34 : 0.22);

  const hairBase = cfg.hairColor;
  const hairSheen = mixHex(lightenHex(hairBase, 72), '#FFF7ED', 0.24);
  const hairHighlight = lightenHex(hairBase, 42);
  const hairMid = lightenHex(hairBase, 16);
  const hairDeep = darkenHex(hairBase, 26);
  const hairShadow = darkenHex(hairBase, 42);
  const browColor = darkenHex(hairBase, 34);

  const outfitBase = cfg.outfitColor;
  const outfitLight = lightenHex(outfitBase, 24);
  const outfitDark = darkenHex(outfitBase, 34);
  const tieColor = outfitBase === '#059669' ? '#38BDF8' : '#22C55E';
  const tieLight = lightenHex(tieColor, 38);

  const radiusClass =
    rounded === 'full' ? 'rounded-full' : rounded === 'lg' ? 'rounded-lg' : 'rounded-xl';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 140 140"
      className={`${radiusClass} shrink-0 border border-slate-700/80 shadow-md ${className}`}
      role="img"
      aria-label="Painted caricature manager portrait"
    >
      <defs>
        <clipPath id={`${uid}_clip`}>
          <rect x="0" y="0" width="140" height="140" rx={rounded === 'full' ? 70 : 16} />
        </clipPath>

        {/* Studio backdrop with soft spotlight */}
        <radialGradient id={`${uid}_bg`} cx="0.5" cy="0.38" r="0.72">
          <stop offset="0%" stopColor="#263B52" />
          <stop offset="55%" stopColor="#142130" />
          <stop offset="100%" stopColor="#0A131C" />
        </radialGradient>

        {/* Soft painterly 3D facial modeling gradient */}
        <radialGradient id={`${uid}_face`} cx="0.46" cy="0.32" r="0.68">
          <stop offset="0%" stopColor={skinLight} />
          <stop offset="52%" stopColor={skinBase} />
          <stop offset="85%" stopColor={skinMidShadow} />
          <stop offset="100%" stopColor={skinDeepShadow} />
        </radialGradient>

        {/* Sculpted nose bridge gradient */}
        <linearGradient id={`${uid}_nose`} x1="0.2" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor={skinLight} />
          <stop offset="60%" stopColor={skinBase} />
          <stop offset="100%" stopColor={skinDeepShadow} />
        </linearGradient>

        {/* Painterly hair volume gradient */}
        <linearGradient id={`${uid}_hair`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor={hairHighlight} />
          <stop offset="38%" stopColor={hairMid} />
          <stop offset="80%" stopColor={hairBase} />
          <stop offset="100%" stopColor={hairDeep} />
        </linearGradient>

        {/* Wavy glossy luster gradient for flowing female hair locks */}
        <linearGradient id={`${uid}_hair_wave`} x1="0.25" y1="0" x2="0.75" y2="1">
          <stop offset="0%" stopColor={hairMid} />
          <stop offset="24%" stopColor={hairHighlight} />
          <stop offset="46%" stopColor={hairBase} />
          <stop offset="68%" stopColor={hairMid} />
          <stop offset="86%" stopColor={hairDeep} />
          <stop offset="100%" stopColor={hairShadow} />
        </linearGradient>

        {/* Back hair depth gradient (shaded behind neck, luminous on outer wave edges) */}
        <linearGradient id={`${uid}_hair_back`} x1="0.5" y1="0" x2="0.5" y2="1">
          <stop offset="0%" stopColor={hairBase} />
          <stop offset="45%" stopColor={hairDeep} />
          <stop offset="82%" stopColor={hairShadow} />
          <stop offset="100%" stopColor={hairDeep} />
        </linearGradient>

        {/* Skin-faded athletic buzz cut gradient */}
        <linearGradient id={`${uid}_buzz_fade`} x1="0.5" y1="0" x2="0.5" y2="1">
          <stop offset="0%" stopColor={hairMid} stopOpacity="0.96" />
          <stop offset="52%" stopColor={hairBase} stopOpacity="0.9" />
          <stop offset="84%" stopColor={hairDeep} stopOpacity="0.62" />
          <stop offset="100%" stopColor={hairDeep} stopOpacity="0.18" />
        </linearGradient>

        {/* Full beard painterly texture gradient */}
        <linearGradient id={`${uid}_beard`} x1="0.5" y1="0" x2="0.5" y2="1">
          <stop offset="0%" stopColor={hairMid} />
          <stop offset="55%" stopColor={hairBase} />
          <stop offset="100%" stopColor={hairDeep} />
        </linearGradient>

        {/* Soft cheek glow */}
        <radialGradient id={`${uid}_cheek`} cx="0.5" cy="0.5" r="0.5">
          <stop offset="0%" stopColor={cheekBlush} stopOpacity="0.48" />
          <stop offset="100%" stopColor={cheekBlush} stopOpacity="0" />
        </radialGradient>

        {/* Tailored jacket shading */}
        <linearGradient id={`${uid}_outfit`} x1="0.15" y1="0" x2="0.85" y2="1">
          <stop offset="0%" stopColor={outfitLight} />
          <stop offset="48%" stopColor={outfitBase} />
          <stop offset="100%" stopColor={outfitDark} />
        </linearGradient>

        {/* Silk tie gradient */}
        <linearGradient id={`${uid}_tie`} x1="0.2" y1="0" x2="0.8" y2="1">
          <stop offset="0%" stopColor={tieLight} />
          <stop offset="55%" stopColor={tieColor} />
          <stop offset="100%" stopColor={darkenHex(tieColor, 34)} />
        </linearGradient>
      </defs>

      <g clipPath={`url(#${uid}_clip)`}>
        {/* Studio Backdrop */}
        <rect x="0" y="0" width="140" height="140" fill={`url(#${uid}_bg)`} />
        <ellipse cx="70" cy="52" rx="56" ry="44" fill="#38BDF8" fillOpacity="0.08" />
        <path d="M-8 108 L148 76 L148 142 L-8 142 Z" fill="#081018" fillOpacity="0.38" />

        {/* === BACK HAIR LAYER (Layered wavy depth behind shoulders & neck) === */}
        {cfg.hairStyle === 'long_waves' && (
          <g>
            {/* Organic undulating wavy mass flowing behind shoulders */}
            <path
              d="M31 45 C24 58, 28 70, 22 86 C17 99, 25 113, 21 127 C24 134, 34 137, 45 135 L96 135 C107 137, 117 133, 120 125 C115 111, 123 98, 118 85 C112 70, 116 57, 109 45 C104 19, 88 9, 70 10 C50 10, 36 21, 31 45 Z"
              fill={`url(#${uid}_hair_back)`}
            />
            {/* Secondary wavy volume ribbons peeking along outer silhouette */}
            <path
              d="M27 68 C21 82, 29 94, 24 109 C21 118, 26 126, 32 132 C34 121, 31 108, 36 94 C39 83, 33 74, 27 68 Z"
              fill={`url(#${uid}_hair_wave)`}
              fillOpacity="0.82"
            />
            <path
              d="M113 68 C119 82, 111 94, 116 109 C119 118, 114 126, 108 132 C106 121, 109 108, 104 94 C101 83, 107 74, 113 68 Z"
              fill={`url(#${uid}_hair_wave)`}
              fillOpacity="0.82"
            />
            {/* Deep under-wave shadow crevices & soft sheen waves */}
            <path
              d="M27 79 C24 91, 31 101, 26 116 M113 79 C116 91, 109 101, 114 116"
              fill="none"
              stroke={hairShadow}
              strokeWidth="1.6"
              strokeOpacity="0.65"
              strokeLinecap="round"
            />
            <path
              d="M25 89 C24 97, 29 104, 27 112 M115 89 C116 97, 111 104, 113 112"
              fill="none"
              stroke={hairHighlight}
              strokeWidth="1.4"
              strokeOpacity="0.55"
              strokeLinecap="round"
            />
          </g>
        )}
        {cfg.hairStyle === 'layered' && (
          <g>
            {/* Feathered shoulder-length wavy silhouette with soft flicked ends */}
            <path
              d="M33 45 C26 60, 30 74, 26 89 C24 98, 29 109, 36 116 C40 112, 43 114, 48 115 L93 115 C98 114, 101 112, 105 116 C112 109, 116 98, 114 89 C110 74, 114 60, 107 45 C102 19, 87 10, 70 11 C51 11, 38 22, 33 45 Z"
              fill={`url(#${uid}_hair_back)`}
            />
            <path
              d="M29 77 C27 89, 32 99, 36 107 M111 77 C113 89, 108 99, 104 107"
              fill="none"
              stroke={hairHighlight}
              strokeWidth="1.35"
              strokeOpacity="0.52"
              strokeLinecap="round"
            />
          </g>
        )}
        {cfg.hairStyle === 'sleek_bob' && (
          <g>
            {/* Sculpted jaw-length curved-in bob back volume */}
            <path
              d="M33 46 C27 65, 31 85, 42 96 C49 101, 57 101, 63 99 L77 99 C83 101, 91 101, 98 96 C109 85, 113 65, 107 46 C102 20, 86 11, 70 12 C51 12, 38 22, 33 46 Z"
              fill={`url(#${uid}_hair_back)`}
            />
            <path
              d="M34 74 C36 85, 42 92, 49 96 M106 74 C104 85, 98 92, 91 96"
              fill="none"
              stroke={hairHighlight}
              strokeWidth="1.3"
              strokeOpacity="0.45"
              strokeLinecap="round"
            />
          </g>
        )}
        {cfg.hairStyle === 'ponytail' && (
          <g>
            {/* Voluminous flowing wavy ponytail */}
            <path
              d="M94 34 C115 31, 128 52, 123 74 C120 86, 126 96, 116 105 C112 95, 111 86, 105 77 C100 68, 103 55, 96 47 Z"
              fill={`url(#${uid}_hair_wave)`}
            />
            <path
              d="M101 40 C116 44, 121 62, 116 78 C113 87, 117 94, 114 101"
              fill="none"
              stroke={hairShadow}
              strokeWidth="1.5"
              strokeOpacity="0.5"
              strokeLinecap="round"
            />
            <path
              d="M104 42 C115 51, 119 64, 115 76 M108 56 C115 67, 114 79, 118 90"
              fill="none"
              stroke={hairSheen}
              strokeWidth="1.6"
              strokeOpacity="0.62"
              strokeLinecap="round"
            />
            {/* Sleek hair band */}
            <ellipse cx="99" cy="39" rx="5.5" ry="3.8" transform="rotate(28 99 39)" fill="#10B981" stroke={hairShadow} strokeWidth="0.9" />
            <path d="M96 37 Q100 36 102 39" fill="none" stroke="#A7F3D0" strokeWidth="1" strokeOpacity="0.7" strokeLinecap="round" />
          </g>
        )}
        {cfg.hairStyle === 'braided_bun' && (
          <g>
            {/* Sculpted woven high braided topknot */}
            <ellipse cx="70" cy="14" rx="15" ry="11.5" fill={`url(#${uid}_hair_wave)`} />
            <path d="M57 14 C62 8, 70 8, 75 13 C80 10, 84 12, 84 16" fill="none" stroke={hairShadow} strokeWidth="1.6" strokeLinecap="round" />
            <path d="M58 19 C64 13, 73 13, 81 19" fill="none" stroke={hairShadow} strokeWidth="1.5" strokeLinecap="round" />
            <path d="M61 9 C66 6, 74 6, 79 9" fill="none" stroke={hairSheen} strokeWidth="1.5" strokeOpacity="0.72" strokeLinecap="round" />
            <path d="M62 15 C68 11.5, 74 12, 79 15.5" fill="none" stroke={hairHighlight} strokeWidth="1.35" strokeOpacity="0.65" strokeLinecap="round" />
            {/* Subtle gold hair pin accent */}
            <circle cx="82.5" cy="11.5" r="1.7" fill="#FBBF24" stroke="#92400E" strokeWidth="0.6" />
          </g>
        )}
        {cfg.hairStyle === 'pixie' && (
          <g>
            {/* Delicate tapered feminine nape wisps peeking behind the ears */}
            <path d="M35 66 C32 74, 34 81, 39 84 C39 77, 38 71, 38 66 Z" fill={hairDeep} />
            <path d="M105 66 C108 74, 106 81, 101 84 C101 77, 102 71, 102 66 Z" fill={hairDeep} />
          </g>
        )}

        {/* === COMPACT CARICATURE SHOULDERS & OUTFIT (Reference big-head / slim-suit proportions) === */}
        <g>
          {/* Left & right mini arms for props */}
          <path
            d={
              isFemale
                ? 'M37 142 L44 114 C50 107, 60 105, 70 105 C81 105, 91 107, 97 114 L105 142 Z'
                : 'M33 142 L40 112 C48 106, 59 104, 70 104 C82 104, 93 106, 100 112 L108 142 Z'
            }
            fill={`url(#${uid}_outfit)`}
            stroke={SOFT_INK}
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          {/* Painterly hatching / shadow folds on jacket */}
          <path
            d="M44 124 L41 141 M96 124 L99 141"
            stroke={outfitDark}
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeOpacity="0.7"
          />

          {/* SUIT & TIE (Tailored dark jacket + crisp white collar + vibrant silk tie like reference!) */}
          {cfg.outfit === 'suit' && (
            <g>
              <polygon points="57,104 83,104 70,136" fill="#F8FAFC" />
              {/* Collar shading */}
              <polygon points="58,104 67,114 55,113" fill="#E2E8F0" />
              <polygon points="82,104 73,114 85,113" fill="#CBD5E1" />
              {/* Painted Silk Tie */}
              <polygon points="67,111 73,111 72,116 68,116" fill={tieColor} />
              <polygon points="68,115 72,115 76,138 70,142 64,138" fill={`url(#${uid}_tie)`} />
              <path
                d="M69 119 L72 118 L71 128"
                stroke="#FFFFFF"
                strokeWidth="1.3"
                strokeOpacity="0.5"
                strokeLinecap="round"
                fill="none"
              />
              {/* Tailored Lapels */}
              <polygon
                points="57,104 47,114 53,119 49,124 65,140 61,119"
                fill={outfitLight}
                stroke={outfitDark}
                strokeWidth="1.1"
              />
              <polygon
                points="83,104 93,114 87,119 91,124 75,140 79,119"
                fill={outfitDark}
                stroke={SOFT_INK}
                strokeWidth="1.1"
              />
              <circle cx="70" cy="138" r="1.6" fill={outfitLight} />
            </g>
          )}

          {/* TRACKSUIT */}
          {cfg.outfit === 'tracksuit' && (
            <g>
              <path d="M55 104 L70 119 L85 104" fill="#0F172A" />
              <line x1="70" y1="117" x2="70" y2="142" stroke="#E2E8F0" strokeWidth="1.8" />
              <path d="M40 118 L53 109 M100 118 L87 109" stroke="#34D399" strokeWidth="3" strokeLinecap="round" />
              <circle cx="85" cy="126" r="3.8" fill="#10B981" stroke="#0B1117" strokeWidth="1.2" />
            </g>
          )}

          {/* POLO */}
          {cfg.outfit === 'polo' && (
            <g>
              <polygon points="56,104 68,116 70,111 60,102" fill={outfitLight} stroke={outfitDark} strokeWidth="1.1" />
              <polygon points="84,104 72,116 70,111 80,102" fill={outfitDark} stroke={SOFT_INK} strokeWidth="1.1" />
              <rect x="67.5" y="111" width="5" height="17" rx="1.5" fill={outfitDark} />
              <circle cx="70" cy="117" r="1.2" fill="#F8FAFC" />
              <circle cx="70" cy="123" r="1.2" fill="#F8FAFC" />
            </g>
          )}

          {/* TRENCH COAT */}
          {cfg.outfit === 'trench' && (
            <g>
              <polygon points="58,104 82,104 70,130" fill="#1E293B" />
              <polygon points="57,103 44,114 56,136 66,125" fill={outfitLight} stroke={outfitDark} strokeWidth="1.2" />
              <polygon points="83,103 96,114 84,136 74,125" fill={outfitDark} stroke={SOFT_INK} strokeWidth="1.2" />
              <circle cx="57" cy="128" r="2" fill="#E2E8F0" />
              <circle cx="83" cy="128" r="2" fill="#E2E8F0" />
            </g>
          )}

          {/* CLUB SCARF ACCESSORY */}
          {cfg.accessory === 'scarf' && (
            <g>
              <path
                d="M49 104 C58 116, 82 116, 91 104 L95 113 C84 123, 56 123, 45 113 Z"
                fill="#059669"
                stroke={SOFT_INK}
                strokeWidth="1.2"
              />
              <path d="M55 114 L51 140 L63 140 L65 116 Z" fill="#10B981" stroke={SOFT_INK} strokeWidth="1.1" />
              <line x1="53" y1="123" x2="64" y2="123" stroke="#F8FAFC" strokeWidth="2.5" />
              <line x1="52" y1="131" x2="63" y2="131" stroke="#F8FAFC" strokeWidth="2.5" />
            </g>
          )}

          {/* CHAMPIONSHIP LAPEL PIN & VIP TOUCHLINE PASS */}
          {cfg.accessory === 'trophy_pin' && (
            <g>
              <path d="M60 104 L69 124 L80 104" fill="none" stroke="#38BDF8" strokeWidth="2" />
              <rect x="63" y="124" width="12" height="15" rx="2" fill="#F8FAFC" stroke={SOFT_INK} strokeWidth="1.2" />
              <rect x="63" y="124" width="12" height="4" rx="1" fill="#10B981" />
              <line x1="65.5" y1="132" x2="72.5" y2="132" stroke="#64748B" strokeWidth="1.3" />
              <line x1="65.5" y1="135" x2="70.5" y2="135" stroke="#94A3B8" strokeWidth="1.3" />
              {/* Gold Trophy Lapel Pin */}
              <circle cx="85" cy="117" r="3.6" fill="#F59E0B" stroke="#78350F" strokeWidth="1" />
              <circle cx="85" cy="117" r="1.4" fill="#FEF3C7" />
            </g>
          )}

          {/* WHISTLE LANYARD */}
          {cfg.accessory === 'whistle' && (
            <g>
              <path d="M58 104 L70 128 L82 104" fill="none" stroke="#F59E0B" strokeWidth="2.2" strokeLinecap="round" />
              <ellipse cx="70" cy="129" rx="5.5" ry="3.4" fill="#E2E8F0" stroke={SOFT_INK} strokeWidth="1.5" />
              <circle cx="68" cy="128" r="1" fill="#FFFFFF" />
            </g>
          )}

          {/* STOPWATCH LANYARD */}
          {cfg.accessory === 'stopwatch' && (
            <g>
              <path d="M58 104 L70 126 L82 104" fill="none" stroke="#38BDF8" strokeWidth="2" />
              <rect x="68.5" y="121" width="3" height="3" rx="0.8" fill="#94A3B8" />
              <circle cx="70" cy="130" r="6.5" fill="#0F172A" stroke="#CBD5E1" strokeWidth="1.8" />
              <circle cx="70" cy="130" r="4.5" fill="#F8FAFC" />
              <line x1="70" y1="130" x2="70" y2="127" stroke="#0F172A" strokeWidth="1.2" strokeLinecap="round" />
              <line x1="70" y1="130" x2="72.5" y2="131" stroke="#EF4444" strokeWidth="1.1" strokeLinecap="round" />
            </g>
          )}
        </g>

        {/* === NECK WITH SOFT CAST SHADOW === */}
        <path
          d={isFemale ? 'M61 90 L79 90 L80 107 C73 111, 67 111, 60 107 Z' : 'M59 89 L81 89 L83 107 C74 111, 66 111, 57 107 Z'}
          fill={skinMidShadow}
        />
        <path d="M60 91 C66 98, 74 98, 80 91 L80 101 C73 105, 67 105, 60 101 Z" fill={skinDeepShadow} fillOpacity="0.58" />

        {/* === PAINTERLY BIG-HEAD CARICATURE GROUP === */}
        <g>
          {/* Left & Right Ears with soft inner fold shading */}
          <path
            d="M35 55 C28 54, 27 65, 31 73 C34 78, 38 77, 40 73"
            fill={skinMidShadow}
            stroke={skinDeepShadow}
            strokeWidth="1.2"
          />
          <path d="M33 60 C31 63, 32 68, 35 71" fill="none" stroke={skinDeepShadow} strokeWidth="1.3" strokeLinecap="round" />

          <path
            d="M105 55 C112 54, 113 65, 109 73 C106 78, 102 77, 100 73"
            fill={skinMidShadow}
            stroke={skinDeepShadow}
            strokeWidth="1.2"
          />
          <path d="M107 60 C109 63, 108 68, 105 71" fill="none" stroke={skinDeepShadow} strokeWidth="1.3" strokeLinecap="round" />

          {/* Main Sculpted Caricature Head (large expressive cranium + charismatic tapered jaw like reference!) */}
          <path
            d={
              isFemale
                ? 'M38 48 C37 22, 52 14, 70 14 C88 14, 103 22, 102 48 C101 72, 92 94, 70 98 C48 94, 39 72, 38 48 Z'
                : 'M36 48 C35 21, 51 13, 70 13 C89 13, 105 21, 104 48 C103 73, 94 97, 70 101 C46 97, 37 73, 36 48 Z'
            }
            fill={`url(#${uid}_face)`}
            stroke={skinDeepShadow}
            strokeWidth="1.3"
          />

          {/* Soft Forehead & Cheekbone Painterly Highlights */}
          <ellipse cx="66" cy="34" rx="18" ry="9" fill={skinLight} fillOpacity="0.45" />
          <ellipse cx="50" cy="68" rx="9" ry="6" fill={`url(#${uid}_cheek)`} />
          <ellipse cx="90" cy="68" rx="9" ry="6" fill={`url(#${uid}_cheek)`} />

          {/* === FACIAL HAIR (Male) — CARVED CLEANLY AROUND MOUTH SO LIPS ARE ALWAYS 100% VISIBLE! === */}
          {!isFemale && cfg.facialHair === 'stubble' && (
            <path
              d="M37 68 C39 87, 51 99, 70 101 C89 99, 101 87, 103 68 C97 78, 88 85, 79 84 C77 78, 63 78, 61 84 C52 85, 43 78, 37 68 Z"
              fill={hairBase}
              fillOpacity="0.24"
            />
          )}

          {!isFemale && cfg.facialHair === 'beard' && (
            <g>
              {/* Full sculpted beard mass wrapping cheeks & chin while leaving clean window around lips */}
              <path
                d="M36 62 C35 84, 48 103, 70 105 C92 103, 105 84, 104 62 C98 73, 91 79, 84 80 C84 74, 79 71, 70 71 C61 71, 56 74, 56 80 C49 79, 42 73, 36 62 Z"
                fill={`url(#${uid}_beard)`}
              />
              {/* Clean skin window for the mouth & lower lip (exact reference style!) */}
              <path
                d="M57 77 C61 74, 79 74, 83 77 C83 84, 77 87, 70 87 C63 87, 57 84, 57 77 Z"
                fill={skinBase}
              />
              {/* Upper Mustache neatly above the upper lip */}
              <path
                d="M55 77 C58 71, 65 70, 70 71.5 C75 70, 82 71, 85 77 C81 75, 75 74.5, 70 75 C65 74.5, 59 75, 55 77 Z"
                fill={hairDeep}
              />
              {/* Soft soul-patch / chin shadow below mouth */}
              <path
                d="M65 86 Q70 89 75 86 L73 92 Q70 94 67 92 Z"
                fill={hairDeep}
                fillOpacity="0.72"
              />
              {/* Painterly beard texture brush strokes */}
              <path
                d="M44 78 Q46 90 52 96 M56 89 Q58 97 63 101 M70 91 L70 103 M84 89 Q82 97 77 101 M96 78 Q94 90 88 96"
                stroke={hairHighlight}
                strokeWidth="1.2"
                strokeOpacity="0.28"
                strokeLinecap="round"
                fill="none"
              />
            </g>
          )}

          {!isFemale && cfg.facialHair === 'goatee' && (
            <g>
              {/* Goatee framing chin & mustache while keeping mouth completely open and visible */}
              <path
                d="M56 75 C54 88, 59 101, 70 102 C81 101, 86 88, 84 75 C79 71, 61 71, 56 75 Z"
                fill={`url(#${uid}_beard)`}
              />
              <path
                d="M58 77 C62 74.5, 78 74.5, 82 77 C82 84, 76 86.5, 70 86.5 C64 86.5, 58 84, 58 77 Z"
                fill={skinBase}
              />
              <path
                d="M57 76.5 C60 72, 65 71, 70 72.2 C75 71, 80 72, 83 76.5 C79 74.8, 74 74.4, 70 74.8 C66 74.4, 61 74.8, 57 76.5 Z"
                fill={hairDeep}
              />
            </g>
          )}

          {/* === REALISTIC EXPRESSIVE CARICATURE EYES (Almond shape, shaded eyelids, irises & catchlights) === */}
          <g>
            {/* Subtle orbital shadow */}
            <ellipse cx="54" cy="54" rx="11" ry="6.5" fill={skinMidShadow} fillOpacity="0.45" />
            <ellipse cx="86" cy="54" rx="11" ry="6.5" fill={skinMidShadow} fillOpacity="0.45" />

            {/* Left Eye */}
            <path
              d="M44 54 C48 48.5, 59 48.5, 63 54 C59 58.5, 48 58.5, 44 54 Z"
              fill="#F8FAFC"
              stroke={SOFT_INK}
              strokeWidth="1.2"
            />
            <circle cx="54" cy="53.8" r="3.9" fill="#3B4252" />
            <circle cx="54" cy="53.8" r="2.1" fill="#0F172A" />
            <circle cx="55.3" cy="52.4" r="1.2" fill="#FFFFFF" />
            <path d="M43.5 53.5 C48 47.8, 59 47.8, 63.5 53.5" fill="none" stroke={SOFT_INK} strokeWidth="2.1" strokeLinecap="round" />

            {/* Right Eye */}
            <path
              d="M77 54 C81 48.5, 92 48.5, 96 54 C92 58.5, 81 58.5, 77 54 Z"
              fill="#F8FAFC"
              stroke={SOFT_INK}
              strokeWidth="1.2"
            />
            <circle cx="86" cy="53.8" r="3.9" fill="#3B4252" />
            <circle cx="86" cy="53.8" r="2.1" fill="#0F172A" />
            <circle cx="87.3" cy="52.4" r="1.2" fill="#FFFFFF" />
            <path d="M76.5 53.5 C81 47.8, 92 47.8, 96.5 53.5" fill="none" stroke={SOFT_INK} strokeWidth="2.1" strokeLinecap="round" />

            {/* Subtle lower eyelid crease */}
            <path d="M46 58.5 Q54 61 61 58.5" fill="none" stroke={skinDeepShadow} strokeWidth="1" strokeOpacity="0.6" strokeLinecap="round" />
            <path d="M79 58.5 Q86 61 94 58.5" fill="none" stroke={skinDeepShadow} strokeWidth="1" strokeOpacity="0.6" strokeLinecap="round" />

            {/* Female Lashes */}
            {isFemale && (
              <>
                <path d="M44 52 L40.5 49.5 M46 50 L43 47.5" stroke={SOFT_INK} strokeWidth="1.5" strokeLinecap="round" />
                <path d="M96 52 L99.5 49.5 M94 50 L97 47.5" stroke={SOFT_INK} strokeWidth="1.5" strokeLinecap="round" />
              </>
            )}
          </g>

          {/* === SCULPTED SHADED NOSE (Soft bridge, tip highlight, subtle nostrils like reference!) === */}
          <g>
            <path
              d="M68 53 C67 59, 64 64, 65 67.5 C67 70, 74 70, 76 67.5 C77 64, 74 59, 73 53 Z"
              fill={`url(#${uid}_nose)`}
            />
            <path
              d="M65.5 67.2 C67.5 69.8, 73.5 69.8, 75.5 67.2"
              fill="none"
              stroke={skinDeepShadow}
              strokeWidth="1.3"
              strokeLinecap="round"
            />
            <ellipse cx="67.8" cy="67.5" rx="1.4" ry="0.9" fill={skinDeepShadow} />
            <ellipse cx="73.2" cy="67.5" rx="1.4" ry="0.9" fill={skinDeepShadow} />
            <ellipse cx="70.2" cy="64.5" rx="2.4" ry="1.8" fill={skinLight} fillOpacity="0.7" />
          </g>

          {/* === EXPRESSIVE PAINTERLY EYEBROWS === */}
          {cfg.expression === 'focused' ? (
            <>
              <path d="M43 45.5 C50 44.5, 58 46.5, 64 49.5 C58 49.5, 50 48.5, 43 48 Z" fill={browColor} />
              <path d="M97 45.5 C90 44.5, 82 46.5, 76 49.5 C82 49.5, 90 48.5, 97 48 Z" fill={browColor} />
            </>
          ) : cfg.expression === 'passionate' ? (
            <>
              <path d="M43 46 C49 41, 58 41, 64 45.5 C58 45, 50 45.5, 43 48 Z" fill={browColor} />
              <path d="M97 46 C91 41, 82 41, 76 45.5 C82 45, 90 45.5, 97 48 Z" fill={browColor} />
            </>
          ) : (
            <>
              <path d="M43 46.5 C50 42.5, 58 43, 64 46.5 C58 46.2, 50 46.5, 43 48.5 Z" fill={browColor} />
              <path d="M76 46.5 C82 43, 90 42.5, 97 46.5 C90 46.5, 82 46.2, 76 46.5 Z" fill={browColor} />
            </>
          )}

          {/* === ALWAYS-VISIBLE EXPRESSIVE MOUTH & LIPS (Layered above beard & clearly shaded!) === */}
          {cfg.expression === 'confident' && (
            <g>
              {/* Full sculpted confident smile lips (just like the reference portrait!) */}
              <path
                d="M59 78.5 C64 76.8, 76 76.8, 82 77.5 C78 81.8, 63 82.2, 59 78.5 Z"
                fill={lipLowerColor}
              />
              <path
                d="M59 78.5 C64 76.5, 76 76.5, 82 77.5 C76 79, 65 79.3, 59 78.5 Z"
                fill={lipUpperColor}
              />
              <path
                d="M58.5 78.3 Q70 80.6 82.5 77.3"
                fill="none"
                stroke={SOFT_INK}
                strokeWidth="1.45"
                strokeLinecap="round"
              />
              <path
                d="M65 81.2 Q70 82.2 76 81"
                fill="none"
                stroke={lipHighlight}
                strokeWidth="1.3"
                strokeLinecap="round"
              />
            </g>
          )}

          {cfg.expression === 'smile' && (
            <g>
              {/* Open charismatic toothy smile */}
              <path
                d="M58 77.5 C64 85.5, 76 85.5, 82 77.5 C76 79.2, 64 79.2, 58 77.5 Z"
                fill="#FFFFFF"
                stroke={lipUpperColor}
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <path
                d="M58 77.5 Q70 79.5 82 77.5"
                fill="none"
                stroke={SOFT_INK}
                strokeWidth="1.3"
                strokeLinecap="round"
              />
              <path
                d="M63 83.2 Q70 85 77 83.2"
                fill="none"
                stroke={lipLowerColor}
                strokeWidth="2"
                strokeLinecap="round"
              />
            </g>
          )}

          {cfg.expression === 'focused' && (
            <g>
              <path
                d="M60 79.5 C65 77.8, 75 77.8, 80 79.5 C76 82, 64 82, 60 79.5 Z"
                fill={lipLowerColor}
              />
              <path
                d="M59.5 79.5 Q70 78.6 80.5 79.5"
                fill="none"
                stroke={SOFT_INK}
                strokeWidth="1.6"
                strokeLinecap="round"
              />
            </g>
          )}

          {cfg.expression === 'passionate' && (
            <g>
              <path
                d="M58 76.8 C64 75.2, 76 75.2, 82 76.8 C82 84.5, 76 86.5, 70 86.5 C64 86.5, 58 84.5, 58 76.8 Z"
                fill="#7F1D1D"
                stroke={lipUpperColor}
                strokeWidth="1.8"
              />
              <path d="M60.5 77.8 L79.5 77.8" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
              <ellipse cx="70" cy="84" rx="5" ry="2" fill="#F43F5E" />
            </g>
          )}

          {/* === PAINTERLY HAIRSTYLES WITH LAYERED HIGHLIGHTS & REALISTIC WAVES === */}
          {cfg.hairStyle === 'slick_back' && (
            <g>
              {/* Tapered shaded temples */}
              <path d="M35 51 C34 36, 37 26, 44 22 L41 47 Z" fill={hairDeep} />
              <path d="M105 51 C106 36, 103 26, 96 22 L99 47 Z" fill={hairDeep} />
              {/* Swept sculpted crown */}
              <path
                d="M36 45 C34 22, 48 8, 71 8 C89 8, 103 19, 105 44 C98 31, 88 23, 72 22 C54 21, 44 30, 36 45 Z"
                fill={`url(#${uid}_hair)`}
              />
              {/* Comb depth grooves */}
              <path
                d="M45 26 C58 17, 77 16, 93 25 M53 19 C67 12, 82 13, 93 21"
                fill="none"
                stroke={hairShadow}
                strokeWidth="1.2"
                strokeOpacity="0.45"
                strokeLinecap="round"
              />
              {/* Warm layered highlights & specular sheen */}
              <path
                d="M45 22 C58 12, 76 11, 91 19 M50 28 C64 19, 80 18, 95 27"
                fill="none"
                stroke={hairHighlight}
                strokeWidth="1.8"
                strokeOpacity="0.62"
                strokeLinecap="round"
              />
              <path
                d="M54 14 C65 9.5, 78 10.5, 88 15.5 M49 20 C59 14.5, 71 14, 82 17"
                fill="none"
                stroke={hairSheen}
                strokeWidth="1.45"
                strokeOpacity="0.72"
                strokeLinecap="round"
              />
            </g>
          )}

          {cfg.hairStyle === 'short_fade' && (
            <g>
              {/* Crisp skin-faded temple edges */}
              <path d="M36 48 C36 37, 38 29, 43 25 L41 44 Z" fill={hairDeep} fillOpacity="0.58" />
              <path d="M104 48 C104 37, 102 29, 97 25 L99 44 Z" fill={hairDeep} fillOpacity="0.58" />
              {/* Textured cropped top volume with subtle choppy front fringe */}
              <path
                d="M36 43 C36 21, 49 10, 70 10 C91 10, 104 21, 104 43 C98 33, 90 27, 82 26 L77 29 L71 25 L64 29 L58 26 C49 27, 42 33, 36 43 Z"
                fill={`url(#${uid}_hair)`}
              />
              {/* Sunlit textured crop highlights */}
              <path
                d="M47 21 C58 14, 79 14, 92 21 M52 25 C63 20, 76 20, 86 24"
                fill="none"
                stroke={hairHighlight}
                strokeWidth="1.8"
                strokeOpacity="0.6"
                strokeLinecap="round"
              />
              <path
                d="M55 15.5 C64 12, 74 12, 83 15.5 M60 21 C67 18.5, 74 18.5, 80 21"
                fill="none"
                stroke={hairSheen}
                strokeWidth="1.4"
                strokeOpacity="0.7"
                strokeLinecap="round"
              />
            </g>
          )}

          {cfg.hairStyle === 'side_part' && (
            <g>
              {/* Clean tapered lower side */}
              <path d="M36 48 C36 36, 39 27, 45 23 L42 46 Z" fill={hairDeep} />
              {/* Structured executive comb-over volume */}
              <path
                d="M36 46 C35 22, 49 9, 71 9 C92 9, 105 21, 105 47 C99 35, 91 27, 81 26 C68 25, 55 27, 47 32 C42 36, 39 41, 36 46 Z"
                fill={`url(#${uid}_hair)`}
              />
              {/* Crisp natural part line */}
              <path d="M50 14.5 L57 26.5" stroke={skinLight} strokeWidth="1.45" strokeOpacity="0.85" strokeLinecap="round" />
              {/* Deep wave crease & silky executive highlights */}
              <path
                d="M59 23 C73 20, 87 24, 97 34"
                fill="none"
                stroke={hairShadow}
                strokeWidth="1.2"
                strokeOpacity="0.45"
                strokeLinecap="round"
              />
              <path
                d="M58 17 C73 13, 89 18, 99 31 M62 22 C75 19, 88 23, 96 34"
                fill="none"
                stroke={hairHighlight}
                strokeWidth="1.7"
                strokeOpacity="0.64"
                strokeLinecap="round"
              />
              <path
                d="M61 13.5 C74 11.5, 86 15, 94 23"
                fill="none"
                stroke={hairSheen}
                strokeWidth="1.45"
                strokeOpacity="0.74"
                strokeLinecap="round"
              />
            </g>
          )}

          {cfg.hairStyle === 'curly' && (
            <g>
              {/* Organic layered curl mass with varied shapes and shadows */}
              <g fill={`url(#${uid}_hair)`}>
                <ellipse cx="42" cy="35" rx="10.5" ry="9.5" transform="rotate(-18 42 35)" />
                <ellipse cx="55" cy="21" rx="12" ry="10.5" transform="rotate(-10 55 21)" />
                <ellipse cx="71" cy="17" rx="13.5" ry="11" />
                <ellipse cx="87" cy="21" rx="12" ry="10.5" transform="rotate(12 87 21)" />
                <ellipse cx="98" cy="35" rx="10.5" ry="9.5" transform="rotate(18 98 35)" />
                <circle cx="38" cy="45" r="7" />
                <circle cx="102" cy="45" r="7" />
                <ellipse cx="63" cy="26" rx="8.5" ry="6.5" />
                <ellipse cx="79" cy="26" rx="8.5" ry="6.5" />
              </g>
              {/* Inner curl shadow spirals */}
              <path
                d="M46 27 C50 30, 56 29, 59 25 M65 23 C69 27, 75 26, 78 22 M82 26 C86 29, 92 28, 95 25"
                fill="none"
                stroke={hairShadow}
                strokeWidth="1.35"
                strokeOpacity="0.52"
                strokeLinecap="round"
              />
              {/* Luminous crescent curl highlights */}
              <path
                d="M49 17 C53 13, 59 13, 62 16 M65 13 C70 9.5, 76 10, 80 13.5 M82 17 C86 14, 91 15, 94 19 M37 31 C39 27, 44 26, 47 29 M94 31 C97 29, 101 30, 103 34"
                fill="none"
                stroke={hairSheen}
                strokeWidth="1.45"
                strokeOpacity="0.7"
                strokeLinecap="round"
              />
              <path
                d="M57 24 C61 21, 66 21, 69 24 M74 24 C78 21, 83 21, 86 24"
                fill="none"
                stroke={hairHighlight}
                strokeWidth="1.3"
                strokeOpacity="0.62"
                strokeLinecap="round"
              />
            </g>
          )}

          {cfg.hairStyle === 'buzz' && (
            <g>
              {/* Ultra-close cropped athletic buzz cut tightly hugging skull contour (NO bangs, faded temples) */}
              <path
                d="M36.5 47 C36 22, 51 13, 70 13 C89 13, 104 22, 103.5 47 C101 39, 98 33, 94 31 C86 27.5, 78 27, 70 27 C62 27, 54 27.5, 46 31 C42 33, 39 39, 36.5 47 Z"
                fill={`url(#${uid}_buzz_fade)`}
              />
              {/* Soft crown specular highlight & subtle cropped crew-cut grain */}
              <ellipse cx="64" cy="20" rx="16" ry="4.8" transform="rotate(-6 64 20)" fill={hairSheen} fillOpacity="0.28" />
              <path
                d="M49 23 Q52 21 55 22 M58 19 Q63 17.5 68 18.5 M73 18.5 Q78 18 82 19.5 M86 22 Q89 21.5 92 23.5"
                fill="none"
                stroke={hairHighlight}
                strokeWidth="1.15"
                strokeOpacity="0.45"
                strokeLinecap="round"
              />
              <path
                d="M46 29 C54 26.5, 86 26.5, 94 29"
                fill="none"
                stroke={hairDeep}
                strokeWidth="1"
                strokeOpacity="0.35"
                strokeLinecap="round"
              />
            </g>
          )}

          {cfg.hairStyle === 'bald' && (
            <g>
              <ellipse cx="60" cy="26" rx="11" ry="4.5" transform="rotate(-12 60 26)" fill="#FFFFFF" fillOpacity="0.34" />
              <circle cx="74" cy="23" r="2.2" fill="#FFFFFF" fillOpacity="0.28" />
            </g>
          )}

          {/* === REALISTIC FEMALE HAIRSTYLES (Each with unique crown, flowing front waves & highlights) === */}
          {cfg.hairStyle === 'long_waves' && (
            <g>
              {/* Soft off-center parted voluminous crown */}
              <path
                d="M33 49 C32 20, 48 8, 70 8 C92 8, 108 20, 107 49 C100 36, 91 28, 78 23 C71 21, 65 21, 60 24 C49 28, 40 36, 33 49 Z"
                fill={`url(#${uid}_hair)`}
              />
              {/* Left cascading S-curved wavy front lock draping gracefully past cheek & onto left shoulder */}
              <path
                d="M42 29 C32 39, 28 54, 33 70 C36 81, 29 94, 27 108 C25 119, 30 129, 38 135 C37 125, 38 114, 42 103 C46 92, 41 81, 41 69 C41 56, 42 44, 46 34 Z"
                fill={`url(#${uid}_hair_wave)`}
              />
              {/* Right cascading S-curved wavy front lock draping asymmetrically past cheek & onto right shoulder */}
              <path
                d="M98 29 C108 39, 112 54, 107 70 C104 81, 111 94, 113 108 C115 119, 110 129, 102 135 C103 125, 102 114, 98 103 C94 92, 99 81, 99 69 C99 56, 98 44, 94 34 Z"
                fill={`url(#${uid}_hair_wave)`}
              />
              {/* Delicate parted forehead fringe & shadow grooves */}
              <path d="M63 14.5 C63.5 18, 63 21, 61.5 23.5" stroke={skinLight} strokeWidth="1.2" strokeOpacity="0.7" strokeLinecap="round" />
              <path
                d="M36 46 C31 59, 38 72, 34 88 C31 99, 32 112, 36 125 M104 46 C109 59, 102 72, 106 88 C109 99, 108 112, 104 125"
                fill="none"
                stroke={hairShadow}
                strokeWidth="1.35"
                strokeOpacity="0.52"
                strokeLinecap="round"
              />
              {/* Luminous crown & S-wave strand highlights */}
              <path
                d="M44 21 C52 14, 59 13, 62 16 M66 15 C76 12, 89 15, 97 24"
                fill="none"
                stroke={hairSheen}
                strokeWidth="1.65"
                strokeOpacity="0.76"
                strokeLinecap="round"
              />
              <path
                d="M37 42 C32 54, 38 66, 35 79 C32 91, 30 103, 33 117 M103 42 C108 54, 102 66, 105 79 C108 91, 110 103, 107 117"
                fill="none"
                stroke={hairHighlight}
                strokeWidth="1.55"
                strokeOpacity="0.68"
                strokeLinecap="round"
              />
              <path
                d="M33 61 C34 67, 36 72, 34 78 M31 96 C29 103, 30 109, 32 114 M107 61 C106 67, 104 72, 106 78 M109 96 C111 103, 110 109, 108 114"
                fill="none"
                stroke={hairSheen}
                strokeWidth="1.35"
                strokeOpacity="0.7"
                strokeLinecap="round"
              />
            </g>
          )}

          {cfg.hairStyle === 'layered' && (
            <g>
              {/* Soft center-parted salon crown with airy curtain bangs framing temples */}
              <path
                d="M34 48 C33 20, 49 9, 70 9 C91 9, 107 20, 106 48 C100 37, 92 29, 80 25 C75 23, 72 20, 70 18 C68 20, 65 23, 60 25 C48 29, 40 37, 34 48 Z"
                fill={`url(#${uid}_hair)`}
              />
              {/* Soft swooping curtain bangs curving away from center part */}
              <path
                d="M69 18 C62 24, 51 28, 41 42 C46 36, 56 32, 65 26 Z"
                fill={`url(#${uid}_hair_wave)`}
              />
              <path
                d="M71 18 C78 24, 89 28, 99 42 C94 36, 84 32, 75 26 Z"
                fill={`url(#${uid}_hair_wave)`}
              />
              {/* Multi-tiered feathered medium-length wavy side layers with flicked ends */}
              <path
                d="M41 34 C33 47, 31 64, 34 80 C36 91, 31 102, 37 113 C42 106, 44 97, 42 86 C45 77, 41 64, 42 52 Z"
                fill={`url(#${uid}_hair_wave)`}
              />
              <path
                d="M99 34 C107 47, 109 64, 106 80 C104 91, 109 102, 103 113 C98 106, 96 97, 98 86 C95 77, 99 64, 98 52 Z"
                fill={`url(#${uid}_hair_wave)`}
              />
              {/* Center part accent & layered depth lines */}
              <path d="M70 12.5 L70 19.5" stroke={skinLight} strokeWidth="1.2" strokeOpacity="0.72" strokeLinecap="round" />
              <path
                d="M37 56 C35 69, 40 81, 37 96 M103 56 C105 69, 100 81, 103 96"
                fill="none"
                stroke={hairShadow}
                strokeWidth="1.25"
                strokeOpacity="0.5"
                strokeLinecap="round"
              />
              {/* Sun-kissed balayage highlights on crown, curtain bangs & feathered ends */}
              <path
                d="M47 20 C55 14, 63 13, 68 16 M72 16 C77 13, 85 14, 93 20"
                fill="none"
                stroke={hairSheen}
                strokeWidth="1.55"
                strokeOpacity="0.74"
                strokeLinecap="round"
              />
              <path
                d="M45 33 C51 28, 59 25, 65 22 M95 33 C89 28, 81 25, 75 22"
                fill="none"
                stroke={hairHighlight}
                strokeWidth="1.35"
                strokeOpacity="0.68"
                strokeLinecap="round"
              />
              <path
                d="M36 66 C35 76, 39 87, 36 99 M104 66 C105 76, 101 87, 104 99"
                fill="none"
                stroke={hairSheen}
                strokeWidth="1.35"
                strokeOpacity="0.66"
                strokeLinecap="round"
              />
            </g>
          )}

          {cfg.hairStyle === 'sleek_bob' && (
            <g>
              {/* Chic side-parted smooth bob crown */}
              <path
                d="M34 48 C33 20, 49 10, 70 10 C91 10, 107 20, 106 48 C100 35, 91 26, 78 23 C65 21, 56 22, 48 28 C41 34, 37 40, 34 48 Z"
                fill={`url(#${uid}_hair)`}
              />
              {/* Sleek jawline-hugging curved-in bob panels with soft natural bend */}
              <path
                d="M41 33 C33 47, 31 68, 37 84 C40 92, 47 96, 53 96 C47 90, 43 81, 41 69 C40 57, 41 44, 44 36 Z"
                fill={`url(#${uid}_hair_wave)`}
              />
              <path
                d="M99 33 C107 47, 109 68, 103 84 C100 92, 93 96, 87 96 C93 90, 97 81, 99 69 C100 57, 99 44, 96 36 Z"
                fill={`url(#${uid}_hair_wave)`}
              />
              {/* Crisp side part & studio glossy angel-ring highlight */}
              <path d="M54 14.5 L58 22.5" stroke={skinLight} strokeWidth="1.25" strokeOpacity="0.72" strokeLinecap="round" />
              <path
                d="M44 24 C55 15, 76 14, 94 24"
                fill="none"
                stroke={hairSheen}
                strokeWidth="2"
                strokeOpacity="0.76"
                strokeLinecap="round"
              />
              <path
                d="M37 54 C35 66, 38 78, 45 89 M103 54 C105 66, 102 78, 95 89"
                fill="none"
                stroke={hairHighlight}
                strokeWidth="1.5"
                strokeOpacity="0.66"
                strokeLinecap="round"
              />
            </g>
          )}

          {cfg.hairStyle === 'ponytail' && (
            <g>
              {/* Sleek pulled-back crown curving smoothly away from face */}
              <path
                d="M36 47 C35 21, 50 11, 70 11 C90 11, 105 21, 104 47 C99 34, 89 24, 70 23 C51 24, 41 34, 36 47 Z"
                fill={`url(#${uid}_hair)`}
              />
              {/* Delicate wispy face-framing tendrils beside the temples */}
              <path
                d="M40 36 C36 46, 35 58, 38 69"
                fill="none"
                stroke={hairMid}
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              <path
                d="M100 36 C104 46, 105 58, 102 69"
                fill="none"
                stroke={hairMid}
                strokeWidth="2.1"
                strokeLinecap="round"
              />
              {/* Swept-back glossy highlight streaks converging toward the ponytail */}
              <path
                d="M46 25 C58 16, 75 15, 92 24 M52 21 C65 14, 80 15, 95 27 M58 16 C70 12, 83 14, 94 21"
                fill="none"
                stroke={hairSheen}
                strokeWidth="1.5"
                strokeOpacity="0.7"
                strokeLinecap="round"
              />
              <path
                d="M39 42 C37 50, 36 58, 38 65 M101 42 C103 50, 104 58, 102 65"
                fill="none"
                stroke={hairHighlight}
                strokeWidth="1"
                strokeOpacity="0.6"
                strokeLinecap="round"
              />
            </g>
          )}

          {cfg.hairStyle === 'braided_bun' && (
            <g>
              {/* Softly center-parted pulled-back sleek crown */}
              <path
                d="M36 48 C35 21, 50 11, 70 11 C90 11, 105 21, 104 48 C99 35, 89 26, 76 23 C72 22, 70 20, 70 18 C70 20, 68 22, 64 23 C51 26, 41 35, 36 48 Z"
                fill={`url(#${uid}_hair)`}
              />
              <path d="M70 13.5 L70 20" stroke={skinLight} strokeWidth="1.2" strokeOpacity="0.72" strokeLinecap="round" />
              {/* Soft loose temple wisps */}
              <path d="M39 41 C36 49, 36 57, 39 63 M101 41 C104 49, 104 57, 101 63" fill="none" stroke={hairMid} strokeWidth="1.8" strokeLinecap="round" />
              {/* Radial sheen highlights sweeping upward into the topknot */}
              <path
                d="M45 27 C53 19, 61 15, 67 14 M95 27 C87 19, 79 15, 73 14"
                fill="none"
                stroke={hairSheen}
                strokeWidth="1.55"
                strokeOpacity="0.72"
                strokeLinecap="round"
              />
              <path
                d="M49 29 C56 23, 62 20, 68 18 M91 29 C84 23, 78 20, 72 18"
                fill="none"
                stroke={hairHighlight}
                strokeWidth="1.3"
                strokeOpacity="0.6"
                strokeLinecap="round"
              />
            </g>
          )}

          {cfg.hairStyle === 'pixie' && (
            <g>
              {/* Airy lifted feminine pixie crown with soft tousled silhouette (totally distinct from buzz!) */}
              <path
                d="M35 49 C33 27, 42 12, 58 8 C71 5.5, 86 9, 96 17 C104 24, 107 36, 105 51 C101 42, 98 36, 94 32 C84 26, 68 24, 52 29 C44 33, 39 40, 35 49 Z"
                fill={`url(#${uid}_hair)`}
              />
              {/* Signature asymmetric feathered side-swept bangs curving diagonally across the forehead */}
              <path
                d="M49 17 C62 16, 82 21, 98 37 C91 34, 83 31, 75 30 C82 34, 89 39, 94 45 C83 39, 71 35, 57 34 C51 34, 44 37, 38 44 C41 33, 45 23, 49 17 Z"
                fill={`url(#${uid}_hair_wave)`}
              />
              {/* Delicate tapered ear-tuck wisps framing cheeks */}
              <path d="M36 44 C34 52, 35 60, 39 64 C40 58, 39 51, 40 45 Z" fill={hairMid} />
              <path d="M104 45 C106 53, 105 61, 101 64 C100 58, 101 51, 100 45 Z" fill={hairMid} />
              {/* Feathered pixie texture & luminous multi-strand highlights */}
              <path
                d="M52 22 C65 21, 79 25, 91 35 M49 27 C61 26, 74 29, 85 37"
                fill="none"
                stroke={hairShadow}
                strokeWidth="1.15"
                strokeOpacity="0.45"
                strokeLinecap="round"
              />
              <path
                d="M50 15 C63 11, 79 13, 91 22 M54 20 C67 19, 81 24, 92 33"
                fill="none"
                stroke={hairSheen}
                strokeWidth="1.6"
                strokeOpacity="0.76"
                strokeLinecap="round"
              />
              <path
                d="M43 32 C51 25, 62 24, 74 28 M62 29 C72 30, 82 34, 89 40"
                fill="none"
                stroke={hairHighlight}
                strokeWidth="1.35"
                strokeOpacity="0.68"
                strokeLinecap="round"
              />
            </g>
          )}

          {/* === MANAGER TOUCHLINE CAP ACCESSORY === */}
          {cfg.accessory === 'cap' && (
            <g>
              <path
                d="M35 36 C36 14, 52 7, 70 7 C88 7, 104 14, 105 36 Z"
                fill={outfitBase}
                stroke={SOFT_INK}
                strokeWidth="1.5"
              />
              {/* Curved brim */}
              <path
                d="M32 35 C52 29, 88 29, 109 35 C95 40, 46 40, 32 35 Z"
                fill={outfitDark}
                stroke={SOFT_INK}
                strokeWidth="1.4"
              />
              {/* Club crest dot on cap front */}
              <circle cx="70" cy="21" r="4.2" fill="#10B981" stroke="#F8FAFC" strokeWidth="1.2" />
            </g>
          )}

          {/* === THICK MODERN GLASSES (Reference signature!) & TACTICAL ROUND GLASSES === */}
          {cfg.glasses === 'classic' && (
            <g>
              {/* Thick bold dark frame like reference */}
              <path
                d="M39 46 C46 44.5, 61 44.5, 66 48 L65 59 C63 63, 45 63.5, 41 58.5 Z"
                fill="rgba(255,255,255,0.08)"
                stroke="#111318"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <path
                d="M101 46 C94 44.5, 79 44.5, 74 48 L75 59 C77 63, 95 63.5, 99 58.5 Z"
                fill="rgba(255,255,255,0.08)"
                stroke="#111318"
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              <path d="M65.5 49.5 Q70 48 74.5 49.5" fill="none" stroke="#111318" strokeWidth="3.2" />
              <line x1="34" y1="50" x2="40" y2="48.5" stroke="#111318" strokeWidth="2.8" />
              <line x1="100" y1="48.5" x2="106" y2="50" stroke="#111318" strokeWidth="2.8" />
              <path d="M44 49 L49 48.5" stroke="#FFFFFF" strokeWidth="1.3" strokeOpacity="0.55" strokeLinecap="round" />
              <path d="M79 49 L84 48.5" stroke="#FFFFFF" strokeWidth="1.3" strokeOpacity="0.55" strokeLinecap="round" />
            </g>
          )}

          {cfg.glasses === 'tactical' && (
            <g>
              <circle cx="53" cy="54" r="11" fill="rgba(16,185,129,0.09)" stroke="#10B981" strokeWidth="2.4" />
              <circle cx="87" cy="54" r="11" fill="rgba(16,185,129,0.09)" stroke="#10B981" strokeWidth="2.4" />
              <line x1="64" y1="53.5" x2="76" y2="53.5" stroke="#10B981" strokeWidth="2.4" />
              <line x1="35" y1="53" x2="42" y2="53.5" stroke="#10B981" strokeWidth="2.2" />
              <line x1="98" y1="53.5" x2="105" y2="53" stroke="#10B981" strokeWidth="2.2" />
            </g>
          )}

          {/* === TOUCHLINE HEADSET === */}
          {cfg.accessory === 'headset' && (
            <g>
              <path d="M35 55 C34 18, 106 18, 105 58" fill="none" stroke="#1E293B" strokeWidth="2.8" />
              <rect x="99" y="55" width="9" height="16" rx="4.5" fill="#1E293B" stroke={SOFT_INK} strokeWidth="1.5" />
              <circle cx="103.5" cy="63" r="2.2" fill="#10B981" />
              <path d="M101 70 Q94 84 80 82" fill="none" stroke="#1E293B" strokeWidth="2.1" strokeLinecap="round" />
              <circle cx="79" cy="82" r="2.6" fill="#10B981" stroke={SOFT_INK} strokeWidth="1.2" />
            </g>
          )}
        </g>

        {/* === HAND-HELD COACHING PROPS (Foreground side elements inspired by reference) === */}
        {cfg.accessory === 'tactics_board' && (
          <g transform="rotate(-8 118 118)">
            <rect x="103" y="96" width="28" height="36" rx="3" fill="#0F172A" stroke="#94A3B8" strokeWidth="1.6" />
            <rect x="112" y="93" width="10" height="4" rx="1" fill="#CBD5E1" />
            <rect x="106" y="100" width="22" height="29" rx="1.5" fill="#065F46" />
            <line x1="106" y1="114.5" x2="128" y2="114.5" stroke="#A7F3D0" strokeWidth="0.9" />
            <circle cx="117" cy="114.5" r="3" fill="none" stroke="#A7F3D0" strokeWidth="0.9" />
            {/* Tactical X-O arrows */}
            <circle cx="112" cy="106" r="1.5" fill="#FBBF24" />
            <circle cx="122" cy="107" r="1.5" fill="#FBBF24" />
            <circle cx="117" cy="122" r="1.5" fill="#38BDF8" />
            <path d="M117 120 L121 110" stroke="#F8FAFC" strokeWidth="1" strokeDasharray="1.5 1" />
          </g>
        )}

        {cfg.accessory === 'coffee_mug' && (
          <g>
            {/* Touchline espresso/coffee mug */}
            <path d="M14 108 Q16 102 14 98 M20 107 Q22 101 20 97" stroke="#E2E8F0" strokeWidth="1.2" strokeOpacity="0.65" fill="none" strokeLinecap="round" />
            <rect x="9" y="111" width="17" height="19" rx="2.5" fill="#F8FAFC" stroke={SOFT_INK} strokeWidth="1.5" />
            <path d="M26 115 C31 115, 31 125, 26 125" fill="none" stroke="#F8FAFC" strokeWidth="2.4" />
            <rect x="9.5" y="117" width="16" height="5" fill="#10B981" />
          </g>
        )}
      </g>
    </svg>
  );
};
