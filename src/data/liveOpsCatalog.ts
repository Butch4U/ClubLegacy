import {
  CareerState,
  Club,
  KitAddonId,
  Position,
  RegionalZoneId,
  WeeklyRecommendation,
} from '../types/game';
import { RETIRE_AGE, getAverageCampusCondition } from './campusConfig';
import { generatePlayer, getClubAverageRating, uid } from './clubGenerator';

export const MAX_VIDEOS_PER_DAY = 30;

/** Local YYYY-MM-DD string so the 30-video limit resets strictly at local midnight (00:00). */
export function getLocalDateKey(nowMs = Date.now()): string {
  const d = new Date(nowMs);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function getDailyVideosUsed(career: CareerState, nowMs = Date.now()): number {
  const today = getLocalDateKey(nowMs);
  return career.dailyVideosDate === today ? career.dailyVideosWatched ?? 0 : 0;
}

export function getDailyVideosRemaining(career: CareerState, nowMs = Date.now()): number {
  return Math.max(0, MAX_VIDEOS_PER_DAY - getDailyVideosUsed(career, nowMs));
}

export function formatMidnightResetCountdown(nowMs = Date.now()): string {
  const d = new Date(nowMs);
  const midnight = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1, 0, 0, 0, 0);
  const diffSec = Math.max(0, Math.floor((midnight.getTime() - nowMs) / 1000));
  const h = Math.floor(diffSec / 3600);
  const m = Math.floor((diffSec % 3600) / 60);
  const s = diffSec % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// ============================================================
// REGIONAL MATCHMAKING ZONES (STRICT 06:00 - 23:00 LOCAL TIME)
// ============================================================
export interface RegionalZone {
  id: RegionalZoneId;
  name: string;
  utcLabel: string;
  matchSlots: [string, string, string]; // Max 3 matches/day, ~5.5h apart, strictly 06:00..23:00
  earliestAllowed: string;
  latestAllowed: string;
  serverCode: string;
}

export const REGIONAL_ZONES: RegionalZone[] = [
  {
    id: 'eu_east',
    name: 'Europe East & Baltic',
    utcLabel: 'UTC+2 / UTC+3',
    matchSlots: ['09:00', '14:30', '20:00'],
    earliestAllowed: '06:00',
    latestAllowed: '23:00',
    serverCode: 'EU-E1',
  },
  {
    id: 'eu_central',
    name: 'Europe Central',
    utcLabel: 'UTC+1 / UTC+2',
    matchSlots: ['08:30', '14:00', '19:30'],
    earliestAllowed: '06:00',
    latestAllowed: '23:00',
    serverCode: 'EU-C1',
  },
  {
    id: 'eu_west',
    name: 'UK & West Europe',
    utcLabel: 'UTC+0 / UTC+1',
    matchSlots: ['08:00', '13:30', '19:00'],
    earliestAllowed: '06:00',
    latestAllowed: '23:00',
    serverCode: 'EU-W1',
  },
  {
    id: 'us_east',
    name: 'Americas East',
    utcLabel: 'UTC-5 / UTC-4',
    matchSlots: ['08:30', '14:00', '19:30'],
    earliestAllowed: '06:00',
    latestAllowed: '23:00',
    serverCode: 'AM-E1',
  },
  {
    id: 'us_west',
    name: 'Americas West',
    utcLabel: 'UTC-8 / UTC-7',
    matchSlots: ['09:00', '14:30', '20:00'],
    earliestAllowed: '06:00',
    latestAllowed: '23:00',
    serverCode: 'AM-W1',
  },
  {
    id: 'asia_pacific',
    name: 'Asia-Pacific',
    utcLabel: 'UTC+8 / UTC+9',
    matchSlots: ['08:30', '14:00', '19:30'],
    earliestAllowed: '06:00',
    latestAllowed: '23:00',
    serverCode: 'AP-1',
  },
];

/**
 * Deterministic team-location -> regional server zone mapping.
 * Never uses device GPS/geolocation; league & region come solely from the chosen Team Location.
 */
export function getRegionForCountry(countryId?: string): RegionalZoneId {
  switch (countryId) {
    case 'england':
      return 'eu_west';
    case 'estonia':
    case 'finland':
    case 'sweden':
    case 'norway':
      return 'eu_east';
    case 'spain':
    case 'germany':
    case 'italy':
    case 'france':
      return 'eu_central';
    default:
      return 'eu_central';
  }
}

export function detectUserRegion(countryId?: string): RegionalZoneId {
  return getRegionForCountry(countryId);
}

export function getRegionalZone(id?: RegionalZoneId): RegionalZone {
  const target = id ?? 'eu_central';
  return REGIONAL_ZONES.find((r) => r.id === target) ?? REGIONAL_ZONES[0];
}

export function getFixtureRegionalSchedule(
  round: number,
  regionId?: RegionalZoneId
): { dayIndex: number; kickoffLocal: string; region: RegionalZone } {
  const region = getRegionalZone(regionId);
  const slotIdx = (Math.max(1, round) - 1) % 3;
  const dayIndex = Math.floor((Math.max(1, round) - 1) / 3) + 1;
  return {
    dayIndex,
    kickoffLocal: region.matchSlots[slotIdx],
    region,
  };
}

// ============================================================
// BI-WEEKLY EXCITING EVENTS (ROTATES EVERY 14 DAYS)
// ============================================================
export interface EventMilestone {
  id: string;
  label: string;
  target: number;
  rewardCash: number;
  rewardBoosts: number;
  rewardLabel: string;
}

export interface BiWeeklyEventDef {
  id: string;
  title: string;
  subtitle: string;
  badge: string;
  accentHex: string;
  description: string;
  metricLabel: string;
  getProgress: (career: CareerState, club: Club) => number;
  milestones: EventMilestone[];
}

const BIWEEKLY_EVENT_ROTATION: BiWeeklyEventDef[] = [
  {
    id: 'blitz_derby_cup',
    title: 'Blitz Derby Festival',
    subtitle: '14-Day Attacking Frenzy',
    badge: 'GOALS EVENT',
    accentHex: '#FF2800',
    description:
      'Score goals across league matches and friendlies during this 2-week attacking blitz to unlock cash jackpots and Boost Shot crates.',
    metricLabel: 'Season Goals Scored',
    getProgress: (_career, club) => club.goalsFor,
    milestones: [
      { id: 'm1', label: 'Score 5 Goals', target: 5, rewardCash: 800_000, rewardBoosts: 2, rewardLabel: '+€800K · +2 Boosts' },
      { id: 'm2', label: 'Score 12 Goals', target: 12, rewardCash: 1_600_000, rewardBoosts: 3, rewardLabel: '+€1.6M · +3 Boosts' },
      { id: 'm3', label: 'Score 22 Goals', target: 22, rewardCash: 2_800_000, rewardBoosts: 5, rewardLabel: '+€2.8M · +5 Boosts' },
      { id: 'm4', label: 'Score 35 Goals', target: 35, rewardCash: 5_000_000, rewardBoosts: 8, rewardLabel: '+€5.0M · +8 Boosts' },
    ],
  },
  {
    id: 'iron_fortress_challenge',
    title: 'Iron Fortress Challenge',
    subtitle: '14-Day Tactical Mastery',
    badge: 'WIN STREAK',
    accentHex: '#0088FF',
    description:
      'Rack up league victories and clean sheets during this 2-week campaign to earn huge commercial sponsor payouts.',
    metricLabel: 'Season Wins',
    getProgress: (_career, club) => club.won,
    milestones: [
      { id: 'm1', label: 'Win 2 Matches', target: 2, rewardCash: 900_000, rewardBoosts: 2, rewardLabel: '+€900K · +2 Boosts' },
      { id: 'm2', label: 'Win 6 Matches', target: 6, rewardCash: 1_800_000, rewardBoosts: 4, rewardLabel: '+€1.8M · +4 Boosts' },
      { id: 'm3', label: 'Win 11 Matches', target: 11, rewardCash: 3_200_000, rewardBoosts: 6, rewardLabel: '+€3.2M · +6 Boosts' },
      { id: 'm4', label: 'Win 16 Matches', target: 16, rewardCash: 5_500_000, rewardBoosts: 10, rewardLabel: '+€5.5M · +10 Boosts' },
    ],
  },
  {
    id: 'campus_tycoon_sprint',
    title: 'Campus Builder Carnival',
    subtitle: '14-Day Infrastructure Boom',
    badge: 'CAMPUS EVENT',
    accentHex: '#0088FF',
    description:
      'Keep your 8 campus buildings in top shape and expand your grounds to trigger municipal infrastructure grants.',
    metricLabel: 'Combined Facility Levels',
    getProgress: (_career, club) =>
      club.facilities.stadiumLevel +
      club.facilities.trainingLevel +
      club.facilities.academyLevel +
      club.facilities.medicalLevel +
      (club.facilities.parkingLevel ?? 1) +
      (club.facilities.foodCourtLevel ?? 1) +
      (club.facilities.merchStoreLevel ?? 1) +
      (club.facilities.museumLevel ?? 1),
    milestones: [
      { id: 'm1', label: 'Reach 9 Total Levels', target: 9, rewardCash: 1_000_000, rewardBoosts: 2, rewardLabel: '+€1.0M · +2 Boosts' },
      { id: 'm2', label: 'Reach 14 Total Levels', target: 14, rewardCash: 2_000_000, rewardBoosts: 4, rewardLabel: '+€2.0M · +4 Boosts' },
      { id: 'm3', label: 'Reach 22 Total Levels', target: 22, rewardCash: 3_500_000, rewardBoosts: 6, rewardLabel: '+€3.5M · +6 Boosts' },
      { id: 'm4', label: 'Reach 32 Total Levels', target: 32, rewardCash: 6_000_000, rewardBoosts: 10, rewardLabel: '+€6.0M · +10 Boosts' },
    ],
  },
  {
    id: 'wonderkid_deadline_frenzy',
    title: 'Transfer & Youth Frenzy',
    subtitle: '14-Day Squad Evolution',
    badge: 'SCOUT EVENT',
    accentHex: '#FF2800',
    description:
      'Sign fresh talent, develop squad players, and promote youth graduates during this bi-weekly scouting showcase.',
    metricLabel: 'Trades + Level-Ups + Youth',
    getProgress: (career) =>
      career.manager.playersTraded +
      career.manager.playersLeveledUp +
      career.manager.youthPromoted,
    milestones: [
      { id: 'm1', label: '2 Squad Milestones', target: 2, rewardCash: 850_000, rewardBoosts: 2, rewardLabel: '+€850K · +2 Boosts' },
      { id: 'm2', label: '5 Squad Milestones', target: 5, rewardCash: 1_750_000, rewardBoosts: 4, rewardLabel: '+€1.75M · +4 Boosts' },
      { id: 'm3', label: '10 Squad Milestones', target: 10, rewardCash: 3_000_000, rewardBoosts: 6, rewardLabel: '+€3.0M · +6 Boosts' },
      { id: 'm4', label: '18 Squad Milestones', target: 18, rewardCash: 5_200_000, rewardBoosts: 9, rewardLabel: '+€5.2M · +9 Boosts' },
    ],
  },
];

export function getActiveBiWeeklyEvent(nowMs = Date.now()) {
  const FOURTEEN_DAYS_MS = 14 * 24 * 3600 * 1000;
  const cycleIndex = Math.floor(nowMs / FOURTEEN_DAYS_MS);
  const event = BIWEEKLY_EVENT_ROTATION[cycleIndex % BIWEEKLY_EVENT_ROTATION.length];
  const cycleEndsAt = (cycleIndex + 1) * FOURTEEN_DAYS_MS;
  const remainingMs = Math.max(0, cycleEndsAt - nowMs);
  const days = Math.floor(remainingMs / (24 * 3600 * 1000));
  const hours = Math.floor((remainingMs % (24 * 3600 * 1000)) / (3600 * 1000));
  return {
    cycleKey: `ev_${cycleIndex}_${event.id}`,
    event,
    remainingLabel: `${days}d ${hours}h left`,
  };
}

// ============================================================
// BI-MONTHLY COLLECTION PACKS (ROTATES EVERY 2 MONTHS)
// ============================================================
export interface CollectionCard {
  id: string;
  name: string;
  rarity: 'Common' | 'Rare' | 'Epic' | 'Legendary';
  role: string;
  perkText: string;
  accent: string;
}

export interface BiMonthlyCollectionDef {
  id: string;
  monthsLabel: string;
  title: string;
  tagline: string;
  packCostCash: number;
  grandRewardCash: number;
  grandRewardBoosts: number;
  cards: CollectionCard[];
}

const BIMONTHLY_COLLECTIONS: BiMonthlyCollectionDef[] = [
  {
    id: 'winter_titans',
    monthsLabel: 'Jan – Feb',
    title: 'Winter Titans Pack',
    tagline: 'Ice-cold finishers & frost-proof defenders',
    packCostCash: 950_000,
    grandRewardCash: 8_000_000,
    grandRewardBoosts: 10,
    cards: [
      { id: 'wt1', name: 'Nordic Sweeper Kit', rarity: 'Common', role: 'Club Relic', perkText: '+2% Squad Morale', accent: '#38BDF8' },
      { id: 'wt2', name: 'Floodlight Boots', rarity: 'Common', role: 'Gear Card', perkText: '+€200K Cash Bonus', accent: '#38BDF8' },
      { id: 'wt3', name: 'Arctic Captain Band', rarity: 'Rare', role: 'Leadership', perkText: '+1 Boost Shot', accent: '#0088FF' },
      { id: 'wt4', name: 'Frostbite Striker', rarity: 'Rare', role: 'Legend Card', perkText: '+€450K Cash Bonus', accent: '#0088FF' },
      { id: 'wt5', name: 'Glacier Keeper Gloves', rarity: 'Epic', role: 'GK Relic', perkText: '+2 Boost Shots', accent: '#FF5733' },
      { id: 'wt6', name: 'Crown of the North', rarity: 'Legendary', role: 'Icon Trophy', perkText: '+€1.2M Cash Bonus', accent: '#FF2800' },
    ],
  },
  {
    id: 'spring_rising_stars',
    monthsLabel: 'Mar – Apr',
    title: 'Spring Prodigies Pack',
    tagline: 'Next-gen red prodigies & academy blueprints',
    packCostCash: 950_000,
    grandRewardCash: 8_000_000,
    grandRewardBoosts: 10,
    cards: [
      { id: 'sr1', name: 'Academy Scout Dossier', rarity: 'Common', role: 'Club Relic', perkText: '+2% Squad Morale', accent: '#38BDF8' },
      { id: 'sr2', name: 'Speed Ladder Kit', rarity: 'Common', role: 'Gear Card', perkText: '+€200K Cash Bonus', accent: '#38BDF8' },
      { id: 'sr3', name: 'Golden Youth Badge', rarity: 'Rare', role: 'Academy', perkText: '+1 Boost Shot', accent: '#0088FF' },
      { id: 'sr4', name: 'Electric Winger', rarity: 'Rare', role: 'Legend Card', perkText: '+€450K Cash Bonus', accent: '#0088FF' },
      { id: 'sr5', name: 'Maestro Playmaker', rarity: 'Epic', role: 'MID Relic', perkText: '+2 Boost Shots', accent: '#FF5733' },
      { id: 'sr6', name: 'Future Ballon d’Or', rarity: 'Legendary', role: 'Icon Trophy', perkText: '+€1.2M Cash Bonus', accent: '#FF2800' },
    ],
  },
  {
    id: 'championship_legends',
    monthsLabel: 'May – Jun',
    title: 'Championship Legends Pack',
    tagline: 'Title-deciding heroes & iconic finals',
    packCostCash: 950_000,
    grandRewardCash: 8_000_000,
    grandRewardBoosts: 10,
    cards: [
      { id: 'cl1', name: 'Final Whistle Ball', rarity: 'Common', role: 'Club Relic', perkText: '+2% Squad Morale', accent: '#38BDF8' },
      { id: 'cl2', name: 'VIP Dugout Scarf', rarity: 'Common', role: 'Gear Card', perkText: '+€200K Cash Bonus', accent: '#38BDF8' },
      { id: 'cl3', name: 'Captain’s Armband', rarity: 'Rare', role: 'Leadership', perkText: '+1 Boost Shot', accent: '#0088FF' },
      { id: 'cl4', name: 'Stoppage-Time Hero', rarity: 'Rare', role: 'Legend Card', perkText: '+€450K Cash Bonus', accent: '#0088FF' },
      { id: 'cl5', name: 'Tactical Mastermind', rarity: 'Epic', role: 'Coach Relic', perkText: '+2 Boost Shots', accent: '#FF5733' },
      { id: 'cl6', name: 'Continental Cup Relic', rarity: 'Legendary', role: 'Icon Trophy', perkText: '+€1.2M Cash Bonus', accent: '#FF2800' },
    ],
  },
  {
    id: 'summer_galacticos',
    monthsLabel: 'Jul – Aug',
    title: 'Summer Galácticos Pack',
    tagline: 'Blockbuster transfer icons & stadium lights',
    packCostCash: 950_000,
    grandRewardCash: 8_000_000,
    grandRewardBoosts: 10,
    cards: [
      { id: 'sg1', name: 'Signed Contract Pen', rarity: 'Common', role: 'Club Relic', perkText: '+2% Squad Morale', accent: '#38BDF8' },
      { id: 'sg2', name: 'Pre-Season Jersey', rarity: 'Common', role: 'Gear Card', perkText: '+€200K Cash Bonus', accent: '#38BDF8' },
      { id: 'sg3', name: 'Deadline Day Ticker', rarity: 'Rare', role: 'Market', perkText: '+1 Boost Shot', accent: '#0088FF' },
      { id: 'sg4', name: 'Record Signing #10', rarity: 'Rare', role: 'Legend Card', perkText: '+€450K Cash Bonus', accent: '#0088FF' },
      { id: 'sg5', name: 'Galáctico Captain', rarity: 'Epic', role: 'Star Relic', perkText: '+2 Boost Shots', accent: '#FF5733' },
      { id: 'sg6', name: 'Superstar Crown', rarity: 'Legendary', role: 'Icon Trophy', perkText: '+€1.2M Cash Bonus', accent: '#FF2800' },
    ],
  },
  {
    id: 'autumn_tacticians',
    monthsLabel: 'Sep – Oct',
    title: 'Autumn Tacticians Pack',
    tagline: 'Gegenpress innovators & defensive walls',
    packCostCash: 950_000,
    grandRewardCash: 8_000_000,
    grandRewardBoosts: 10,
    cards: [
      { id: 'at1', name: 'Magnetic Pitch Board', rarity: 'Common', role: 'Club Relic', perkText: '+2% Squad Morale', accent: '#38BDF8' },
      { id: 'at2', name: 'Pressing Radar Map', rarity: 'Common', role: 'Gear Card', perkText: '+€200K Cash Bonus', accent: '#38BDF8' },
      { id: 'at3', name: 'Box-to-Box Engine', rarity: 'Rare', role: 'Midfield', perkText: '+1 Boost Shot', accent: '#0088FF' },
      { id: 'at4', name: 'Sweeper-Keeper', rarity: 'Rare', role: 'Legend Card', perkText: '+€450K Cash Bonus', accent: '#0088FF' },
      { id: 'at5', name: 'False Nine Blueprint', rarity: 'Epic', role: 'Tactic Relic', perkText: '+2 Boost Shots', accent: '#FF5733' },
      { id: 'at6', name: 'Grandmaster Whistle', rarity: 'Legendary', role: 'Icon Trophy', perkText: '+€1.2M Cash Bonus', accent: '#FF2800' },
    ],
  },
  {
    id: 'golden_ball_icons',
    monthsLabel: 'Nov – Dec',
    title: 'Golden Ball Icons Pack',
    tagline: 'Year-end prestige legends & Ferrari-red fire',
    packCostCash: 950_000,
    grandRewardCash: 8_000_000,
    grandRewardBoosts: 10,
    cards: [
      { id: 'gb1', name: 'Red Carpet Pass', rarity: 'Common', role: 'Club Relic', perkText: '+2% Squad Morale', accent: '#38BDF8' },
      { id: 'gb2', name: 'Electric Match Ball', rarity: 'Common', role: 'Gear Card', perkText: '+€200K Cash Bonus', accent: '#38BDF8' },
      { id: 'gb3', name: 'Top Scorer Boot', rarity: 'Rare', role: 'Attack', perkText: '+1 Boost Shot', accent: '#0088FF' },
      { id: 'gb4', name: 'Playmaker of the Year', rarity: 'Rare', role: 'Legend Card', perkText: '+€450K Cash Bonus', accent: '#0088FF' },
      { id: 'gb5', name: 'Manager of the Year', rarity: 'Epic', role: 'Coach Relic', perkText: '+2 Boost Shots', accent: '#FF5733' },
      { id: 'gb6', name: 'Ferrari Red Golden Ball', rarity: 'Legendary', role: 'Icon Trophy', perkText: '+€1.2M Cash Bonus', accent: '#FF2800' },
    ],
  },
];

export function getActiveBiMonthlyCollection(nowMs = Date.now()) {
  const d = new Date(nowMs);
  const pairIndex = Math.floor(d.getMonth() / 2); // 0..5 -> rotates every 2 months
  const collection = BIMONTHLY_COLLECTIONS[pairIndex] ?? BIMONTHLY_COLLECTIONS[0];
  const nextPairMonth = (pairIndex + 1) * 2;
  const endsAt = new Date(
    nextPairMonth >= 12 ? d.getFullYear() + 1 : d.getFullYear(),
    nextPairMonth % 12,
    1,
    0,
    0,
    0
  );
  const remDays = Math.max(1, Math.ceil((endsAt.getTime() - nowMs) / (24 * 3600 * 1000)));
  return {
    cycleKey: `col_${d.getFullYear()}_${pairIndex}_${collection.id}`,
    collection,
    remainingLabel: `${remDays} days left`,
  };
}

// ============================================================
// STORE PAID PACKAGES (€4.99 / €9.99 / €19.99) + SCOUT PASSES (€4.99 / €9.99 / €14.99)
// ============================================================
export type StorePackSku =
  | 'cash_pack_499'
  | 'cash_pack_999'
  | 'cash_pack_1999'
  | 'boost_pack_499'
  | 'boost_pack_999'
  | 'boost_pack_1999'
  | 'scout_pass_499'
  | 'scout_pass_999'
  | 'scout_pass_1499'
  | 'kit_addon_patterns'
  | 'kit_addon_metallics'
  | 'kit_addon_finishes'
  | 'kit_addon_print'
  | 'academy_intake_slot_2'
  | 'academy_intake_slot_3';

export interface StoreCashPack {
  id: StorePackSku;
  category: 'cash' | 'boost' | 'scout' | 'kit' | 'academy';
  title: string;
  priceEur: string;
  priceValue: string;
  badge: string;
  cashAmount: number;
  boostShots: number;
  bonusPackOpens: number;
  fullMaintenancePass: boolean;
  scoutTierGranted?: 'pack_499' | 'pack_999' | 'pack_1499';
  scoutMatchesGranted?: number;
  scoutEdgePct?: number;
  kitAddonId?: KitAddonId;
  highlights: string[];
}

export const STORE_CASH_PACKS: StoreCashPack[] = [
  {
    id: 'cash_pack_499',
    category: 'cash',
    title: 'Starter Transfer Fund',
    priceEur: '€4.99',
    priceValue: '4.99',
    badge: 'STARTER',
    cashAmount: 10_000_000,
    boostShots: 5,
    bonusPackOpens: 0,
    fullMaintenancePass: false,
    highlights: [
      '+€10,000,000 Club Treasury Cash',
      '+5 Dugout Boost Shots',
      'Instant squad & campus upgrade boost',
    ],
  },
  {
    id: 'cash_pack_999',
    category: 'cash',
    title: 'Pro Chairman Cash Pack',
    priceEur: '€9.99',
    priceValue: '9.99',
    badge: 'POPULAR',
    cashAmount: 25_000_000,
    boostShots: 12,
    bonusPackOpens: 1,
    fullMaintenancePass: false,
    highlights: [
      '+€25,000,000 Club Treasury Cash',
      '+12 Dugout Boost Shots',
      '1x Free Bi-Monthly Collection Card Pull',
    ],
  },
  {
    id: 'cash_pack_1999',
    category: 'cash',
    title: 'Ultimate Empire Vault',
    priceEur: '€19.99',
    priceValue: '19.99',
    badge: 'BEST VALUE',
    cashAmount: 65_000_000,
    boostShots: 35,
    bonusPackOpens: 3,
    fullMaintenancePass: true,
    highlights: [
      '+€65,000,000 Club Treasury Cash',
      '+35 Dugout Boost Shots',
      '3x Bi-Monthly Collection Card Pulls',
      'Instant 100% Maintenance across all 8 Buildings',
    ],
  },
];

export const STORE_BOOST_PACKS: StoreCashPack[] = [
  {
    id: 'boost_pack_499',
    category: 'boost',
    title: 'Matchday Energy Pack',
    priceEur: '€4.99',
    priceValue: '4.99',
    badge: 'QUICK BOOST',
    cashAmount: 1_500_000,
    boostShots: 15,
    bonusPackOpens: 0,
    fullMaintenancePass: false,
    highlights: [
      '+15 Dugout Boost Shots (Stamina, Morale, +3 OVR, Heal)',
      '+€1,500,000 Bonus Club Cash',
      'Perfect for 3-match regional tournament days',
    ],
  },
  {
    id: 'boost_pack_999',
    category: 'boost',
    title: 'Tactical Surge Crate',
    priceEur: '€9.99',
    priceValue: '9.99',
    badge: 'POPULAR',
    cashAmount: 4_000_000,
    boostShots: 35,
    bonusPackOpens: 1,
    fullMaintenancePass: false,
    highlights: [
      '+35 Dugout Boost Shots',
      '+€4,000,000 Bonus Club Cash',
      '1x Free Bi-Monthly Collection Card Pull',
    ],
  },
  {
    id: 'boost_pack_1999',
    category: 'boost',
    title: 'Champions Nitro Vault',
    priceEur: '€19.99',
    priceValue: '19.99',
    badge: 'BEST VALUE',
    cashAmount: 10_000_000,
    boostShots: 90,
    bonusPackOpens: 2,
    fullMaintenancePass: true,
    highlights: [
      '+90 Dugout Boost Shots',
      '+€10,000,000 Bonus Club Cash',
      '2x Bi-Monthly Collection Card Pulls',
      'Instant 100% Maintenance across all 8 Buildings',
    ],
  },
];

export const STORE_SCOUT_PACKS: StoreCashPack[] = [
  {
    id: 'scout_pass_499',
    category: 'scout',
    title: 'Tactical Scout Pack',
    priceEur: '€4.99',
    priceValue: '4.99',
    badge: '5 MATCHES',
    cashAmount: 0,
    boostShots: 4,
    bonusPackOpens: 0,
    fullMaintenancePass: false,
    scoutTierGranted: 'pack_499',
    scoutMatchesGranted: 5,
    scoutEdgePct: 4.0,
    highlights: [
      'Deep Opposition Dossier unlocked for next 5 matches',
      '+4.0% Tactical Preparation Edge on matchday',
      'Weak-foot, scoring zone & counter-plan intel + 4 Boosts',
    ],
  },
  {
    id: 'scout_pass_999',
    category: 'scout',
    title: 'Season Analyst Suite',
    priceEur: '€9.99',
    priceValue: '9.99',
    badge: 'FULL MONTH',
    cashAmount: 0,
    boostShots: 10,
    bonusPackOpens: 0,
    fullMaintenancePass: false,
    scoutTierGranted: 'pack_999',
    scoutMatchesGranted: 35,
    scoutEdgePct: 5.5,
    highlights: [
      'All League & GOAT rivals scouted automatically this month',
      '+5.5% Tactical Preparation Edge & counter-line bonus',
      '1-click optimal counter-tactics + 10 Boost Shots',
    ],
  },
  {
    id: 'scout_pass_1499',
    category: 'scout',
    title: 'Master Chief Scout HQ',
    priceEur: '€14.99',
    priceValue: '14.99',
    badge: 'PRO DEPTH',
    cashAmount: 0,
    boostShots: 18,
    bonusPackOpens: 1,
    fullMaintenancePass: false,
    scoutTierGranted: 'pack_1499',
    scoutMatchesGranted: 90,
    scoutEdgePct: 7.0,
    highlights: [
      'Full Season + GOAT League Deep Telemetry & Weaknesses',
      '+7.0% Maximum Tactical Scout Advantage in matches',
      'Set-piece, keeper & pressing trap exploits + 18 Boosts',
    ],
  },
];

export const STORE_KIT_ADDON_PACKS: StoreCashPack[] = [
  {
    id: 'kit_addon_patterns',
    category: 'kit',
    title: 'Pro Patterns Pack',
    priceEur: '€2.00',
    priceValue: '2.00',
    badge: 'KIT ADD-ON',
    cashAmount: 0,
    boostShots: 0,
    bonusPackOpens: 0,
    fullMaintenancePass: false,
    kitAddonId: 'kit_addon_patterns',
    highlights: [
      'Unlocks 4 Pro Jersey Patterns: Electric Volt, Aurora Wave, Carbon Hex & Royal Weave',
      'Permanent unlock across Home, Away & 3rd Kit',
      'Purely cosmetic — fair-play safe',
    ],
  },
  {
    id: 'kit_addon_metallics',
    category: 'kit',
    title: 'Metallic & Neon Pro Palette',
    priceEur: '€2.00',
    priceValue: '2.00',
    badge: 'KIT ADD-ON',
    cashAmount: 0,
    boostShots: 0,
    bonusPackOpens: 0,
    fullMaintenancePass: false,
    kitAddonId: 'kit_addon_metallics',
    highlights: [
      '8 Metallic & Neon Pro Swatches (24K Gold, Chrome, Electric Cyan, Rose Gold & more)',
      'Unlocks Custom Full-Spectrum Color Picker for every kit zone',
      'Includes Pro Fabric Gloss Sheen finish toggle',
    ],
  },
  {
    id: 'kit_addon_finishes',
    category: 'kit',
    title: 'Elite Collars & Sleeve Badges',
    priceEur: '€2.00',
    priceValue: '2.00',
    badge: 'KIT ADD-ON',
    cashAmount: 0,
    boostShots: 0,
    bonusPackOpens: 0,
    fullMaintenancePass: false,
    kitAddonId: 'kit_addon_finishes',
    highlights: [
      'Unlocks Pro Zip Collar & Gold Trim V-Neck collar cuts',
      'Custom Sleeve Trim styles (Classic, Double Stripe, Pro Cuff)',
      'Sleeve Competition Badges (Gold Star, Champion Shield, Pro Bolt)',
    ],
  },
  {
    id: 'kit_addon_print',
    category: 'kit',
    title: 'Sponsor Text & Pro Number Fonts',
    priceEur: '€2.00',
    priceValue: '2.00',
    badge: 'KIT ADD-ON',
    cashAmount: 0,
    boostShots: 0,
    bonusPackOpens: 0,
    fullMaintenancePass: false,
    kitAddonId: 'kit_addon_print',
    highlights: [
      'Add custom chest Sponsor Text (up to 14 characters) on all 3 kits',
      'Customize preview shirt number (1–99)',
      'Unlocks 3 Pro Number Fonts: Condensed, Speed Italic & Retro Block',
    ],
  },
];

export const STORE_ACADEMY_PACKS: StoreCashPack[] = [
  {
    id: 'academy_intake_slot_2',
    category: 'academy',
    title: 'Youth Academy 2nd Daily Signing',
    priceEur: '€2.99',
    priceValue: '2.99',
    badge: '2ND YOUTH SIGNING',
    cashAmount: 0,
    boostShots: 0,
    bonusPackOpens: 0,
    fullMaintenancePass: false,
    highlights: [
      'Signs a 2nd youth prospect from today’s 3 Academy options',
      'Enrolls immediately into 10-day Youth Academy training (8 days if PRODIGY)',
      'Hire to senior squad or sell for a transfer fee upon graduation',
    ],
  },
  {
    id: 'academy_intake_slot_3',
    category: 'academy',
    title: 'Youth Academy 3rd Daily Signing',
    priceEur: '€5.99',
    priceValue: '5.99',
    badge: '3RD YOUTH SIGNING',
    cashAmount: 0,
    boostShots: 0,
    bonusPackOpens: 0,
    fullMaintenancePass: false,
    highlights: [
      'Signs the 3rd & final youth prospect from today’s Academy intake',
      'Enrolls immediately into 10-day Youth Academy training (8 days if PRODIGY)',
      'Hire to senior squad or sell for a transfer fee upon graduation',
    ],
  },
];

export const ALL_STORE_PACKS: StoreCashPack[] = [
  ...STORE_CASH_PACKS,
  ...STORE_BOOST_PACKS,
  ...STORE_SCOUT_PACKS,
  ...STORE_KIT_ADDON_PACKS,
  ...STORE_ACADEMY_PACKS,
];

export function getScoutAdvantageForMatch(
  career: CareerState,
  opponentClubId?: string
): { tier: 'none' | 'video' | 'pack_499' | 'pack_999' | 'pack_1499'; bonusPct: number; label: string; isDeepUnlocked: boolean } {
  const passTier = career.scoutPassTier ?? 'none';
  const matchesLeft = career.scoutPassMatchesLeft ?? 0;
  const sameSeason = !career.scoutPassSeason || career.scoutPassSeason === career.season;

  if (sameSeason && matchesLeft > 0) {
    if (passTier === 'pack_1499') {
      return { tier: 'pack_1499', bonusPct: 7.0, label: 'Master Scout HQ (+7.0%)', isDeepUnlocked: true };
    }
    if (passTier === 'pack_999') {
      return { tier: 'pack_999', bonusPct: 5.5, label: 'Season Analyst (+5.5%)', isDeepUnlocked: true };
    }
    if (passTier === 'pack_499') {
      return { tier: 'pack_499', bonusPct: 4.0, label: 'Tactical Scout (+4.0%)', isDeepUnlocked: true };
    }
  }

  if (opponentClubId) {
    const unlockKey = `s${career.season}_r${career.currentRound}_${opponentClubId}`;
    if ((career.unlockedScoutReports ?? []).includes(unlockKey)) {
      return { tier: 'video', bonusPct: 3.0, label: 'Video Scout Report (+3.0%)', isDeepUnlocked: true };
    }
  }

  return { tier: 'none', bonusPct: 0, label: 'Not Scouted', isDeepUnlocked: false };
}

// ============================================================
// WEEKLY PERSONALIZED PLAYER SIGNING RECOMMENDATIONS
// ============================================================
export function getCurrentIsoWeekKey(nowMs = Date.now()): string {
  const d = new Date(nowMs);
  const jan1 = new Date(d.getFullYear(), 0, 1);
  const days = Math.floor((d.getTime() - jan1.getTime()) / (24 * 3600 * 1000));
  const week = Math.ceil((days + jan1.getDay() + 1) / 7);
  return `${d.getFullYear()}-W${String(week).padStart(2, '0')}`;
}

export function generateWeeklyRecommendations(
  club: Club,
  rivalNames: string[]
): WeeklyRecommendation[] {
  const avgOvr = getClubAverageRating(club);
  const starters = club.startingIds
    .map((id) => club.squad.find((p) => p.id === id))
    .filter((p): p is NonNullable<typeof p> => Boolean(p));

  // Find weakest starting positions & players approaching retire age 32
  const positions: Position[] = ['GK', 'DEF', 'MID', 'FWD'];
  const posStats = positions.map((pos) => {
    const group = starters.filter((p) => p.position === pos);
    const minRating = group.length > 0 ? Math.min(...group.map((p) => p.rating)) : avgOvr - 3;
    const aging = club.squad.find((p) => p.position === pos && p.age >= RETIRE_AGE - 2);
    return { pos, minRating, aging };
  });
  posStats.sort((a, b) => a.minRating - b.minRating);

  const sellers =
    rivalNames.length > 0
      ? rivalNames
      : ['FC Nordstern', 'Atletico Sol', 'Sporting Valer', 'Dynamo Kestrel', 'Olympique Boreal'];

  const specs: {
    pos: Position;
    delta: number;
    priority: WeeklyRecommendation['priority'];
    reason: string;
    wonderkid?: boolean;
    maxAge?: number;
  }[] = [
    {
      pos: posStats[0].pos,
      delta: 4,
      priority: 'Urgent',
      reason: `Upgrades your weakest Starting XI ${posStats[0].pos} slot (currently ${posStats[0].minRating} OVR).`,
      maxAge: 26,
    },
    {
      pos: posStats.find((s) => s.aging)?.pos ?? posStats[1].pos,
      delta: 3,
      priority: 'Urgent',
      reason: posStats.find((s) => s.aging)
        ? `Ideal successor before ${posStats.find((s) => s.aging)!.aging!.name} retires at age ${RETIRE_AGE}.`
        : `High-impact ${posStats[1].pos} upgrade within your ±5 OVR transfer band.`,
      maxAge: 24,
    },
    {
      pos: posStats[2].pos,
      delta: 2,
      priority: 'Future Star',
      reason: 'High-ceiling prodigy recommended for long-term squad growth.',
      wonderkid: true,
      maxAge: 20,
    },
    {
      pos: posStats[3].pos,
      delta: 1,
      priority: 'Upgrade',
      reason: 'Balanced prime-age signing with strong stamina for 3-match days.',
      maxAge: 27,
    },
    {
      pos: posStats[0].pos === 'FWD' ? 'MID' : 'FWD',
      delta: 5,
      priority: 'Upgrade',
      reason: 'Marquee +5 OVR difference-maker to push for Top 4 Championships.',
      maxAge: 28,
    },
  ];

  return specs.map((spec, idx) => {
    const exactRating = Math.max(55, Math.min(96, avgOvr + spec.delta));
    const player = generatePlayer(spec.pos, exactRating, {
      exactRating,
      isWonderkid: spec.wonderkid,
      minAge: spec.wonderkid ? 18 : 20,
      maxAge: spec.maxAge ?? 29,
    });
    const askingPrice = Math.max(450_000, Math.round((player.value * 0.94) / 50_000) * 50_000);
    return {
      id: uid('wrec'),
      player,
      sellingClub: sellers[idx % sellers.length],
      askingPrice,
      reason: spec.reason,
      priority: spec.priority,
    };
  });
}

// ============================================================
// END-OF-SEASON COMPREHENSIVE REPORT (ACHIEVEMENTS & FAILURES)
// ============================================================
export interface SeasonRecapData {
  rank: number;
  totalClubs: number;
  qualificationLabel: string;
  grade: 'S' | 'A' | 'B' | 'C' | 'D';
  achievements: string[];
  failures: string[];
  topScorerLabel: string;
  retiringSoonCount: number;
  netSeasonCash: number;
  avgCampusCondition: number;
}

export function buildSeasonRecap(career: CareerState, club: Club, rank: number): SeasonRecapData {
  const totalClubs = career.clubs.length;
  const achievements: string[] = [];
  const failures: string[] = [];

  let qualificationLabel = 'Mid-Table Finish';
  if (rank === 1) {
    qualificationLabel = 'League Champions · Championships Qualified';
    achievements.push(`Won the ${career.leagueName ?? 'League'} title with ${club.points} points!`);
  } else if (rank <= 4) {
    qualificationLabel = `Top 4 Finish (#${rank}) · Championships & Cup Qualified`;
    achievements.push(`Finished #${rank} to qualify for both the Championships and Cup.`);
  } else if (rank <= 6) {
    qualificationLabel = `Top 6 Finish (#${rank}) · Cup Qualified`;
    achievements.push(`Secured a Top 6 finish (#${rank}) to qualify for the Cup competition.`);
  } else {
    qualificationLabel = `Finished #${rank} · Missed Cup & Championships`;
    failures.push(`Finished #${rank} — missed both Top 4 Championships and Top 6 Cup qualification.`);
  }

  if (rank <= club.objectiveTargetPos) {
    achievements.push(`Met the Board's target objective (${club.boardObjective}).`);
  } else {
    failures.push(`Missed the Board's target (${club.boardObjective}; finished #${rank}).`);
  }

  const gd = club.goalsFor - club.goalsAgainst;
  if (gd >= 8) {
    achievements.push(`Dominant +${gd} goal difference (${club.goalsFor} GF / ${club.goalsAgainst} GA).`);
  } else if (gd < 0) {
    failures.push(`Negative goal difference (${gd}) — conceded ${club.goalsAgainst} goals.`);
  }

  const topScorer = [...club.squad].sort((a, b) => b.goals - a.goals || b.assists - a.assists)[0];
  const topScorerLabel =
    topScorer && topScorer.goals > 0
      ? `${topScorer.name} (${topScorer.goals}G, ${topScorer.assists}A)`
      : 'Shared team scoring';

  if (topScorer && topScorer.goals >= 8) {
    achievements.push(`Clinical attack led by ${topScorer.name} with ${topScorer.goals} goals.`);
  }

  if (club.won >= Math.ceil((career.totalRounds ?? 22) * 0.5)) {
    achievements.push(`Strong winning mentality: ${club.won} wins in ${club.played} league matches.`);
  } else if (club.lost >= Math.ceil((career.totalRounds ?? 22) * 0.45)) {
    failures.push(`Too many defeats (${club.lost} losses) hurt momentum during the monthly cycle.`);
  }

  const netSeasonCash = career.financialHistory.reduce((sum, entry) => sum + entry.amount, 0);
  if (netSeasonCash >= 0) {
    achievements.push(`Healthy finances with positive net cash flow (+€${Math.round(netSeasonCash / 1_000).toLocaleString()}K).`);
  } else {
    failures.push(`Financial deficit of -€${Math.round(Math.abs(netSeasonCash) / 1_000).toLocaleString()}K — review wages or stadium income.`);
  }

  const avgCampusCondition = getAverageCampusCondition(club);
  if (avgCampusCondition >= 85) {
    achievements.push(`Well-maintained club campus (${avgCampusCondition}% average building condition).`);
  } else {
    failures.push(`Campus maintenance slipped to ${avgCampusCondition}% — lower matchday revenue & bonuses.`);
  }

  const retiringSoonCount = club.squad.filter((p) => p.age + 1 >= RETIRE_AGE).length;
  if (retiringSoonCount > 0) {
    failures.push(`${retiringSoonCount} senior player(s) reaching age ${RETIRE_AGE} will retire at rollover.`);
  }

  if (club.activeSponsor) {
    achievements.push(`Active commercial partner (${club.activeSponsor.name}) generating steady income.`);
  } else {
    failures.push('No shirt sponsor signed during the season — missed free round-by-round cash.');
  }

  if (achievements.length === 0) {
    achievements.push('Completed a full 1-month competitive season and gained valuable squad XP.');
  }
  if (failures.length === 0) {
    failures.push('No major failures this month — keep pushing your squad and campus toward Level 20!');
  }

  let grade: SeasonRecapData['grade'] = 'C';
  if (rank === 1 && failures.length <= 1) grade = 'S';
  else if (rank <= 4) grade = 'A';
  else if (rank <= 6) grade = 'B';
  else if (rank <= 9) grade = 'C';
  else grade = 'D';

  return {
    rank,
    totalClubs,
    qualificationLabel,
    grade,
    achievements,
    failures,
    topScorerLabel,
    retiringSoonCount,
    netSeasonCash,
    avgCampusCondition,
  };
}
