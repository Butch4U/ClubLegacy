import { Club, FacilityKey } from '../types/game';

export const RETIRE_AGE = 32;
export const MAX_SELLABLE_AGE = 31; // Players over 31 (age 32+) retire at season end and cannot be sold
export const TRANSFER_SELLER_SHARE = 1.0; // Seller receives 100% of the transfer auction sale
export const AUCTION_CYCLE_SECONDS = 240; // Transfer auction resets every 4 minutes with fresh players
export const AUCTION_CYCLE_MS = AUCTION_CYCLE_SECONDS * 1000;
export const AUCTION_EXTENSION_WINDOW_SECONDS = 10; // Anti-sniping soft-close window (last 10 seconds)
export const AUCTION_EXTENSION_WINDOW_MS = AUCTION_EXTENSION_WINDOW_SECONDS * 1000;
export const AUCTION_EXTENSION_RESET_SECONDS = 10; // New bid in last 10s resets countdown to 00:10
export const AUCTION_EXTENSION_RESET_MS = AUCTION_EXTENSION_RESET_SECONDS * 1000;
export const AUCTION_MAX_EXTENSIONS = 30; // Safety cap on consecutive soft-close extensions
export const MAX_FACILITY_LEVEL = 20; // Extended +10 building levels (Lv.1 -> Lv.20)
export const DAILY_INCOME_MULTIPLIER = 3.06;
export const BUILDING_LEVEL_INCOME_GROWTH = 1.2;
export const DAILY_BUILDING_MAINTENANCE_DECAY = 10;

export function getBuildingLevelIncomeMultiplier(level: number): number {
  const safeLvl = Math.max(1, Math.min(MAX_FACILITY_LEVEL, Math.round(level)));
  return Math.pow(BUILDING_LEVEL_INCOME_GROWTH, safeLvl - 1);
}

export const FACILITY_DAILY_BASE_INCOME: Record<FacilityKey, number> = {
  stadiumLevel: 80_000,
  trainingLevel: 40_000,
  academyLevel: 40_000,
  medicalLevel: 35_000,
  parkingLevel: 45_000,
  foodCourtLevel: 60_000,
  merchStoreLevel: 75_000,
  museumLevel: 65_000,
};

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
      'Expands matchday seating, executive boxes, and home crowd win-chance advantage (up to Lv.20).',
    baseUpgradeCost: 2_600_000,
    maintenanceCostBase: 420_000,
    mapX: 46,
    mapY: 54,
    financialValueAtLevel: (lvl) => {
      const seats = 10_000 + lvl * 6_500;
      const mult = getBuildingLevelIncomeMultiplier(lvl);
      const gateM = (seats * 32 * mult * DAILY_INCOME_MULTIPLIER) / 1_000_000;
      return `${seats.toLocaleString()} seats · ~€${gateM.toFixed(2)}M gate/match`;
    },
    perkAtLevel: (lvl) =>
      `+${Math.min(9.5, lvl * 0.25 + 3.5).toFixed(1)}% max home crowd boost & higher fair ticket ceiling`,
  },
  {
    key: 'trainingLevel',
    title: 'Training Center',
    mapLabel: 'TRAINING CENTER',
    description:
      'Boosts daily squad XP gain, match sharpness, and player market valuation (up to Lv.20).',
    baseUpgradeCost: 2_100_000,
    maintenanceCostBase: 310_000,
    mapX: 75,
    mapY: 48,
    financialValueAtLevel: (lvl) => {
      const mult = getBuildingLevelIncomeMultiplier(lvl);
      const dailyK = Math.round((FACILITY_DAILY_BASE_INCOME.trainingLevel * mult * DAILY_INCOME_MULTIPLIER) / 1_000);
      return `+${lvl * 15}% XP · +€${dailyK.toLocaleString()}K/day income`;
    },
    perkAtLevel: (lvl) => `Accelerates player OVR level-ups by +${lvl * 15}% every session`,
  },
  {
    key: 'academyLevel',
    title: 'Youth Facility',
    mapLabel: 'YOUTH FACILITY',
    description:
      'Develops high-potential homegrown prodigies for your first team or live auction profits (up to Lv.20).',
    baseUpgradeCost: 1_900_000,
    maintenanceCostBase: 270_000,
    mapX: 48,
    mapY: 18,
    financialValueAtLevel: (lvl) => {
      const mult = getBuildingLevelIncomeMultiplier(lvl);
      const dailyK = Math.round((FACILITY_DAILY_BASE_INCOME.academyLevel * mult * DAILY_INCOME_MULTIPLIER) / 1_000);
      return `Base POT ${Math.min(98, 74 + Math.round(lvl * 1.2))}+ · +€${dailyK.toLocaleString()}K/day income`;
    },
    perkAtLevel: (lvl) => `+${lvl * 2} base Academy rating & faster youth graduation`,
  },
  {
    key: 'medicalLevel',
    title: 'Treatment Wing',
    mapLabel: 'TREATMENT WING',
    description:
      'Cuts injury layoffs and accelerates between-match stamina recovery across your squad (up to Lv.20).',
    baseUpgradeCost: 1_650_000,
    maintenanceCostBase: 240_000,
    mapX: 81,
    mapY: 21,
    financialValueAtLevel: (lvl) => {
      const mult = getBuildingLevelIncomeMultiplier(lvl);
      const dailyK = Math.round((FACILITY_DAILY_BASE_INCOME.medicalLevel * mult * DAILY_INCOME_MULTIPLIER) / 1_000);
      return `+${Math.min(80, lvl * 4)}% stamina recovery · +€${dailyK.toLocaleString()}K/day income`;
    },
    perkAtLevel: (lvl) => `Reduces matchday injury duration & fatigue drain (Tier ${lvl})`,
  },
  {
    key: 'parkingLevel',
    title: 'Parking Complex',
    mapLabel: 'PARKING',
    description:
      'Expands stadium access lanes, lifting matchday crowd attendance and parking revenue (up to Lv.20).',
    baseUpgradeCost: 1_150_000,
    maintenanceCostBase: 190_000,
    mapX: 15,
    mapY: 60,
    financialValueAtLevel: (lvl) => {
      const mult = getBuildingLevelIncomeMultiplier(lvl);
      return `€${(3.2 * mult * DAILY_INCOME_MULTIPLIER).toFixed(2)}/fan · +${(lvl - 1) * 4}% stadium fill demand`;
    },
    perkAtLevel: (lvl) => `Higher attendance even at premium ticket prices (+${(lvl - 1) * 4}%)`,
  },
  {
    key: 'foodCourtLevel',
    title: 'Food Zone',
    mapLabel: 'FOOD ZONE',
    description:
      'Concourse hospitality plazas and dining stalls generating reliable home matchday cash (up to Lv.20).',
    baseUpgradeCost: 1_350_000,
    maintenanceCostBase: 220_000,
    mapX: 25,
    mapY: 84,
    financialValueAtLevel: (lvl) => {
      const mult = getBuildingLevelIncomeMultiplier(lvl);
      const dailyK = Math.round((FACILITY_DAILY_BASE_INCOME.foodCourtLevel * mult * DAILY_INCOME_MULTIPLIER) / 1_000);
      return `€${(7.4 * mult * DAILY_INCOME_MULTIPLIER).toFixed(2)}/fan · +€${dailyK.toLocaleString()}K/day income`;
    },
    perkAtLevel: (lvl) => `Concourse dining & VIP lounges active (Tier ${lvl})`,
  },
  {
    key: 'merchStoreLevel',
    title: 'Fan Club & Merch Store',
    mapLabel: 'FAN CLUB',
    description:
      'Flagship jersey & scarf megastore — top commercial earner and fanbase expansion engine (up to Lv.20).',
    baseUpgradeCost: 1_550_000,
    maintenanceCostBase: 250_000,
    mapX: 74,
    mapY: 80,
    financialValueAtLevel: (lvl) => {
      const mult = getBuildingLevelIncomeMultiplier(lvl);
      return `€${(8.4 * mult * DAILY_INCOME_MULTIPLIER).toFixed(2)}/fan merch · +${lvl * 95} new fans per win`;
    },
    perkAtLevel: (lvl) => `Boosts kit sales, club loyalty, and supporter growth (Tier ${lvl})`,
  },
  {
    key: 'museumLevel',
    title: 'Club Museum',
    mapLabel: 'MUSEUM',
    description:
      'Heritage trophy hall, interactive legends gallery, and stadium tours generating daily & matchday cash (up to Lv.20).',
    baseUpgradeCost: 1_450_000,
    maintenanceCostBase: 215_000,
    mapX: 17,
    mapY: 27,
    financialValueAtLevel: (lvl) => {
      const mult = getBuildingLevelIncomeMultiplier(lvl);
      return `€${Math.round(180 * mult * DAILY_INCOME_MULTIPLIER).toLocaleString()}K base + €54K/trophy · +${lvl * 65} fans/win`;
    },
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

export function applyDailyBuildingMaintenanceDecay(
  club: Club,
  daysElapsed = 1
): Partial<Record<FacilityKey, number>> {
  const safeDays = Math.max(0, Math.floor(daysElapsed));
  const nextCond: Partial<Record<FacilityKey, number>> = {
    ...(club.facilityCondition ?? {}),
  };
  if (safeDays === 0) return nextCond;
  const decay = safeDays * DAILY_BUILDING_MAINTENANCE_DECAY;
  for (const key of FACILITY_KEYS) {
    const current = getFacilityCondition(club, key);
    nextCond[key] = Math.max(0, current - decay);
  }
  return nextCond;
}

export function getOverallCampusRating(club: Club): number {
  const total = FACILITY_KEYS.reduce((sum, key) => sum + getFacilityLevel(club, key), 0);
  return Math.max(1, Math.min(MAX_FACILITY_LEVEL, Math.round(total / FACILITY_KEYS.length)));
}

/**
 * Daily income contributed by a single club building.
 * Every new level increases that building's income by +20% (1.2^(level - 1)).
 */
export function calculateBuildingDailyIncome(
  club: Club,
  key: FacilityKey,
  trophiesCount = 0
): number {
  const level = getFacilityLevel(club, key);
  const condEff = 0.5 + 0.5 * (getFacilityCondition(club, key) / 100);
  const base = FACILITY_DAILY_BASE_INCOME[key] ?? 40_000;
  const trophyBonus = key === 'museumLevel' ? trophiesCount * 22_000 : 0;
  return (base * getBuildingLevelIncomeMultiplier(level) + trophyBonus) * condEff * DAILY_INCOME_MULTIPLIER;
}

/**
 * Daily commercial & campus club income.
 * Every building level (Lv.1..20) yields +20% more income, scaled by condition, fan count, and trophies.
 */
export function calculateDailyClubIncome(club: Club, trophiesCount = 0): number {
  const avgCondEff = 0.5 + 0.5 * (getAverageCampusCondition(club) / 100);
  const buildingsDaily = FACILITY_KEYS.reduce(
    (sum, key) => sum + calculateBuildingDailyIncome(club, key, trophiesCount),
    0
  );
  const fanBonus = Math.round((club.fanCount ?? 12_500) * 6.5);
  const baseClubDaily = (120_000 + fanBonus) * avgCondEff * DAILY_INCOME_MULTIPLIER;
  const totalDaily = buildingsDaily + baseClubDaily;
  return Math.max(425_000, Math.round(totalDaily / 5_000) * 5_000);
}

/**
 * Upgrade duration in hours when upgrading FROM `currentLevel` TO `currentLevel + 1`:
 * - Lv1 -> Lv2: 2h ... Lv9 -> Lv10: 96h (4 days)
 * - Lv10 -> Lv20: smooth +12h step per tier up to 216h (9 days), speedable via -6h videos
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
    case 10:
      return 96;
    default: {
      const extraTiers = Math.max(1, targetLevel - 10);
      return Math.min(216, 96 + extraTiers * 12);
    }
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
  if (currentLevel <= 9) {
    return Math.round((bp.baseUpgradeCost * Math.pow(1.42, currentLevel - 1)) / 50_000) * 50_000;
  }
  // Smooth, balanced curve for Lv.10 -> Lv.20 so high-tier buildings remain achievable
  const lv10Base = bp.baseUpgradeCost * Math.pow(1.42, 8);
  const extraSteps = currentLevel - 9;
  return Math.round((lv10Base * Math.pow(1.18, extraSteps)) / 100_000) * 100_000;
}

/** Number of sponsor videos needed to start an upgrade for free instead of cash */
export function getVideosNeededForUpgrade(currentLevel: number): number {
  const targetLevel = currentLevel + 1;
  if (targetLevel <= 3) return 1;
  if (targetLevel <= 5) return 2;
  if (targetLevel <= 7) return 3;
  if (targetLevel <= 10) return 4;
  if (targetLevel <= 14) return 5;
  if (targetLevel <= 17) return 6;
  return 7;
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
  const levelMultiplier = 1 + (currentLevel - 1) * 0.22;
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
