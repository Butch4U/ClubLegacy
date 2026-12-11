import React, { useId } from 'react';
import { KIT_NUMBER_FONTS, normalizeKitConfig } from '../data/kitCatalog';
import { ActiveSponsorDeal, CrestConfig, KitConfig } from '../types/game';
import { ClubCrest } from './ClubCrest';
import { SponsorLogoArtwork } from './SponsorLogo';

interface KitPreviewProps {
  kit: KitConfig;
  crest?: CrestConfig;
  activeSponsor?: Pick<ActiveSponsorDeal, 'sponsorId' | 'name' | 'accentColor'> | null;
  shirtNumber?: number | string;
  size?: 'sm' | 'md' | 'lg' | number;
  showShorts?: boolean;
  label?: string;
}

export const KitPreview: React.FC<KitPreviewProps> = ({
  kit: rawKit,
  crest,
  activeSponsor,
  shirtNumber,
  size = 'md',
  showShorts = true,
  label,
}) => {
  const kit = normalizeKitConfig(rawKit);
  const rawUid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const clipId = `kit-body-${rawUid}`;
  const gradId = `kit-grad-${rawUid}`;
  const auroraId = `kit-aurora-${rawUid}`;
  const sheenId = `kit-sheen-${rawUid}`;
  const hexPatId = `kit-hex-${rawUid}`;

  const displayNumber =
    shirtNumber !== undefined ? String(shirtNumber) : String(kit.previewNumber ?? 10);
  const fontMeta =
    KIT_NUMBER_FONTS.find((f) => f.id === kit.numberFont) ?? KIT_NUMBER_FONTS[0];
  const sponsorClean = (kit.sponsorText ?? '').trim().slice(0, 14);

  const dims =
    typeof size === 'number'
      ? {
          w: size,
          h: showShorts ? Math.round(size * 1.25) : Math.round(size * 0.88),
          crestSize: Math.max(10, Math.round(size * 0.2)),
        }
      : size === 'lg'
      ? { w: 178, h: showShorts ? 218 : 148, crestSize: 28 }
      : size === 'sm'
      ? { w: 72, h: showShorts ? 90 : 62, crestSize: 13 }
      : { w: 122, h: showShorts ? 150 : 104, crestSize: 20 };

  const isCompact = typeof size === 'number' ? size < 85 : size === 'sm';
  const trimColor = kit.accentColor || kit.secondaryColor;

  return (
    <div className="inline-flex flex-col items-center gap-1 select-none">
      <div
        className="relative flex items-center justify-center"
        style={{ width: dims.w, height: dims.h }}
      >
        <svg
          viewBox={showShorts ? '0 0 160 200' : '0 0 160 134'}
          width={dims.w}
          height={dims.h}
          className="drop-shadow-[0_10px_18px_rgba(0,0,0,0.45)]"
        >
          <defs>
            <clipPath id={clipId}>
              {/* Jersey silhouette with sleeves */}
              <path d="M52 16 L108 16 L146 42 L134 76 L116 68 L116 124 L44 124 L44 68 L26 76 L14 42 Z" />
            </clipPath>
            <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={kit.primaryColor} />
              <stop offset="100%" stopColor={kit.secondaryColor} />
            </linearGradient>
            <linearGradient id={auroraId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={kit.primaryColor} />
              <stop offset="52%" stopColor={kit.secondaryColor} />
              <stop offset="100%" stopColor={kit.accentColor} />
            </linearGradient>
            <linearGradient id={sheenId} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.34" />
              <stop offset="32%" stopColor="#FFFFFF" stopOpacity="0.06" />
              <stop offset="56%" stopColor="#FFFFFF" stopOpacity="0.22" />
              <stop offset="100%" stopColor="#000000" stopOpacity="0.16" />
            </linearGradient>
            <pattern
              id={hexPatId}
              width="14"
              height="16"
              patternUnits="userSpaceOnUse"
            >
              <polygon
                points="7,1 13,4.5 13,11.5 7,15 1,11.5 1,4.5"
                fill="none"
                stroke={kit.secondaryColor}
                strokeWidth="1.2"
                opacity="0.55"
              />
            </pattern>
          </defs>

          {/* Jersey Base + Pattern */}
          <g clipPath={`url(#${clipId})`}>
            <rect
              x="0"
              y="0"
              width="160"
              height="140"
              fill={
                kit.pattern === 'gradient_fade'
                  ? `url(#${gradId})`
                  : kit.pattern === 'aurora_wave'
                  ? `url(#${auroraId})`
                  : kit.primaryColor
              }
            />

            {kit.pattern === 'stripes' && (
              <>
                <rect x="48" y="10" width="12" height="120" fill={kit.secondaryColor} />
                <rect x="74" y="10" width="12" height="120" fill={kit.secondaryColor} />
                <rect x="100" y="10" width="12" height="120" fill={kit.secondaryColor} />
              </>
            )}

            {kit.pattern === 'pin_stripes' && (
              <>
                {[48, 58, 68, 78, 88, 98, 108].map((x) => (
                  <rect
                    key={x}
                    x={x}
                    y="12"
                    width="2.4"
                    height="118"
                    fill={kit.secondaryColor}
                    opacity="0.85"
                  />
                ))}
              </>
            )}

            {kit.pattern === 'hoops' && (
              <>
                <rect x="10" y="34" width="140" height="15" fill={kit.secondaryColor} />
                <rect x="10" y="64" width="140" height="15" fill={kit.secondaryColor} />
                <rect x="10" y="94" width="140" height="15" fill={kit.secondaryColor} />
              </>
            )}

            {kit.pattern === 'sash' && (
              <polygon
                points="28,12 58,12 134,128 104,128"
                fill={kit.secondaryColor}
                opacity="0.95"
              />
            )}

            {kit.pattern === 'halves' && (
              <rect x="80" y="10" width="80" height="120" fill={kit.secondaryColor} />
            )}

            {kit.pattern === 'chevron' && (
              <>
                <polygon
                  points="32,36 80,68 128,36 128,54 80,86 32,54"
                  fill={kit.secondaryColor}
                />
                <polygon
                  points="38,58 80,86 122,58 122,66 80,94 38,66"
                  fill={kit.accentColor}
                  opacity="0.85"
                />
              </>
            )}

            {kit.pattern === 'sleeves_contrast' && (
              <>
                <polygon points="10,28 54,14 48,80 12,80" fill={kit.secondaryColor} />
                <polygon points="150,28 106,14 112,80 148,80" fill={kit.secondaryColor} />
              </>
            )}

            {kit.pattern === 'diamond_mesh' && (
              <g opacity="0.45" fill={kit.secondaryColor}>
                {[24, 48, 72, 96, 120].map((y) =>
                  [34, 58, 82, 106, 130].map((x) => (
                    <polygon
                      key={`${x}-${y}`}
                      points={`${x},${y - 9} ${x + 9},${y} ${x},${y + 9} ${x - 9},${y}`}
                    />
                  ))
                )}
              </g>
            )}

            {/* PRO PATTERN 1: Electric Volt Lightning */}
            {kit.pattern === 'lightning' && (
              <g>
                <polygon
                  points="92,14 60,64 78,64 56,126 106,68 86,68"
                  fill={kit.secondaryColor}
                  opacity="0.92"
                />
                <polygon
                  points="100,18 74,58 86,58 70,118 112,68 96,68"
                  fill={kit.accentColor}
                  opacity="0.65"
                />
              </g>
            )}

            {/* PRO PATTERN 2: Aurora Wave */}
            {kit.pattern === 'aurora_wave' && (
              <g opacity="0.5">
                <path
                  d="M10 46 Q55 24 85 52 T154 44 L154 66 Q110 82 78 58 T10 70 Z"
                  fill={kit.accentColor}
                />
                <path
                  d="M10 84 Q58 64 90 92 T154 84 L154 104 Q112 118 80 96 T10 106 Z"
                  fill="#FFFFFF"
                  opacity="0.35"
                />
              </g>
            )}

            {/* PRO PATTERN 3: Carbon Hex */}
            {kit.pattern === 'carbon_hex' && (
              <>
                <rect x="10" y="10" width="140" height="120" fill={`url(#${hexPatId})`} />
                <polygon
                  points="44,124 80,92 116,124"
                  fill={kit.accentColor}
                  opacity="0.28"
                />
              </>
            )}

            {/* PRO PATTERN 4: Royal Crest Weave */}
            {kit.pattern === 'royal_crest_weave' && (
              <g>
                <rect x="74" y="12" width="12" height="118" fill={kit.secondaryColor} opacity="0.9" />
                <rect x="70" y="12" width="2.5" height="118" fill={kit.accentColor} />
                <rect x="87.5" y="12" width="2.5" height="118" fill={kit.accentColor} />
                <path
                  d="M44 40 L116 40 M44 96 L116 96"
                  stroke={kit.accentColor}
                  strokeWidth="1.5"
                  opacity="0.45"
                />
              </g>
            )}

            {/* Sleeve Trim Options */}
            {kit.sleeveTrim === 'classic' && (
              <>
                <path
                  d="M15 43 L28 76"
                  stroke={trimColor}
                  strokeWidth="6.5"
                  strokeLinecap="square"
                />
                <path
                  d="M145 43 L132 76"
                  stroke={trimColor}
                  strokeWidth="6.5"
                  strokeLinecap="square"
                />
              </>
            )}
            {kit.sleeveTrim === 'double_stripe' && (
              <>
                <path d="M16 43 L28 75" stroke={trimColor} strokeWidth="3.2" />
                <path d="M22 41 L34 73" stroke={kit.secondaryColor} strokeWidth="2.6" />
                <path d="M144 43 L132 75" stroke={trimColor} strokeWidth="3.2" />
                <path d="M138 41 L126 73" stroke={kit.secondaryColor} strokeWidth="2.6" />
              </>
            )}
            {kit.sleeveTrim === 'pro_cuff' && (
              <>
                <polygon points="12,42 26,38 37,72 24,78" fill={trimColor} opacity="0.95" />
                <polygon points="148,42 134,38 123,72 136,78" fill={trimColor} opacity="0.95" />
              </>
            )}

            {/* Subtle jersey contour shading */}
            <rect x="42" y="16" width="8" height="108" fill="#000000" opacity="0.12" />
            <rect x="110" y="16" width="8" height="108" fill="#000000" opacity="0.12" />

            {/* Optional Pro Metallic Fabric Gloss Sheen */}
            {kit.fabricSheen && (
              <rect x="10" y="12" width="140" height="118" fill={`url(#${sheenId})`} />
            )}
          </g>

          {/* Jersey Outline */}
          <path
            d="M52 16 L108 16 L146 42 L134 76 L116 68 L116 124 L44 124 L44 68 L26 76 L14 42 Z"
            fill="none"
            stroke="rgba(255,255,255,0.3)"
            strokeWidth="2"
            strokeLinejoin="round"
          />

          {/* Collar Styles */}
          {kit.collar === 'crew' && (
            <path
              d="M62 16 Q80 30 98 16"
              fill="#070E1C"
              stroke={kit.accentColor}
              strokeWidth="4"
            />
          )}
          {kit.collar === 'v_neck' && (
            <path
              d="M60 16 L80 34 L100 16"
              fill="#070E1C"
              stroke={kit.accentColor}
              strokeWidth="4"
              strokeLinejoin="round"
            />
          )}
          {kit.collar === 'polo' && (
            <>
              <path
                d="M60 16 L80 32 L100 16"
                fill="#070E1C"
                stroke={kit.accentColor}
                strokeWidth="3"
              />
              <polygon points="56,16 74,16 68,28 52,22" fill={kit.accentColor} />
              <polygon points="104,16 86,16 92,28 108,22" fill={kit.accentColor} />
            </>
          )}
          {kit.collar === 'zip_pro' && (
            <>
              <path
                d="M60 14 Q80 26 100 14 L100 22 Q80 32 60 22 Z"
                fill={kit.accentColor}
                stroke="#070E1C"
                strokeWidth="1.5"
              />
              <line
                x1="80"
                y1="24"
                x2="80"
                y2="42"
                stroke={kit.accentColor}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <circle cx="80" cy="42" r="2.2" fill="#FFFFFF" />
            </>
          )}
          {kit.collar === 'gold_trim_v' && (
            <>
              <path
                d="M58 16 L80 36 L102 16"
                fill="#070E1C"
                stroke="#FACC15"
                strokeWidth="5"
                strokeLinejoin="round"
              />
              <path
                d="M63 16 L80 31 L97 16"
                fill="none"
                stroke={kit.accentColor}
                strokeWidth="2"
                strokeLinejoin="round"
              />
            </>
          )}

          {/* Active Club Sponsor Vector Logo on Left Kit Sleeve */}
          {activeSponsor && (
            <g transform="translate(21, 44) rotate(-14 9 9)">
              <rect
                x="-1"
                y="-1"
                width="19"
                height="19"
                rx="4.5"
                fill="#060B16"
                fillOpacity="0.88"
                stroke={activeSponsor.accentColor || '#0088FF'}
                strokeWidth="1.2"
              />
              <g transform="translate(0.5, 0.5) scale(0.25)">
                <SponsorLogoArtwork
                  sponsorId={activeSponsor.sponsorId}
                  accentColor={activeSponsor.accentColor}
                />
              </g>
            </g>
          )}

          {/* Optional Sleeve Competition Badge (Right Sleeve) */}
          {kit.sleeveBadge && kit.sleeveBadge !== 'none' && !isCompact && (
            <g transform="translate(128, 53)">
              {kit.sleeveBadge === 'gold_star' && (
                <polygon
                  points="0,-6 1.8,-2 6,-2 2.6,0.8 4,5 0,2.6 -4,5 -2.6,0.8 -6,-2 -1.8,-2"
                  fill="#FACC15"
                  stroke="#070E1C"
                  strokeWidth="0.9"
                />
              )}
              {kit.sleeveBadge === 'champion_shield' && (
                <path
                  d="M-5,-5 L5,-5 L5,1 Q0,6 -5,1 Z"
                  fill="#FACC15"
                  stroke="#070E1C"
                  strokeWidth="1"
                />
              )}
              {kit.sleeveBadge === 'pro_bolt' && (
                <polygon
                  points="1,-6 -4,1 0,1 -1,6 4,-1 0,-1"
                  fill="#00E5FF"
                  stroke="#070E1C"
                  strokeWidth="0.8"
                />
              )}
            </g>
          )}

          {/* Optional Custom Chest Sponsor Text */}
          {sponsorClean && !isCompact && (
            <text
              x="80"
              y="72"
              textAnchor="middle"
              fill={kit.numberColor}
              fontSize={sponsorClean.length > 10 ? '8.5' : '10'}
              fontWeight="800"
              letterSpacing="0.8"
              fontFamily="'Outfit', system-ui, sans-serif"
              stroke="rgba(0,0,0,0.4)"
              strokeWidth="0.6"
            >
              {sponsorClean.toUpperCase()}
            </text>
          )}

          {/* Center Shirt Number */}
          <text
            x="80"
            y={sponsorClean && !isCompact ? '106' : '96'}
            textAnchor="middle"
            fill={kit.numberColor}
            fontSize={sponsorClean && !isCompact ? '26' : '30'}
            fontWeight="900"
            fontStyle={fontMeta.italic ? 'italic' : 'normal'}
            fontFamily={fontMeta.fontFamily}
            stroke="rgba(0,0,0,0.42)"
            strokeWidth="1.2"
          >
            {displayNumber}
          </text>

          {/* Shorts & Socks */}
          {showShorts && (
            <>
              <path
                d="M46 130 L114 130 L120 168 L86 168 L80 150 L74 168 L40 168 Z"
                fill={kit.shortsColor}
                stroke="rgba(255,255,255,0.28)"
                strokeWidth="1.8"
                strokeLinejoin="round"
              />
              <line
                x1="48"
                y1="134"
                x2="112"
                y2="134"
                stroke={kit.accentColor}
                strokeWidth="2.5"
                opacity="0.85"
              />

              {/* Socks */}
              <rect
                x="52"
                y="174"
                width="16"
                height="22"
                rx="4"
                fill={kit.socksColor}
                stroke="rgba(255,255,255,0.25)"
                strokeWidth="1.4"
              />
              <rect x="52" y="178" width="16" height="3.5" fill={kit.accentColor} />
              <rect
                x="92"
                y="174"
                width="16"
                height="22"
                rx="4"
                fill={kit.socksColor}
                stroke="rgba(255,255,255,0.25)"
                strokeWidth="1.4"
              />
              <rect x="92" y="178" width="16" height="3.5" fill={kit.accentColor} />
            </>
          )}
        </svg>

        {/* Club Crest on left chest */}
        {crest && (
          <div
            className="pointer-events-none absolute"
            style={{
              top: showShorts ? Math.round(dims.h * 0.22) : Math.round(dims.h * 0.31),
              right: Math.round(dims.w * 0.29),
            }}
          >
            <ClubCrest crest={crest} size={dims.crestSize} />
          </div>
        )}
      </div>

      {label && (
        <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-slate-300">
          {label}
        </span>
      )}
    </div>
  );
};
