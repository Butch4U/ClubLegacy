import {
  Club,
  ClubKits,
  CrestConfig,
  KitAddonId,
  KitCollar,
  KitConfig,
  KitNumberFont,
  KitPattern,
  KitSleeveBadge,
  KitSleeveTrim,
  KitSlot,
} from '../types/game';

export interface KitAddonDefinition {
  id: KitAddonId;
  title: string;
  shortLabel: string;
  priceEur: string;
  summary: string;
}

export const KIT_ADDON_DEFINITIONS: KitAddonDefinition[] = [
  {
    id: 'kit_addon_patterns',
    title: 'Pro Patterns Pack',
    shortLabel: 'Pro Patterns',
    priceEur: '€2.00',
    summary: 'Electric Volt, Aurora Wave, Carbon Hex & Royal Weave jersey designs.',
  },
  {
    id: 'kit_addon_metallics',
    title: 'Metallic & Neon Pro Palette',
    shortLabel: 'Metallics + Picker',
    priceEur: '€2.00',
    summary: '8 metallic/neon colors, full custom hex color picker & fabric gloss sheen.',
  },
  {
    id: 'kit_addon_finishes',
    title: 'Elite Collars & Sleeve Badges',
    shortLabel: 'Collars & Badges',
    priceEur: '€2.00',
    summary: 'Pro Zip & Gold Trim collars, sleeve trims & championship sleeve badges.',
  },
  {
    id: 'kit_addon_print',
    title: 'Sponsor Text & Number Fonts',
    shortLabel: 'Sponsor & Fonts',
    priceEur: '€2.00',
    summary: 'Custom chest sponsor text, custom shirt number (1–99) & 3 pro number fonts.',
  },
];

export function isKitAddonUnlocked(
  unlockedAddons: KitAddonId[] | undefined,
  addonId?: KitAddonId
): boolean {
  if (!addonId) return true;
  return Boolean(unlockedAddons?.includes(addonId));
}

export const KIT_PATTERNS: {
  id: KitPattern;
  label: string;
  requiredAddon?: KitAddonId;
}[] = [
  { id: 'solid', label: 'Classic Solid' },
  { id: 'stripes', label: 'Vertical Stripes' },
  { id: 'hoops', label: 'Horizontal Hoops' },
  { id: 'sash', label: 'Diagonal Sash' },
  { id: 'halves', label: 'Split Halves' },
  { id: 'chevron', label: 'V-Chevron' },
  { id: 'gradient_fade', label: 'Nitro Fade' },
  { id: 'pin_stripes', label: 'Pinstripes' },
  { id: 'sleeves_contrast', label: 'Raglan Sleeves' },
  { id: 'diamond_mesh', label: 'Diamond Geo' },
  { id: 'lightning', label: 'Electric Volt', requiredAddon: 'kit_addon_patterns' },
  { id: 'aurora_wave', label: 'Aurora Wave', requiredAddon: 'kit_addon_patterns' },
  { id: 'carbon_hex', label: 'Carbon Hex', requiredAddon: 'kit_addon_patterns' },
  { id: 'royal_crest_weave', label: 'Royal Weave', requiredAddon: 'kit_addon_patterns' },
];

export const KIT_COLLARS: {
  id: KitCollar;
  label: string;
  requiredAddon?: KitAddonId;
}[] = [
  { id: 'crew', label: 'Crew Neck' },
  { id: 'v_neck', label: 'V-Neck' },
  { id: 'polo', label: 'Classic Polo' },
  { id: 'zip_pro', label: 'Pro Zip Collar', requiredAddon: 'kit_addon_finishes' },
  { id: 'gold_trim_v', label: 'Gold Trim V', requiredAddon: 'kit_addon_finishes' },
];

export const KIT_SLEEVE_TRIMS: {
  id: KitSleeveTrim;
  label: string;
  requiredAddon?: KitAddonId;
}[] = [
  { id: 'none', label: 'Clean Hem' },
  { id: 'classic', label: 'Classic Band', requiredAddon: 'kit_addon_finishes' },
  { id: 'double_stripe', label: 'Double Racing Stripe', requiredAddon: 'kit_addon_finishes' },
  { id: 'pro_cuff', label: 'Pro Fold Cuff', requiredAddon: 'kit_addon_finishes' },
];

export const KIT_SLEEVE_BADGES: {
  id: KitSleeveBadge;
  label: string;
  requiredAddon?: KitAddonId;
}[] = [
  { id: 'none', label: 'No Badge' },
  { id: 'gold_star', label: 'Gold Star', requiredAddon: 'kit_addon_finishes' },
  { id: 'champion_shield', label: 'Champion Shield', requiredAddon: 'kit_addon_finishes' },
  { id: 'pro_bolt', label: 'Electric Bolt', requiredAddon: 'kit_addon_finishes' },
];

export const KIT_NUMBER_FONTS: {
  id: KitNumberFont;
  label: string;
  fontFamily: string;
  italic?: boolean;
  requiredAddon?: KitAddonId;
}[] = [
  {
    id: 'standard',
    label: 'Club Standard',
    fontFamily: "'Outfit', system-ui, sans-serif",
  },
  {
    id: 'condensed',
    label: 'Stadium Bold',
    fontFamily: "'Manrope', Impact, sans-serif",
    requiredAddon: 'kit_addon_print',
  },
  {
    id: 'italic_pro',
    label: 'Velocity Italic',
    fontFamily: "'Outfit', system-ui, sans-serif",
    italic: true,
    requiredAddon: 'kit_addon_print',
  },
  {
    id: 'block_retro',
    label: 'Retro Block',
    fontFamily: "'IBM Plex Mono', ui-monospace, monospace",
    requiredAddon: 'kit_addon_print',
  },
];

export const KIT_SWATCHES = [
  '#0088FF',
  '#FF2800',
  '#FFFFFF',
  '#0B1120',
  '#1D4ED8',
  '#DC2626',
  '#F59E0B',
  '#10B981',
  '#7C3AED',
  '#06B6D4',
  '#EC4899',
  '#84CC16',
  '#F97316',
  '#991B1B',
  '#1E293B',
  '#E2E8F0',
];

export const KIT_PRO_METALLIC_SWATCHES: { hex: string; label: string }[] = [
  { hex: '#FACC15', label: '24K Gold' },
  { hex: '#CBD5E1', label: 'Chrome Silver' },
  { hex: '#00E5FF', label: 'Electric Cyan' },
  { hex: '#FB7185', label: 'Rose Gold' },
  { hex: '#A3E635', label: 'Neon Volt' },
  { hex: '#A855F7', label: 'Hyper Violet' },
  { hex: '#FF1E42', label: 'Ferrari Fire' },
  { hex: '#18181B', label: 'Stealth Carbon' },
];

export interface KitPreset {
  id: string;
  name: string;
  kit: KitConfig;
}

export const KIT_PRESETS: KitPreset[] = [
  {
    id: 'electric_ferrari',
    name: 'Electric & Ferrari',
    kit: {
      pattern: 'sash',
      primaryColor: '#0088FF',
      secondaryColor: '#FF2800',
      accentColor: '#FFFFFF',
      shortsColor: '#0B1120',
      socksColor: '#0088FF',
      collar: 'v_neck',
      numberColor: '#FFFFFF',
      sleeveTrim: 'none',
      sleeveBadge: 'none',
      fabricSheen: false,
      sponsorText: '',
      numberFont: 'standard',
      previewNumber: 10,
    },
  },
  {
    id: 'royal_white_gold',
    name: 'Royal White & Gold',
    kit: {
      pattern: 'pin_stripes',
      primaryColor: '#FFFFFF',
      secondaryColor: '#F59E0B',
      accentColor: '#0B1120',
      shortsColor: '#FFFFFF',
      socksColor: '#FFFFFF',
      collar: 'polo',
      numberColor: '#0B1120',
      sleeveTrim: 'none',
      sleeveBadge: 'none',
      fabricSheen: false,
      sponsorText: '',
      numberFont: 'standard',
      previewNumber: 10,
    },
  },
  {
    id: 'rosso_stripes',
    name: 'Rosso Stripes',
    kit: {
      pattern: 'stripes',
      primaryColor: '#FF2800',
      secondaryColor: '#0B1120',
      accentColor: '#FFFFFF',
      shortsColor: '#0B1120',
      socksColor: '#FF2800',
      collar: 'crew',
      numberColor: '#FFFFFF',
      sleeveTrim: 'none',
      sleeveBadge: 'none',
      fabricSheen: false,
      sponsorText: '',
      numberFont: 'standard',
      previewNumber: 10,
    },
  },
  {
    id: 'midnight_neon',
    name: 'Midnight Volt',
    kit: {
      pattern: 'gradient_fade',
      primaryColor: '#0B1120',
      secondaryColor: '#0088FF',
      accentColor: '#84CC16',
      shortsColor: '#0B1120',
      socksColor: '#84CC16',
      collar: 'v_neck',
      numberColor: '#84CC16',
      sleeveTrim: 'none',
      sleeveBadge: 'none',
      fabricSheen: false,
      sponsorText: '',
      numberFont: 'standard',
      previewNumber: 10,
    },
  },
  {
    id: 'celtic_hoops',
    name: 'Emerald Hoops',
    kit: {
      pattern: 'hoops',
      primaryColor: '#10B981',
      secondaryColor: '#FFFFFF',
      accentColor: '#F59E0B',
      shortsColor: '#FFFFFF',
      socksColor: '#10B981',
      collar: 'polo',
      numberColor: '#0B1120',
      sleeveTrim: 'none',
      sleeveBadge: 'none',
      fabricSheen: false,
      sponsorText: '',
      numberFont: 'standard',
      previewNumber: 10,
    },
  },
  {
    id: 'obsidian_gold',
    name: 'Obsidian Crown',
    kit: {
      pattern: 'diamond_mesh',
      primaryColor: '#1E293B',
      secondaryColor: '#F59E0B',
      accentColor: '#FFFFFF',
      shortsColor: '#0B1120',
      socksColor: '#F59E0B',
      collar: 'v_neck',
      numberColor: '#F59E0B',
      sleeveTrim: 'none',
      sleeveBadge: 'none',
      fabricSheen: false,
      sponsorText: '',
      numberFont: 'standard',
      previewNumber: 10,
    },
  },
];

function hexToRgb(hex: string): { r: number; g: number; b: number } {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 0, g: 136, b: 255 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function getColorLuminance(hex: string): number {
  const { r, g, b } = hexToRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

export function getColorDistance(hexA: string, hexB: string): number {
  const a = hexToRgb(hexA);
  const b = hexToRgb(hexB);
  return Math.sqrt(
    (a.r - b.r) ** 2 + (a.g - b.g) ** 2 + (a.b - b.b) ** 2
  );
}

export function isLightColor(hex: string): boolean {
  return getColorLuminance(hex) > 0.62;
}

export function getReadableNumberColor(primaryHex: string): string {
  return isLightColor(primaryHex) ? '#0B1120' : '#FFFFFF';
}

export function normalizeKitConfig(kit: KitConfig): KitConfig {
  return {
    ...kit,
    sleeveTrim: kit.sleeveTrim ?? 'none',
    sleeveBadge: kit.sleeveBadge ?? 'none',
    fabricSheen: Boolean(kit.fabricSheen),
    sponsorText: kit.sponsorText ?? '',
    numberFont: kit.numberFont ?? 'standard',
    previewNumber:
      typeof kit.previewNumber === 'number' && kit.previewNumber >= 1 && kit.previewNumber <= 99
        ? Math.round(kit.previewNumber)
        : 10,
  };
}

/** Generate default 3 active kits (Home, Away, 3rd Kit) from either a CrestConfig or (primary, secondary, seed) */
export function createDefaultClubKits(
  crestOrPrimary: CrestConfig | string,
  secondaryOverride?: string,
  seedOrAccent?: string
): ClubKits {
  const isCrestObj = typeof crestOrPrimary === 'object' && crestOrPrimary !== null;
  const primary = (isCrestObj ? crestOrPrimary.primaryColor : crestOrPrimary) || '#0088FF';
  const secondary =
    (isCrestObj ? crestOrPrimary.secondaryColor : secondaryOverride) || '#FFFFFF';
  const accent =
    isCrestObj
      ? crestOrPrimary.accentColor || '#FF2800'
      : seedOrAccent && seedOrAccent.startsWith('#')
      ? seedOrAccent
      : '#FF2800';

  const isPrimaryLight = isLightColor(primary);
  const awayPrimary = isPrimaryLight ? '#0B1120' : '#FFFFFF';
  const awaySecondary = primary;

  // Deterministic hash offset if a string seed (like club ID) was supplied
  let seedOffset = 0;
  if (!isCrestObj && seedOrAccent && !seedOrAccent.startsWith('#')) {
    for (let i = 0; i < seedOrAccent.length; i++) {
      seedOffset = (seedOffset * 31 + seedOrAccent.charCodeAt(i)) % 97;
    }
  }

  const thirdCandidates = ['#FF2800', '#0088FF', '#F59E0B', '#10B981', '#7C3AED', '#06B6D4', '#EC4899'];
  const rotatedThird = [
    ...thirdCandidates.slice(seedOffset % thirdCandidates.length),
    ...thirdCandidates.slice(0, seedOffset % thirdCandidates.length),
  ];
  const thirdPrimary =
    rotatedThird.find(
      (c) => getColorDistance(c, primary) > 130 && getColorDistance(c, awayPrimary) > 130
    ) ?? '#7C3AED';

  const freePatterns: KitPattern[] = [
    'solid',
    'stripes',
    'hoops',
    'sash',
    'halves',
    'chevron',
    'pin_stripes',
    'sleeves_contrast',
  ];

  const homePattern: KitPattern = isCrestObj
    ? crestOrPrimary.pattern === 'stripes'
      ? 'stripes'
      : crestOrPrimary.pattern === 'hoops'
      ? 'hoops'
      : crestOrPrimary.pattern === 'sash'
      ? 'sash'
      : crestOrPrimary.pattern === 'halves'
      ? 'halves'
      : crestOrPrimary.pattern === 'chevron'
      ? 'chevron'
      : 'sleeves_contrast'
    : freePatterns[seedOffset % freePatterns.length];

  return {
    home: normalizeKitConfig({
      pattern: homePattern,
      primaryColor: primary,
      secondaryColor: secondary,
      accentColor: accent,
      shortsColor: isPrimaryLight ? '#0B1120' : secondary,
      socksColor: primary,
      collar: 'v_neck',
      numberColor: getReadableNumberColor(primary),
    }),
    away: normalizeKitConfig({
      pattern: 'pin_stripes',
      primaryColor: awayPrimary,
      secondaryColor: awaySecondary,
      accentColor: accent,
      shortsColor: awaySecondary,
      socksColor: awayPrimary,
      collar: 'crew',
      numberColor: getReadableNumberColor(awayPrimary),
    }),
    third: normalizeKitConfig({
      pattern: 'gradient_fade',
      primaryColor: thirdPrimary,
      secondaryColor: '#0B1120',
      accentColor: '#FFFFFF',
      shortsColor: '#0B1120',
      socksColor: thirdPrimary,
      collar: 'polo',
      numberColor: getReadableNumberColor(thirdPrimary),
    }),
  };
}

export function resolveClubKits(club: Pick<Club, 'crest' | 'kits'>): ClubKits {
  if (club.kits && club.kits.home && club.kits.away && club.kits.third) {
    return {
      home: normalizeKitConfig(club.kits.home),
      away: normalizeKitConfig(club.kits.away),
      third: normalizeKitConfig(club.kits.third),
    };
  }
  return createDefaultClubKits(club.crest);
}

/** Pick the best non-clashing slot from candidateKits against an opponent's active kit */
export function pickBestNonClashingKitSlot(
  candidateKits: ClubKits,
  opponentKit: KitConfig
): KitSlot {
  const awayDist = getColorDistance(opponentKit.primaryColor, candidateKits.away.primaryColor);
  if (awayDist >= 115) return 'away';

  const thirdDist = getColorDistance(opponentKit.primaryColor, candidateKits.third.primaryColor);
  const homeDist = getColorDistance(opponentKit.primaryColor, candidateKits.home.primaryColor);

  if (thirdDist >= awayDist && thirdDist >= homeDist) return 'third';
  if (homeDist > awayDist) return 'home';
  return 'away';
}

/**
 * Standard Football Kit Clash Rules:
 * - Home club always wears its Home kit.
 * - Away club tries its Away kit first; if it clashes with Home kit, switches to its 3rd kit (or Home if clearest).
 */
export function selectMatchdayKits(
  homeClub: Pick<Club, 'crest' | 'kits'>,
  awayClub: Pick<Club, 'crest' | 'kits'>
): {
  homeSlot: KitSlot;
  awaySlot: KitSlot;
  homeKit: KitConfig;
  awayKit: KitConfig;
} {
  const homeKits = resolveClubKits(homeClub);
  const awayKits = resolveClubKits(awayClub);
  const homeKit = homeKits.home;
  const awaySlot = pickBestNonClashingKitSlot(awayKits, homeKit);
  return {
    homeSlot: 'home',
    awaySlot,
    homeKit,
    awayKit: awayKits[awaySlot],
  };
}
