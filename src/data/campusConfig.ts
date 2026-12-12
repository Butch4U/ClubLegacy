import { Club, FacilityKey } from '../types/game';

export const RETIRE_AGE = 32;
export const TRANSFER_SELLER_SHARE = 1.0; // Seller receives 100% of the transfer auction sale
export const AUCTION_CYCLE_SECONDS = 240; // Transfer auction resets every 4 minutes with fresh players
export const AUCTION_CYCLE_MS = AUCTION_CYCLE_SECONDS * 1000;
export const AUCTION_EXTENSION_WINDOW_SECONDS = 10; // Anti-sniping soft-close window (last 10 seconds)
export const AUCTION_EXTENSION_WINDOW_MS = AUCTION_EXTENSION_WINDOW_SECONDS * 1000;
export const AUCTION_EXTENSION_RESET_SECONDS = 10; // New bid in last 10s resets countdown to 00:10
export const AUCTION_EXTENSION_RESET_MS = AUCTION_EXTENSION_RESET_SECONDS * 1000;
export const AUCTION_MAX_EXTENSIONS = 30; // Safety cap on consecutive soft-close extensions
export const MAX_FACILITY_LEVEL = 10;

export interface FacilityBlueprint {
  key: FacilityKey;
  title: string;
  mapLabel: string;
  description: string;
  baseUpgradeCost: number;
  maintenanceCostBase: number; // cost to repair from 0% -> 100% at Lv.1
  mapX: number;
  mapY: number;
  financialValueAtLevel: (level: number) => string;
  perkAtLevel: (level: number) => string;
}

export const FACILITY_KEYS: FacilityKey[] = [
  'stadiumLevel',
  'trainingLevel',
  'academyLevel',
  'medicalLevel',
  'parkingLevel',
  'foodCourtLevel',
  'merchStoreLevel',
  'museumLevel',
];

export const FACILITY_BLUEPRINTS: FacilityBlueprint[] = [
  {
    key: 'stadiumLevel',
    title: 'Main Stadium',
    mapLabel: 'STADIUM',
    description:
      'Expands matchday seating, executive boxes, and home crowd win-chance advantage.',
    baseUpgradeCost: 2_600_000,
    maintenanceCostBase: 420_000,
    mapX: 46,
    mapY: 57,
    financialValueAtLevel: (lvl) =>
      `${(10_000 + lvl * 6_500).toLocaleString()} seats · ~€${(((10_000 + lvl * 6_500) * 32) / 1_000_000).toFixed(2)}M gate/match`,
    perkAtLevel: (lvl) =>
      `+${(lvl * 0.35 + 3.5).toFixed(1)}% max home crowd boost & higher fair ticket ceiling`,
  },
  {
    key: 'trainingLevel',
    title: 'Training Center',
    mapLabel: 'TRAINING CENTER',
    description:
      'Boosts daily squad XP gain, match sharpness, and player market valuation.',
    baseUpgradeCost: 2_100_000,
    maintenanceCostBase: 310_000,
    mapX: 64,
    mapY: 46,
    financialValueAtLevel: (lvl) =>
      `+${lvl * 15}% XP · +€${(lvl * 0.45).toFixed(1)}M squad value growth/mo`,
    perkAtLevel: (lvl) => `Accelerates player OVR level-ups by +${lvl * 15}% every session`,
  },
  {
    key: 'academyLevel',
    title: 'Youth Facility',
    mapLabel: 'YOUTH FACILITY',
    description:
      'Develops high-potential homegrown prodigies for your first team or live auction profits.',
    baseUpgradeCost: 1_900_000,
    maintenanceCostBase: 270_000,
    mapX: 46,
    mapY: 22,
    financialValueAtLevel: (lvl) =>
      `Base POT ${74 + lvl * 2}+ · ~€${(1.5 + lvl * 1.15).toFixed(1)}M prodigy valuation`,
    perkAtLevel: (lvl) => `+${lvl * 2} base Academy rating & faster youth graduation`,
  },
  {
    key: 'medicalLevel',
    title: 'Treatment Wing',
    mapLabel: 'TREATMENT WING',
    description:
      'Cuts injury layoffs and accelerates between-match stamina recovery across your squad.',
    baseUpgradeCost: 1_650_000,
    maintenanceCostBase: 240_000,
    mapX: 74,
    mapY: 32,
    financialValueAtLevel: (lvl) =>
      `+${lvl * 4}% stamina recovery · saves ~€${lvl * 180}K/mo in rotation`,
    perkAtLevel: (lvl) => `Reduces matchday injury duration & fatigue drain (Tier ${lvl})`,
  },
  {
    key: 'parkingLevel',
    title: 'Parking Complex',
    mapLabel: 'PARKING',
    description:
      'Expands stadium access lanes, lifting matchday crowd attendance and parking revenue.',
    baseUpgradeCost: 1_150_000,
    maintenanceCostBase: 190_000,
    mapX: 16,
    mapY: 64,
    financialValueAtLevel: (lvl) =>
      `€${(1.8 + lvl * 1.4).toFixed(2)}/fan · +${(lvl - 1) * 4}% stadium fill demand`,
    perkAtLevel: (lvl) => `Higher attendance even at premium ticket prices (+${(lvl - 1) * 4}%)`,
  },
  {
    key: 'foodCourtLevel',
    title: 'Food Zone',
    mapLabel: 'FOOD ZONE',
    description:
      'Concourse hospitality plazas and dining stalls generating reliable home matchday cash.',
    baseUpgradeCost: 1_350_000,
    maintenanceCostBase: 220_000,
    mapX: 25,
    mapY: 81,
    financialValueAtLevel: (lvl) =>
      `€${(4 + lvl * 3.4).toFixed(2)}/fan · ~€${Math.round(lvl * 95)}K extra/home match`,
    perkAtLevel: (lvl) => `Concourse dining & VIP lounges active (Tier ${lvl})`,
  },
  {
    key: 'merchStoreLevel',
    title: 'Fan Club & Merch Store',
    mapLabel: 'FAN CLUB',
    description:
      'Flagship jersey & scarf megastore — top commercial earner and fanbase expansion engine.',
    baseUpgradeCost: 1_550_000,
    maintenanceCostBase: 250_000,
    mapX: 69,
    mapY: 75,
    financialValueAtLevel: (lvl) =>
      `€${(3.8 + lvl * 4.6).toFixed(2)}/fan merch · +${lvl * 95} new fans per win`,
    perkAtLevel: (lvl) => `Boosts kit sales, club loyalty, and supporter growth (Tier ${lvl})`,
  },
  {
    key: 'museumLevel',
    title: 'Club Museum',
    mapLabel: 'MUSEUM',
    description:
      'Heritage trophy hall, interactive legends gallery, and stadium tours generating guaranteed income every home match.',
    baseUpgradeCost: 1_450_000,
    maintenanceCostBase: 215_000,
    mapX: 22,
    mapY: 36,
    financialValueAtLevel: (lvl) =>
      `€${Math.round(85 + lvl * 95)}K base + €45K/trophy · +${lvl * 65} fans/win`,
    perkAtLevel: (lvl) =>
      `Year-round stadium tour & trophy exhibit tourism income (Tier ${lvl})`,
  },
];

export function getFacilityBlueprint(key: FacilityKey): FacilityBlueprint {
  return FACILITY_BLUEPRINTS.find((b) => b.key === key) ?? FACILITY_BLUEPRINTS[0];
}

export function getFacilityLevel(club: Club, key: FacilityKey): number {
  const raw = club.facilities[key];
  return typeof raw === 'number' && raw >= 1 ? raw : 1;
}

export function getFacilityCondition(club: Club, key: FacilityKey): number {
  const raw = club.facilityCondition?.[key];
  if (typeof raw !== 'number') return 92;
  return Math.max(0, Math.min(100, Math.round(raw)));
}

export function getAverageCampusCondition(club: Club): number {
  const total = FACILITY_KEYS.reduce((sum, key) => sum + getFacilityCondition(club, key), 0);
  return Math.round(total / FACILITY_KEYS.length);
}

export function getOverallCampusRating(club: Club): number {
  const total = FACILITY_KEYS.reduce((sum, key) => sum + getFacilityLevel(club, key), 0);
  return Math.max(1, Math.min(MAX_FACILITY_LEVEL, Math.round(total / FACILITY_KEYS.length)));
}

/**
 * Upgrade duration in hours when upgrading FROM `currentLevel` TO `currentLevel + 1`:
 * - Lv1 -> Lv2: 2h
 * - Lv2 -> Lv3: 6h
 * - Lv3 -> Lv4: 12h
 * - Lv4 -> Lv5: 24h (from Level 5 onward starts at 24 hours!)
 * - Lv5 -> Lv6: 36h (1.5 days)
 * - Lv6 -> Lv7: 48h (2 days)
 * - Lv7 -> Lv8: 60h (2.5 days)
 * - Lv8 -> Lv9: 72h (3 days)
 * - Lv9 -> Lv10: 96h (4 days)
 */
export function getUpgradeDurationHours(currentLevel: number): number {
  const targetLevel = currentLevel + 1;
  switch (targetLevel) {
    case 2:
      return 2;
    case 3:
      return 6;
    case 4:
      return 12;
    case 5:
      return 24;
    case 6:
      return 36;
    case 7:
      return 48;
    case 8:
      return 60;
    case 9:
      return 72;
    default:
      return 96;
  }
}

export function formatDurationHours(hours: number): string {
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  const remH = hours % 24;
  return remH > 0 ? `${days}d ${remH}h` : `${days} day${days > 1 ? 's' : ''}`;
}

export function getFacilityUpgradeCost(key: FacilityKey, currentLevel: number): number {
  const bp = getFacilityBlueprint(key);
  return Math.round((bp.baseUpgradeCost * Math.pow(1.42, currentLevel - 1)) / 50_000) * 50_000;
}

/** Number of sponsor videos needed to start an upgrade for free instead of cash */
export function getVideosNeededForUpgrade(currentLevel: number): number {
  const targetLevel = currentLevel + 1;
  if (targetLevel <= 3) return 1;
  if (targetLevel <= 5) return 2;
  if (targetLevel <= 7) return 3;
  return 4;
}

/** Cash cost to restore an individual building back to 100% condition */
export function getFacilityMaintenanceCost(
  key: FacilityKey,
  currentLevel: number,
  currentCondition: number
): number {
  if (currentCondition >= 100) return 0;
  const bp = getFacilityBlueprint(key);
  const missingFraction = (100 - currentCondition) / 100;
  const levelMultiplier = 1 + (currentLevel - 1) * 0.25;
  return Math.max(
    15_000,
    Math.round((bp.maintenanceCostBase * levelMultiplier * missingFraction) / 5_000) * 5_000
  );
}

/** Format remaining milliseconds into clean sports countdown like "1d 11h 42m" or "01h 59m 12s" */
export function formatRemainingCountdown(msRemaining: number): string {
  if (msRemaining <= 0) return 'Complete!';
  const totalSec = Math.ceil(msRemaining / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;

  if (days > 0) return `${days}d ${hours}h ${String(mins).padStart(2, '0')}m`;
  if (hours > 0) return `${hours}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
  return `${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

export function createInitialFacilityCondition(startPct = 92): Record<FacilityKey, number> {
  return {
    stadiumLevel: startPct,
    trainingLevel: startPct,
    academyLevel: startPct,
    medicalLevel: startPct,
    parkingLevel: startPct,
    foodCourtLevel: startPct,
    merchStoreLevel: startPct,
    museumLevel: startPct,
  };
}
