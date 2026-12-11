import React from 'react';

interface SponsorLogoProps {
  sponsorId: string;
  accentColor?: string;
  size?: number;
  className?: string;
}

/**
 * Renders crisp, bespoke vector SVG sponsor emblems (no plain 2-letter text boxes).
 * Used on Campus & Finance sponsor cards, matchday overlays, and directly on kit sleeves.
 */
export const SponsorLogoArtwork: React.FC<{
  sponsorId: string;
  accentColor?: string;
}> = ({ sponsorId, accentColor = '#0088FF' }) => {
  switch (sponsorId) {
    // Tier 1: Regional / Starter Sponsors
    case 'nordic_volt':
      return (
        <g>
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#071529" stroke="#38BDF8" strokeWidth="2.5" />
          <polygon points="36,10 17,34 30,34 26,54 47,28 34,28" fill="#38BDF8" />
          <polygon points="36,10 28,28 36,28 29,48 44,29 34,29" fill="#FFFFFF" opacity="0.65" />
          <circle cx="48" cy="16" r="3" fill="#00E5FF" />
        </g>
      );

    case 'solstice_pay':
      return (
        <g>
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#1C1206" stroke="#F59E0B" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="14" fill="none" stroke="#F59E0B" strokeWidth="3.5" />
          <path d="M16 32 H48 M32 14 V50" stroke="#FBBF24" strokeWidth="2" opacity="0.45" />
          <polygon points="32,19 41,32 32,45 23,32" fill="#F59E0B" />
          <circle cx="32" cy="32" r="4.5" fill="#FFFBEB" />
        </g>
      );

    // Tier 2: National Challengers
    case 'vanguard_media':
      return (
        <g>
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#061D17" stroke="#10B981" strokeWidth="2.5" />
          <path d="M16 18 L32 48 L48 18" fill="none" stroke="#10B981" strokeWidth="5.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M24 18 L32 34 L40 18" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="32" cy="14" r="3" fill="#34D399" />
        </g>
      );

    case 'apex_aero':
      return (
        <g>
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#1B0A18" stroke="#FF2800" strokeWidth="2.5" />
          <path d="M12 44 L34 14 L52 44 L41 44 L34 30 L27 44 Z" fill="#FF2800" />
          <path d="M15 39 Q33 27 51 35" fill="none" stroke="#FFFFFF" strokeWidth="3" strokeLinecap="round" />
          <polygon points="48,20 54,18 51,24" fill="#FACC15" />
        </g>
      );

    // Tier 3: Continental Powerhouses
    case 'titan_quantum':
      return (
        <g>
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#0A1026" stroke="#818CF8" strokeWidth="2.5" />
          <polygon points="32,10 51,21 51,43 32,54 13,43 13,21" fill="none" stroke="#818CF8" strokeWidth="3" />
          <polygon points="32,18 44,25 44,39 32,46 20,39 20,25" fill="#4F46E5" opacity="0.8" />
          <circle cx="32" cy="32" r="5" fill="#E0E7FF" />
          <line x1="32" y1="10" x2="32" y2="27" stroke="#C7D2FE" strokeWidth="2" />
          <line x1="32" y1="37" x2="32" y2="54" stroke="#C7D2FE" strokeWidth="2" />
        </g>
      );

    case 'helios_hypercar':
      return (
        <g>
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#210906" stroke="#FF2800" strokeWidth="2.5" />
          <path d="M11 38 L22 22 H44 L53 38 Z" fill="#FF2800" />
          <path d="M18 35 L25 25 H40 L46 35 Z" fill="#0B1120" />
          <path d="M14 44 H50" stroke="#FACC15" strokeWidth="3" strokeLinecap="round" />
          <circle cx="22" cy="38" r="4" fill="#FACC15" />
          <circle cx="42" cy="38" r="4" fill="#FACC15" />
        </g>
      );

    // Tier 4: Global Mega-Sponsors (Unlocked by Elite Teams)
    case 'meridian_sovereign':
      return (
        <g>
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#051326" stroke="#0088FF" strokeWidth="2.5" />
          <circle cx="32" cy="32" r="18" fill="none" stroke="#0088FF" strokeWidth="3" />
          <ellipse cx="32" cy="32" rx="9" ry="18" fill="none" stroke="#38BDF8" strokeWidth="2" />
          <line x1="14" y1="32" x2="50" y2="32" stroke="#38BDF8" strokeWidth="2" />
          <polygon points="32,17 36,27 46,27 38,33 41,43 32,37 23,43 26,33 18,27 28,27" fill="#FACC15" />
        </g>
      );

    case 'veloce_motorsport':
      return (
        <g>
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#180507" stroke="#FF2800" strokeWidth="2.5" />
          <path d="M14 18 H50 L44 31 H20 Z" fill="#FF2800" />
          <path d="M18 36 H46 L40 48 H24 Z" fill="#FFFFFF" />
          <polygon points="32,12 37,24 27,24" fill="#FACC15" />
        </g>
      );

    // Exclusive TOP 10 GOAT STADIUM SPONSORS
    case 'goat_aetherium_arena':
      return (
        <g>
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#1A1204" stroke="#FACC15" strokeWidth="2.8" />
          <path d="M14 42 L19 20 L28 30 L32 14 L36 30 L45 20 L50 42 Z" fill="#FACC15" />
          <rect x="14" y="44" width="36" height="6" rx="2" fill="#0088FF" />
          <circle cx="32" cy="33" r="3.5" fill="#FF2800" />
        </g>
      );

    case 'goat_hyperion_dome':
      return (
        <g>
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#09152B" stroke="#FACC15" strokeWidth="2.8" />
          <path d="M12 40 C16 20 48 20 52 40 Z" fill="#0088FF" stroke="#FACC15" strokeWidth="2" />
          <polygon points="32,11 35,19 43,19 37,24 39,32 32,27 25,32 27,24 21,19 29,19" fill="#FACC15" />
          <rect x="12" y="42" width="40" height="5" rx="2" fill="#FF2800" />
        </g>
      );

    default:
      return (
        <g>
          <rect x="4" y="4" width="56" height="56" rx="14" fill="#0B1325" stroke={accentColor} strokeWidth="2.5" />
          <polygon points="32,12 49,32 32,52 15,32" fill={accentColor} />
          <circle cx="32" cy="32" r="6" fill="#FFFFFF" />
        </g>
      );
  }
};

export const SponsorLogo: React.FC<SponsorLogoProps> = ({
  sponsorId,
  accentColor = '#0088FF',
  size = 42,
  className = '',
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <SponsorLogoArtwork sponsorId={sponsorId} accentColor={accentColor} />
    </svg>
  );
};
