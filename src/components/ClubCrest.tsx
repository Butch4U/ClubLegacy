import React, { useId } from 'react';
import { CrestConfig, CrestEmblem, CrestFontId, CrestPattern, CrestShape } from '../types/game';

interface ClubCrestProps {
  crest: CrestConfig;
  size?: number;
  className?: string;
}

export interface CrestFontSpec {
  id: CrestFontId;
  label: string;
  family: string;
  weight: number;
  italic?: boolean;
  letterSpacing: string;
  videoLocked: boolean;
  tagline: string;
}

export const CREST_FONTS: CrestFontSpec[] = [
  {
    id: 'sans_bold',
    label: 'Club Sans',
    family: '"Manrope", system-ui, sans-serif',
    weight: 800,
    letterSpacing: '0.06em',
    videoLocked: false,
    tagline: 'Clean modern badge lettering',
  },
  {
    id: 'condensed',
    label: 'Matchday Display',
    family: '"Outfit", "Arial Narrow", Impact, sans-serif',
    weight: 800,
    letterSpacing: '0.08em',
    videoLocked: false,
    tagline: 'Bold stadium scoreboard style',
  },
  {
    id: 'serif_royal',
    label: 'Royal Serif',
    family: 'Georgia, "Times New Roman", serif',
    weight: 700,
    letterSpacing: '0.07em',
    videoLocked: false,
    tagline: 'Classic heritage club typography',
  },
  {
    id: 'mono_tech',
    label: 'Tactical Mono',
    family: '"IBM Plex Mono", ui-monospace, monospace',
    weight: 700,
    letterSpacing: '0.04em',
    videoLocked: false,
    tagline: 'Sharp modern esports monogram',
  },
  {
    id: 'ultra_display',
    label: 'Ferrari Ultra',
    family: 'Impact, "Arial Black", sans-serif',
    weight: 900,
    letterSpacing: '0.1em',
    videoLocked: true,
    tagline: 'Heavyweight championship block',
  },
  {
    id: 'gothic_crest',
    label: 'Imperial Gothic',
    family: '"Palatino Linotype", "Book Antiqua", Palatino, serif',
    weight: 900,
    letterSpacing: '0.12em',
    videoLocked: true,
    tagline: 'Regal European dynasty badge',
  },
  {
    id: 'italic_speed',
    label: 'Turbo Velocity',
    family: '"Trebuchet MS", "Arial Black", sans-serif',
    weight: 900,
    italic: true,
    letterSpacing: '0.09em',
    videoLocked: true,
    tagline: 'Dynamic racing-italic monogram',
  },
  {
    id: 'championship_script',
    label: 'Legacy Script',
    family: '"Brush Script MT", "Segoe Script", cursive',
    weight: 700,
    letterSpacing: '0.04em',
    videoLocked: true,
    tagline: 'Signature luxury trophy script',
  },
];

export function getCrestFontSpec(fontId?: CrestFontId): CrestFontSpec {
  return CREST_FONTS.find((f) => f.id === fontId) ?? CREST_FONTS[0];
}

function getShapePath(shape: CrestShape): string {
  switch (shape) {
    case 'classic':
      return 'M14 10 H86 V54 C86 76 68 89 50 95 C32 89 14 76 14 54 Z';
    case 'diamond':
      return 'M50 5 L92 48 L50 95 L8 48 Z';
    case 'rounded':
      return 'M50 6 C77 6 92 22 92 50 C92 78 77 94 50 94 C23 94 8 78 8 50 C8 22 23 6 50 6 Z';
    case 'hexagon':
      return 'M50 5 L89 27 V73 L50 95 L11 73 V27 Z';
    case 'crest_crown':
      return 'M16 20 L31 10 L50 20 L69 10 L84 20 V56 C84 77 67 89 50 95 C33 89 16 77 16 56 Z';
    case 'pennant':
      return 'M14 9 H86 V60 L50 95 L14 60 Z';
    case 'octagon':
      return 'M31 7 H69 L92 30 V70 L69 93 H31 L8 70 V30 Z';
    case 'shield':
    default:
      return 'M50 5 L88 18 V52 C88 73 72 86 50 95 C28 86 12 73 12 52 V18 Z';
  }
}

function renderPattern(pattern: CrestPattern, secondary: string) {
  switch (pattern) {
    case 'stripes':
      return (
        <>
          <rect x="20" y="0" width="14" height="100" fill={secondary} />
          <rect x="46" y="0" width="14" height="100" fill={secondary} />
          <rect x="72" y="0" width="14" height="100" fill={secondary} />
        </>
      );
    case 'halves':
      return <rect x="50" y="0" width="50" height="100" fill={secondary} />;
    case 'sash':
      return <polygon points="-10,85 85,-10 110,15 15,110" fill={secondary} />;
    case 'hoops':
      return (
        <>
          <rect x="0" y="20" width="100" height="15" fill={secondary} />
          <rect x="0" y="50" width="100" height="15" fill={secondary} />
          <rect x="0" y="80" width="100" height="14" fill={secondary} />
        </>
      );
    case 'quarters':
      return (
        <>
          <rect x="50" y="0" width="50" height="50" fill={secondary} />
          <rect x="0" y="50" width="50" height="50" fill={secondary} />
        </>
      );
    case 'chevron':
      return (
        <>
          <polygon points="0,34 50,58 100,34 100,50 50,74 0,50" fill={secondary} />
          <polygon points="0,60 50,84 100,60 100,72 50,96 0,72" fill={secondary} opacity="0.7" />
        </>
      );
    case 'solid':
    default:
      return null;
  }
}

function renderEmblem(emblem: CrestEmblem, color: string) {
  switch (emblem) {
    case 'crown':
      return (
        <path
          d="M28 60 L32 37 L42 46 L50 32 L58 46 L68 37 L72 60 Z M28 63 H72 V68 H28 Z"
          fill={color}
          stroke="#0B0F17"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      );
    case 'star':
      return (
        <polygon
          points="50,27 56.5,42 73,43.5 60.5,54 64.5,70 50,61.5 35.5,70 39.5,54 27,43.5 43.5,42"
          fill={color}
          stroke="#0B0F17"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      );
    case 'ball':
      return (
        <g stroke="#0B0F17" strokeWidth="2.1">
          <circle cx="50" cy="50" r="19" fill={color} />
          <polygon points="50,39 58,45 55,55 45,55 42,45" fill="#0B0F17" />
          <line x1="50" y1="39" x2="50" y2="31" />
          <line x1="58" y1="45" x2="66" y2="42" />
          <line x1="55" y1="55" x2="62" y2="63" />
          <line x1="45" y1="55" x2="38" y2="63" />
          <line x1="42" y1="45" x2="34" y2="42" />
        </g>
      );
    case 'eagle':
      return (
        <path
          d="M25 42 C34 38 41 40 46 44 L50 33 L54 44 C59 40 66 38 75 42 C70 50 63 54 57 55 L63 67 L50 61 L37 67 L43 55 C37 54 30 50 25 42 Z"
          fill={color}
          stroke="#0B0F17"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
      );
    case 'flame':
      return (
        <path
          d="M50 26 C59 38 67 45 67 56 C67 66 59.5 72 50 72 C40.5 72 33 66 33 56 C33 49 37 43 41 38 C40 44 43 47 46 47 C44 40 46 33 50 26 Z"
          fill={color}
          stroke="#0B0F17"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
      );
    case 'anchor':
      return (
        <path
          d="M50 29 C53.5 29 56 31.5 56 35 C56 37.8 54.2 40 52 40.7 V62 C58 61.5 63 58 65 53 L70 56 C66.5 64 59 69 50 69 C41 69 33.5 64 30 56 L35 53 C37 58 42 61.5 48 62 V40.7 C45.8 40 44 37.8 44 35 C44 31.5 46.5 29 50 29 Z M38 44 H62 V48 H38 Z"
          fill={color}
          stroke="#0B0F17"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      );
    case 'lion':
      return (
        <path
          d="M36 33 L42 38 L50 31 L58 38 L64 33 L67 44 L71 51 L65 59 L62 67 L50 72 L38 67 L35 59 L29 51 L33 44 Z M42 48 H47 V52 H42 Z M53 48 H58 V52 H53 Z M46 58 H54 L50 63 Z"
          fill={color}
          stroke="#0B0F17"
          strokeWidth="2"
          strokeLinejoin="round"
        />
      );
    case 'lightning':
      return (
        <polygon
          points="56,26 34,53 48,53 43,74 67,46 53,46"
          fill={color}
          stroke="#0B0F17"
          strokeWidth="2.2"
          strokeLinejoin="round"
        />
      );
    case 'sword':
      return (
        <path
          d="M50 24 L55 34 V56 H64 V61 H54 V72 H46 V61 H36 V56 H45 V34 Z"
          fill={color}
          stroke="#0B0F17"
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
      );
    case 'laurel':
      return (
        <g fill={color} stroke="#0B0F17" strokeWidth="1.7">
          <path d="M46 69 C33 65 27 54 31 38 C36 42 38 48 37 54 C40 50 43 47 46 47 C43 53 43 60 47 65 Z" />
          <path d="M54 69 C67 65 73 54 69 38 C64 42 62 48 63 54 C60 50 57 47 54 47 C57 53 57 60 53 65 Z" />
          <polygon points="50,30 53.5,38 62,38.8 55.5,44 57.5,52 50,47.5 42.5,52 44.5,44 38,38.8 46.5,38" />
        </g>
      );
    case 'goat_phoenix':
      return (
        <g stroke="#0B0F17" strokeWidth="1.9" strokeLinejoin="round">
          <path
            d="M50 22 L56 36 L75 30 L64 46 L77 56 L58 58 L50 74 L42 58 L23 56 L36 46 L25 30 L44 36 Z"
            fill="#F59E0B"
          />
          <polygon points="50,32 56,48 50,62 44,48" fill="#FF2800" />
          <circle cx="50" cy="46" r="4" fill="#FFFFFF" />
        </g>
      );
    case 'goat_dragon':
      return (
        <g stroke="#0B0F17" strokeWidth="1.9" strokeLinejoin="round">
          <path
            d="M27 36 L41 32 L50 23 L59 32 L73 36 L68 50 L74 62 L58 63 L50 75 L42 63 L26 62 L32 50 Z"
            fill="#38BDF8"
          />
          <path d="M38 44 L50 38 L62 44 L56 56 L50 64 L44 56 Z" fill="#0B1120" />
          <polygon points="43,46 48,49 44,51" fill="#FF2800" />
          <polygon points="57,46 52,49 56,51" fill="#FF2800" />
        </g>
      );
    case 'goat_obsidian_crown':
      return (
        <g stroke="#0B0F17" strokeWidth="1.9" strokeLinejoin="round">
          <path
            d="M24 62 L29 33 L41 44 L50 25 L59 44 L71 33 L76 62 Z"
            fill="#F59E0B"
          />
          <rect x="25" y="63" width="50" height="8" rx="2" fill="#0B1120" stroke="#F59E0B" strokeWidth="1.8" />
          <polygon points="50,35 55,46 50,55 45,46" fill="#0088FF" />
          <circle cx="35" cy="49" r="3" fill="#FF2800" />
          <circle cx="65" cy="49" r="3" fill="#FF2800" />
        </g>
      );
    case 'goat_titan_wing':
      return (
        <g stroke="#0B0F17" strokeWidth="1.9" strokeLinejoin="round">
          <path d="M48 64 L22 44 L29 36 L46 47 L28 28 L38 25 L50 42 L62 25 L72 28 L54 47 L71 36 L78 44 L52 64 Z" fill="#E2E8F0" />
          <polygon points="50,36 58,52 50,74 42,52" fill="#0088FF" />
          <polygon points="50,43 54,53 50,63 46,53" fill="#FF2800" />
        </g>
      );
    default:
      return null;
  }
}

export const ClubCrest: React.FC<ClubCrestProps> = ({ crest, size = 44, className = '' }) => {
  const uid = useId().replace(/:/g, '');
  const clipId = `crest-clip-${uid}`;
  const path = getShapePath(crest.shape);
  const accent = crest.accentColor || '#FFFFFF';
  const monogram = (crest.monogram ?? '').trim().toUpperCase().slice(0, 4);
  const fontSpec = getCrestFontSpec(crest.font);

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <clipPath id={clipId}>
          <path d={path} />
        </clipPath>
        <linearGradient id={`sheen-${uid}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.26" />
          <stop offset="48%" stopColor="#FFFFFF" stopOpacity="0.03" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.30" />
        </linearGradient>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        <rect x="0" y="0" width="100" height="100" fill={crest.primaryColor} />
        {renderPattern(crest.pattern, crest.secondaryColor)}
        <rect x="0" y="0" width="100" height="100" fill={`url(#sheen-${uid})`} />
      </g>

      {/* Outer Metallic Rim */}
      <path d={path} fill="none" stroke="#E2E8F0" strokeWidth="3.5" strokeLinejoin="round" />
      <path d={path} fill="none" stroke="#0B0F17" strokeWidth="1.2" strokeLinejoin="round" />

      {/* Emblem (nudged slightly up when monogram ribbon is active) */}
      <g transform={monogram ? 'translate(0, -10) scale(0.84) translate(9.5, 4)' : undefined}>
        {renderEmblem(crest.emblem, accent)}
      </g>

      {/* Optional Custom Monogram Banner */}
      {monogram && (
        <g>
          <rect
            x="16"
            y="60"
            width="68"
            height="20"
            rx="5"
            fill="#070D1A"
            fillOpacity="0.92"
            stroke={accent}
            strokeWidth="2"
          />
          <text
            x="50"
            y="74.5"
            textAnchor="middle"
            fill={accent}
            fontSize={monogram.length >= 4 ? '12.5' : '14.5'}
            fontWeight={fontSpec.weight}
            fontStyle={fontSpec.italic ? 'italic' : 'normal'}
            style={{
              fontFamily: fontSpec.family,
              letterSpacing: fontSpec.letterSpacing,
            }}
          >
            {monogram}
          </text>
        </g>
      )}
    </svg>
  );
};
