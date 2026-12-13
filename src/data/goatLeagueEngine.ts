import { OnlineDivisionEntry } from '../services/onlineLeague';
import {
  CareerState,
  Club,
  CrestEmblem,
  Formation,
  GoatLeagueState,
  OnlineLeagueKey,
  Player,
  Position,
} from '../types/game';
import { autoPickLineup, generatePlayer, getClubAverageRating } from './clubGenerator';
import { createDefaultClubKits } from './kitCatalog';
import { getLocalDateKey } from './liveOpsCatalog';
import { getClubReadiness } from './trainingCatalog';

// ============================================================
// 1. NAMED ONLINE LEAGUES (Premier League, La Liga, Premium...)
// ============================================================
export interface OnlineLeagueDefinition {
  key: OnlineLeagueKey;
  name: string;
  countryLabel: string;
  badgeCode: string;
  tagline: string;
  accentHex: string;
  clubSeeds: { name: string; short: string; primary: string; secondary: string; manager: string }[];
}

export const ONLINE_LEAGUES: OnlineLeagueDefinition[] = [
  {
    key: 'premier_league',
    name: 'Premier League',
    countryLabel: 'England',
    badgeCode: 'EPL',
    tagline: 'High-tempo English top-flight online divisions',
    accentHex: '#0088FF',
    clubSeeds: [
      { name: 'Northgate City', short: 'NGC', primary: '#0088FF', secondary: '#FFFFFF', manager: 'L. Sterling' },
      { name: 'Thames Athletic', short: 'THA', primary: '#DC2626', secondary: '#FFFFFF', manager: 'A. Mercer' },
      { name: 'Mersey Royals', short: 'MRY', primary: '#FF2800', secondary: '#F59E0B', manager: 'J. Gallagher' },
      { name: 'Kensington Blue', short: 'KNB', primary: '#1D4ED8', secondary: '#FFFFFF', manager: 'H. Vance' },
      { name: 'Albion Albion FC', short: 'ALB', primary: '#0B1120', secondary: '#FFFFFF', manager: 'C. Bennett' },
      { name: 'Midland Rovers', short: 'MLR', primary: '#991B1B', secondary: '#38BDF8', manager: 'D. Walsh' },
      { name: 'Tyne United', short: 'TYN', primary: '#0F172A', secondary: '#E2E8F0', manager: 'R. Fletcher' },
      { name: 'Sussex Seagulls', short: 'SSX', primary: '#0284C7', secondary: '#FFFFFF', manager: 'M. Hayes' },
      { name: 'Yorkshire Wolves', short: 'YKW', primary: '#F59E0B', secondary: '#0B1120', manager: 'T. Dawson' },
      { name: 'Camden Spurs', short: 'CMD', primary: '#FFFFFF', secondary: '#1E293B', manager: 'E. Shaw' },
      { name: 'Harbor Villa', short: 'HVL', primary: '#7C3AED', secondary: '#38BDF8', manager: 'O. Brooks' },
      { name: 'Bristol Wanderers', short: 'BRW', primary: '#10B981', secondary: '#FFFFFF', manager: 'S. Ward' },
    ],
  },
  {
    key: 'la_liga',
    name: 'La Liga',
    countryLabel: 'Spain',
    badgeCode: 'ESP',
    tagline: 'Technical Spanish online mastery & possession football',
    accentHex: '#FF2800',
    clubSeeds: [
      { name: 'Real Castilla', short: 'RCS', primary: '#FFFFFF', secondary: '#F59E0B', manager: 'C. Navarro' },
      { name: 'FC Catalunya', short: 'CAT', primary: '#1D4ED8', secondary: '#DC2626', manager: 'M. Valente' },
      { name: 'Atlético Sol', short: 'ATS', primary: '#FF2800', secondary: '#FFFFFF', manager: 'D. Serrano' },
      { name: 'Sevilla Dorada', short: 'SVD', primary: '#FFFFFF', secondary: '#FF2800', manager: 'R. Mendoza' },
      { name: 'Valencia Fuego', short: 'VLF', primary: '#F97316', secondary: '#0B1120', manager: 'P. Delgado' },
      { name: 'Bilbao Leones', short: 'BLB', primary: '#DC2626', secondary: '#0B1120', manager: 'I. Ortega' },
      { name: 'Villarreal Amarilla', short: 'VLA', primary: '#F59E0B', secondary: '#1D4ED8', manager: 'J. Morales' },
      { name: 'Real Betis Verde', short: 'RBV', primary: '#10B981', secondary: '#FFFFFF', manager: 'A. Ruiz' },
      { name: 'San Sebastián Azul', short: 'SSA', primary: '#0088FF', secondary: '#FFFFFF', manager: 'X. Ibarra' },
      { name: 'Málaga Costa FC', short: 'MLG', primary: '#06B6D4', secondary: '#FFFFFF', manager: 'L. Castro' },
      { name: 'Granada Roja', short: 'GRN', primary: '#991B1B', secondary: '#FFFFFF', manager: 'S. Vega' },
      { name: 'Celta Atlántica', short: 'CLT', primary: '#38BDF8', secondary: '#FFFFFF', manager: 'F. Blanco' },
    ],
  },
  {
    key: 'premium_league',
    name: 'Premium League',
    countryLabel: 'Estonia & Nordic',
    badgeCode: 'PRM',
    tagline: 'Fast-rising Baltic & Nordic online championship',
    accentHex: '#38BDF8',
    clubSeeds: [
      { name: 'Tallinn United', short: 'TLU', primary: '#0088FF', secondary: '#0B1120', manager: 'E. Tamm' },
      { name: 'FC Flora Nord', short: 'FLN', primary: '#10B981', secondary: '#FFFFFF', manager: 'K. Rebane' },
      { name: 'Tartu Kalev Pro', short: 'TKP', primary: '#1D4ED8', secondary: '#FFFFFF', manager: 'M. Kask' },
      { name: 'Narva Iron FC', short: 'NRV', primary: '#FF2800', secondary: '#0B1120', manager: 'A. Saar' },
      { name: 'Pärnu Wave SC', short: 'PRN', primary: '#06B6D4', secondary: '#FFFFFF', manager: 'S. Lepp' },
      { name: 'Helsinki Polar', short: 'HLP', primary: '#0284C7', secondary: '#FFFFFF', manager: 'J. Nieminen' },
      { name: 'Stockholm Crown', short: 'STK', primary: '#F59E0B', secondary: '#0B1120', manager: 'K. Lindholm' },
      { name: 'Oslo Fjord BK', short: 'OSL', primary: '#DC2626', secondary: '#FFFFFF', manager: 'N. Solberg' },
      { name: 'Riga Amber FC', short: 'RGA', primary: '#991B1B', secondary: '#FFFFFF', manager: 'R. Ozols' },
      { name: 'Vilnius Castle', short: 'VLN', primary: '#10B981', secondary: '#F59E0B', manager: 'T. Jankauskas' },
      { name: 'Copenhagen Harbor', short: 'CPH', primary: '#FFFFFF', secondary: '#0088FF', manager: 'P. Halvorsen' },
      { name: 'Malmö Skandia', short: 'SKB', primary: '#38BDF8', secondary: '#FFFFFF', manager: 'V. Holm' },
    ],
  },
  {
    key: 'serie_elite',
    name: 'Serie Elite',
    countryLabel: 'Italy',
    badgeCode: 'ITA',
    tagline: 'Tactical Italian masterclasses & razor-sharp counters',
    accentHex: '#0088FF',
    clubSeeds: [
      { name: 'Milano Neroazzurri', short: 'MLN', primary: '#0088FF', secondary: '#0B1120', manager: 'T. Moretti' },
      { name: 'Milano Rossoneri', short: 'MRC', primary: '#FF2800', secondary: '#0B1120', manager: 'L. Bianchi' },
      { name: 'Torino Zebra FC', short: 'TRN', primary: '#FFFFFF', secondary: '#0B1120', manager: 'A. Rossi' },
      { name: 'Roma Imperiale', short: 'ROM', primary: '#991B1B', secondary: '#F59E0B', manager: 'F. Conti' },
      { name: 'Napoli Azzurra', short: 'NAP', primary: '#06B6D4', secondary: '#FFFFFF', manager: 'G. Romano' },
      { name: 'Firenze Viola', short: 'FIR', primary: '#7C3AED', secondary: '#FFFFFF', manager: 'S. Ricci' },
      { name: 'Bergamo Dea', short: 'BRG', primary: '#1D4ED8', secondary: '#0B1120', manager: 'M. Gallo' },
      { name: 'Verona Nova', short: 'VRN', primary: '#F59E0B', secondary: '#1D4ED8', manager: 'E. Ferrari' },
      { name: 'Lazio Aquila', short: 'LAZ', primary: '#38BDF8', secondary: '#FFFFFF', manager: 'D. Esposito' },
      { name: 'Bologna Rossoblu', short: 'BOL', primary: '#DC2626', secondary: '#1D4ED8', manager: 'C. Marino' },
      { name: 'Genova Grifone', short: 'GEN', primary: '#991B1B', secondary: '#0088FF', manager: 'P. Greco' },
      { name: 'Venezia Laguna', short: 'VEN', primary: '#0B1120', secondary: '#10B981', manager: 'N. Bruno' },
    ],
  },
  {
    key: 'bundesliga_pro',
    name: 'Bundesliga Pro',
    countryLabel: 'Germany',
    badgeCode: 'GER',
    tagline: 'Relentless gegenpressing & packed German stadiums',
    accentHex: '#FF2800',
    clubSeeds: [
      { name: 'FC Bayern Süd', short: 'BYS', primary: '#FF2800', secondary: '#FFFFFF', manager: 'S. Bergmann' },
      { name: 'Borussia Ruhr', short: 'BRU', primary: '#F59E0B', secondary: '#0B1120', manager: 'M. Keller' },
      { name: 'FC Nordkirchen', short: 'FCN', primary: '#1D4ED8', secondary: '#FFFFFF', manager: 'L. Richter' },
      { name: 'Rhein Werkself', short: 'RHW', primary: '#DC2626', secondary: '#0B1120', manager: 'T. Bauer' },
      { name: 'Leipzig Blitz', short: 'LPZ', primary: '#FFFFFF', secondary: '#FF2800', manager: 'K. Fischer' },
      { name: 'Frankfurt Adler', short: 'FRA', primary: '#0B1120', secondary: '#DC2626', manager: 'H. Weber' },
      { name: 'Stuttgart Stern', short: 'STG', primary: '#FFFFFF', secondary: '#DC2626', manager: 'D. Wagner' },
      { name: 'Bremen Hanse', short: 'BRM', primary: '#10B981', secondary: '#FFFFFF', manager: 'J. Schulz' },
      { name: 'Berlin Union FC', short: 'BRL', primary: '#991B1B', secondary: '#FFFFFF', manager: 'F. Becker' },
      { name: 'Freiburg Forst', short: 'FRB', primary: '#DC2626', secondary: '#0B1120', manager: 'P. Hoffmann' },
      { name: 'Köln Dom FC', short: 'KLN', primary: '#FFFFFF', secondary: '#FF2800', manager: 'R. Schäfer' },
      { name: 'Wolfsburg Auto', short: 'WLF', primary: '#84CC16', secondary: '#FFFFFF', manager: 'N. Koch' },
    ],
  },
  {
    key: 'ligue_royale',
    name: 'Ligue Royale',
    countryLabel: 'France',
    badgeCode: 'FRA',
    tagline: 'Explosive prodigies & Parisian flair',
    accentHex: '#0088FF',
    clubSeeds: [
      { name: 'Paris Étoile', short: 'PRS', primary: '#1D4ED8', secondary: '#FF2800', manager: 'L. Fontaine' },
      { name: 'Olympique Lumière', short: 'OLM', primary: '#FFFFFF', secondary: '#0088FF', manager: 'A. Dupont' },
      { name: 'Marseille Phocée', short: 'MRS', primary: '#FFFFFF', secondary: '#06B6D4', manager: 'M. Mercier' },
      { name: 'AS Riviera', short: 'RIV', primary: '#FF2800', secondary: '#FFFFFF', manager: 'T. Laurent' },
      { name: 'Lille Nordistes', short: 'LIL', primary: '#DC2626', secondary: '#1D4ED8', manager: 'N. Moreau' },
      { name: 'Rennes Bretagne', short: 'REN', primary: '#991B1B', secondary: '#0B1120', manager: 'C. Simon' },
      { name: 'Nice Côte d’Azur', short: 'NIC', primary: '#FF2800', secondary: '#0B1120', manager: 'J. Michel' },
      { name: 'Lens Sang et Or', short: 'LNS', primary: '#F59E0B', secondary: '#DC2626', manager: 'P. Lefebvre' },
      { name: 'Strasbourg Alsace', short: 'STR', primary: '#0088FF', secondary: '#FFFFFF', manager: 'R. Roux' },
      { name: 'Nantes Canaris', short: 'NAN', primary: '#F59E0B', secondary: '#10B981', manager: 'S. Vincent' },
      { name: 'Toulouse Violet', short: 'TOU', primary: '#7C3AED', secondary: '#FFFFFF', manager: 'H. Fournier' },
      { name: 'Bordeaux Gironde', short: 'BDX', primary: '#1E293B', secondary: '#FFFFFF', manager: 'D. Girard' },
    ],
  },
];

export function getOnlineLeagueDef(key?: OnlineLeagueKey): OnlineLeagueDefinition {
  return ONLINE_LEAGUES.find((l) => l.key === key) ?? ONLINE_LEAGUES[0];
}

export function getDefaultOnlineLeagueKey(countryId?: string): OnlineLeagueKey {
  switch (countryId) {
    case 'spain':
      return 'la_liga';
    case 'estonia':
    case 'sweden':
    case 'norway':
    case 'finland':
      return 'premium_league';
    case 'italy':
      return 'serie_elite';
    case 'germany':
      return 'bundesliga_pro';
    case 'france':
      return 'ligue_royale';
    default:
      return 'premier_league';
  }
}

// ============================================================
// 2. SKILL-BASED MATCHMAKING & P2W POOL SEPARATION
// ============================================================
export function isStandardFairPool(career: CareerState): boolean {
  return (career.purchasedStoreCount ?? 0) === 0;
}

export function computeManagerSkillRating(career: CareerState, club: Club): number {
  const total =
    career.manager.careerWins + career.manager.careerDraws + career.manager.careerLosses;
  const winRate = total > 0 ? (career.manager.careerWins + career.manager.careerDraws * 0.45) / total : 0.52;
  const gd = club.goalsFor - club.goalsAgainst;
  const gdPerMatch = club.played > 0 ? gd / club.played : 0;
  const readiness = getClubReadiness(club);
  const raw = 900 + Math.round(winRate * 550) + Math.round(gdPerMatch * 65) + Math.round((readiness - 50) * 2);
  return Math.max(600, Math.min(2000, raw));
}

export function getSkillBracket(skillRating: number): { id: string; label: string } {
  if (skillRating >= 1480) return { id: 'sk4', label: 'Master Tactician' };
  if (skillRating >= 1260) return { id: 'sk3', label: 'Elite Strategist' };
  if (skillRating >= 1060) return { id: 'sk2', label: 'Contender Tier' };
  return { id: 'sk1', label: 'Rising Division' };
}

function seededRandom(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const FORMATIONS: Formation[] = ['4-3-3', '4-4-2', '4-2-3-1', '3-5-2', '5-3-2'];

export interface EnrichedOnlineEntry extends OnlineDivisionEntry {
  isGeneratedRival?: boolean;
  skillRating: number;
  leagueName: string;
}

/**
 * Guarantees every manager ALWAYS has a full 12-team active online league (Premier League, La Liga, Premium, etc.),
 * even if they join mid-season or are the first human in their region/pool/skill tier.
 * Opponents vary strictly within <=10 OVR (±5 OVR around the user) and match user's skill tier.
 */
export function buildFullOnlineLeagueStandings(params: {
  career: CareerState;
  userClub: Club;
  currentUserUid: string | null;
  realEntries: OnlineDivisionEntry[];
  onlineLeagueKey: OnlineLeagueKey;
  divisionId: string;
  nowMs?: number;
}): EnrichedOnlineEntry[] {
  const { career, userClub, currentUserUid, realEntries, onlineLeagueKey, divisionId } = params;
  const leagueDef = getOnlineLeagueDef(onlineLeagueKey);
  const userOvr = Math.round(getClubAverageRating(userClub));
  const minOvr = Math.max(58, userOvr - 5);
  const maxOvr = Math.min(95, minOvr + 10); // Strictly <=10 OVR spread
  const userSkill = computeManagerSkillRating(career, userClub);
  const poolTag = isStandardFairPool(career) ? 'std' : 'pro';

  const result: EnrichedOnlineEntry[] = realEntries.map((e) => ({
    ...e,
    isGeneratedRival: false,
    skillRating: e.uid === currentUserUid ? userSkill : Math.max(700, Math.min(1950, userSkill + ((hashString(e.uid) % 140) - 70))),
    leagueName: leagueDef.name,
  }));

  // Ensure the user themselves is always visible even before first Firestore sync or in guest mode
  const myUid = currentUserUid || 'local_user';
  if (!result.some((e) => e.uid === myUid)) {
    result.push({
      uid: myUid,
      divisionId,
      managerName: career.manager.name,
      clubName: userClub.name,
      shortName: userClub.shortName,
      primaryColor: userClub.crest.primaryColor,
      secondaryColor: userClub.crest.secondaryColor,
      formation: userClub.tactics.formation,
      clubOvr: userOvr,
      played: userClub.played,
      won: userClub.won,
      drawn: userClub.drawn,
      lost: userClub.lost,
      goalsFor: userClub.goalsFor,
      goalsAgainst: userClub.goalsAgainst,
      points: userClub.points,
      regionId: career.regionId ?? 'eu_east',
      updatedAtMs: Date.now(),
      isGeneratedRival: false,
      skillRating: userSkill,
      leagueName: leagueDef.name,
    });
  }

  // Fill remaining slots up to 12 clubs with mid-season-aware, skill-matched online rivals
  const usedNames = new Set(result.map((r) => r.clubName.toLowerCase()));
  const targetPlayedBase = Math.max(
    userClub.played,
    career.joinedMidSeason ? Math.max(8, career.currentRound - 1) : Math.max(1, career.currentRound - 1)
  );
  const rng = seededRandom(hashString(`${divisionId}_${onlineLeagueKey}_${poolTag}_rivals`));

  let seedIdx = 0;
  while (result.length < 12 && seedIdx < leagueDef.clubSeeds.length * 2) {
    const base = leagueDef.clubSeeds[seedIdx % leagueDef.clubSeeds.length];
    const suffix = seedIdx >= leagueDef.clubSeeds.length ? ' II' : '';
    const candidateName = `${base.name}${suffix}`;
    seedIdx += 1;
    if (usedNames.has(candidateName.toLowerCase())) continue;
    usedNames.add(candidateName.toLowerCase());

    const ovrRatio = (result.length % 11) / 10;
    const rivalOvr = Math.max(minOvr, Math.min(maxOvr, Math.round(minOvr + ovrRatio * (maxOvr - minOvr))));
    const rivalSkill = Math.max(650, Math.min(1980, userSkill + Math.round((rng() - 0.5) * 180)));

    // Generate realistic mid-season progress matching the user's current round
    const played = Math.max(0, Math.min(22, targetPlayedBase + Math.round((rng() - 0.5) * 2)));
    const skillWinProb = Math.min(0.72, Math.max(0.24, 0.42 + (rivalSkill - 1050) / 1400 + (rng() - 0.5) * 0.22));
    const won = Math.min(played, Math.round(played * skillWinProb));
    const rem = Math.max(0, played - won);
    const drawn = Math.min(rem, Math.round(rem * (0.25 + rng() * 0.35)));
    const lost = Math.max(0, played - won - drawn);
    const points = won * 3 + drawn;
    const goalsFor = Math.max(won, Math.round(won * (1.8 + rng() * 0.9) + drawn * 1.0 + lost * (0.4 + rng() * 0.6)));
    const goalsAgainst = Math.max(lost, Math.round(lost * (1.7 + rng() * 0.8) + drawn * 1.0 + won * (0.45 + rng() * 0.5)));

    result.push({
      uid: `gen_${onlineLeagueKey}_${poolTag}_${seedIdx}`,
      divisionId,
      managerName: base.manager,
      clubName: candidateName,
      shortName: base.short,
      primaryColor: base.primary,
      secondaryColor: base.secondary,
      formation: FORMATIONS[Math.floor(rng() * FORMATIONS.length)],
      clubOvr: rivalOvr,
      played,
      won,
      drawn,
      lost,
      goalsFor,
      goalsAgainst,
      points,
      regionId: career.regionId ?? 'eu_east',
      updatedAtMs: Date.now(),
      isGeneratedRival: true,
      skillRating: rivalSkill,
      leagueName: leagueDef.name,
    });
  }

  return result.sort(
    (a, b) =>
      b.points - a.points ||
      b.goalsFor - b.goalsAgainst - (a.goalsFor - a.goalsAgainst) ||
      b.goalsFor - a.goalsFor ||
      b.clubOvr - a.clubOvr
  );
}

// ============================================================
// 3. MONTHLY GOAT LEAGUE (100 TEAMS/GROUP · 10 OPPONENTS/DAY · ±10 OVR · TOP-10 GOALS)
// ============================================================
export const GOAT_GROUP_SIZE = 100;
export const GOAT_DAILY_MATCH_LIMIT = 10;

export interface GoatRewardTier {
  rank: number;
  label: string;
  cashReward: number;
  boostShots: number;
  campusUpgradeDiscountPct: number;
  rareEmblem?: CrestEmblem;
  rareEmblemName?: string;
}

export const GOAT_TOP10_REWARDS: GoatRewardTier[] = [
  {
    rank: 1,
    label: '1st Place · GOAT Champion',
    cashReward: 18_000_000,
    boostShots: 25,
    campusUpgradeDiscountPct: 30,
    rareEmblem: 'goat_phoenix',
    rareEmblemName: 'Solar Phoenix Badge',
  },
  {
    rank: 2,
    label: '2nd Place · GOAT Silver',
    cashReward: 14_000_000,
    boostShots: 16,
    campusUpgradeDiscountPct: 20,
    rareEmblem: 'goat_dragon',
    rareEmblemName: 'Imperial Dragon Badge',
  },
  {
    rank: 3,
    label: '3rd Place · GOAT Bronze',
    cashReward: 11_000_000,
    boostShots: 10,
    campusUpgradeDiscountPct: 15,
    rareEmblem: 'goat_obsidian_crown',
    rareEmblemName: 'Obsidian Crown Badge',
  },
  { rank: 4, label: '4th Place', cashReward: 8_000_000, boostShots: 0, campusUpgradeDiscountPct: 0 },
  { rank: 5, label: '5th Place', cashReward: 6_500_000, boostShots: 0, campusUpgradeDiscountPct: 0 },
  { rank: 6, label: '6th Place', cashReward: 5_500_000, boostShots: 0, campusUpgradeDiscountPct: 0 },
  { rank: 7, label: '7th Place', cashReward: 4_500_000, boostShots: 0, campusUpgradeDiscountPct: 0 },
  { rank: 8, label: '8th Place', cashReward: 3_500_000, boostShots: 0, campusUpgradeDiscountPct: 0 },
  { rank: 9, label: '9th Place', cashReward: 2_750_000, boostShots: 0, campusUpgradeDiscountPct: 0 },
  { rank: 10, label: '10th Place', cashReward: 2_000_000, boostShots: 0, campusUpgradeDiscountPct: 0 },
];

export interface GoatGroupMember {
  id: string;
  clubName: string;
  shortName: string;
  managerName: string;
  primaryColor: string;
  secondaryColor: string;
  formation: Formation;
  clubOvr: number;
  skillRating: number;
  played: number;
  wins: number;
  draws: number;
  losses: number;
  goalsFor: number;
  goalsAgainst: number;
  isUser: boolean;
  isRealPeer: boolean;
}

export interface GoatDailyOpponent {
  slotIndex: number; // 1..10
  member: GoatGroupMember;
  playedToday: boolean;
  tacticalStyleLabel: string;
}

export function getMonthKey(nowMs = Date.now()): string {
  const d = new Date(nowMs);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function getMonthlyGoatGroupNumber(
  monthKey: string,
  pool: 'standard' | 'pro',
  skillBracketId: string,
  seedId: string
): number {
  const h = hashString(`goat_${monthKey}_${pool}_${skillBracketId}_${seedId}`);
  return (h % 24) + 1; // Groups #1..#24 rotate every single month!
}

export function ensureGoatLeagueState(
  career: CareerState,
  userClub: Club,
  nowMs = Date.now()
): GoatLeagueState {
  const monthKey = getMonthKey(nowMs);
  const todayKey = getLocalDateKey(nowMs);
  const pool: 'standard' | 'pro' = isStandardFairPool(career) ? 'standard' : 'pro';
  const skillBracket = getSkillBracket(computeManagerSkillRating(career, userClub));
  const cur = career.goatLeague;

  if (!cur || cur.monthKey !== monthKey || cur.pool !== pool) {
    return {
      monthKey,
      groupNumber: getMonthlyGoatGroupNumber(monthKey, pool, skillBracket.id, career.id),
      pool,
      userPlayed: 0,
      userWins: 0,
      userDraws: 0,
      userLosses: 0,
      userGoals: 0,
      userConceded: 0,
      dailyDateKey: todayKey,
      playedOpponentIdsToday: [],
      rewardsClaimedMonthKey: cur?.rewardsClaimedMonthKey,
    };
  }

  if (cur.dailyDateKey !== todayKey) {
    return {
      ...cur,
      dailyDateKey: todayKey,
      playedOpponentIdsToday: [],
    };
  }

  return cur;
}

const GOAT_CLUB_PREFIXES = [
  'FC', 'Real', 'Atlético', 'Sporting', 'Inter', 'Dynamo', 'Olympique', 'AS', 'SC', 'United',
  'Borussia', 'AC', 'Valkyr', 'Nova', 'Apex', 'Titan', 'Royal', 'Metro', 'Club', 'Lokomotiv',
  'Atletic', 'Union', 'Racing', 'CSKA',
];
const GOAT_CLUB_ROOTS = [
  'Vortex', 'Solara', 'Northstar', 'Aurelia', 'Kestrel', 'Meridian', 'Valiant', 'Draco',
  'Phoenix', 'Nordica', 'Castilla', 'Helios', 'Boreal', 'Verona', 'Sovereign', 'Zenith',
  'Vanguard', 'Celtic', 'Albion', 'Corsair', 'Tempest', 'Citadel', 'Orion', 'Sparta',
  'Monarch', 'Obsidian', 'Stratos', 'Aether', 'Cobra', 'Pegasus', 'Hyperion', 'Valkyrie',
  'Imperia', 'Halcyon', 'Solstice', 'Bastion', 'Caldera', 'Polaris', 'Veloce', 'Centurion',
  'Astoria', 'Ravenna', 'Trident', 'Albatross', 'Krypton', 'Sable', 'Bavaria', 'Catalonia',
];
const GOAT_MANAGERS = [
  'K. Lindholm', 'M. Valente', 'D. Kowalski', 'S. Bergmann', 'E. Tamm', 'T. Moretti',
  'L. Fontaine', 'A. Petrescu', 'J. Gallagher', 'N. Solberg', 'C. Navarro', 'P. Halvorsen',
  'V. Novak', 'R. De Vries', 'H. Sato', 'O. Morales', 'B. Silva', 'F. Rossi', 'I. Aliyev', 'G. Costa',
];
const GOAT_COLORS = [
  ['#0088FF', '#FFFFFF'],
  ['#FF2800', '#FFFFFF'],
  ['#1D4ED8', '#F59E0B'],
  ['#10B981', '#0B1120'],
  ['#7C3AED', '#FFFFFF'],
  ['#DC2626', '#0B1120'],
  ['#06B6D4', '#0B1120'],
  ['#F59E0B', '#0B1120'],
  ['#EC4899', '#FFFFFF'],
  ['#0F172A', '#38BDF8'],
];

/**
 * Builds the full 50-team Monthly GOAT League group ranked strictly by HIGHEST GOALS SCORED (Top 10 prizes).
 * Strictly separates Standard (non-P2W) and Pro (P2W) pools and enforces <=10 OVR spread.
 */
export function buildGoatGroupLeaderboard(params: {
  career: CareerState;
  userClub: Club;
  goatState: GoatLeagueState;
  realOnlineEntries: OnlineDivisionEntry[];
  currentUserUid: string | null;
  nowMs?: number;
}): GoatGroupMember[] {
  const { career, userClub, goatState, realOnlineEntries, currentUserUid, nowMs = Date.now() } = params;
  const userOvr = Math.round(getClubAverageRating(userClub));
  const minOvr = Math.max(55, userOvr - 10);
  const maxOvr = Math.min(99, userOvr + 10); // Strictly ±10 OVR around user club OVR
  const userSkill = computeManagerSkillRating(career, userClub);

  const dayOfMonth = Math.max(1, new Date(nowMs).getDate());
  // Competitive baseline: peers scale gently with day of month + user's own played count so Top 10 is always reachable!
  const effectiveActivityScale = Math.max(1, Math.min(dayOfMonth, Math.max(3, Math.ceil(goatState.userPlayed / 2) + 2)));

  const members: GoatGroupMember[] = [];
  const usedNames = new Set<string>();

  // 1. Add user
  members.push({
    id: 'user_goat_club',
    clubName: userClub.name,
    shortName: userClub.shortName,
    managerName: career.manager.name,
    primaryColor: userClub.crest.primaryColor,
    secondaryColor: userClub.crest.secondaryColor,
    formation: userClub.tactics.formation,
    clubOvr: userOvr,
    skillRating: userSkill,
    played: goatState.userPlayed,
    wins: goatState.userWins,
    draws: goatState.userDraws,
    losses: goatState.userLosses,
    goalsFor: goatState.userGoals,
    goalsAgainst: goatState.userConceded,
    isUser: true,
    isRealPeer: true,
  });
  usedNames.add(userClub.name.toLowerCase());

  // 2. Blend real online peers from the same division/pool (never include user twice)
  for (const entry of realOnlineEntries) {
    if (entry.uid === currentUserUid) continue;
    if (members.length >= GOAT_GROUP_SIZE) break;
    if (usedNames.has(entry.clubName.toLowerCase())) continue;
    usedNames.add(entry.clubName.toLowerCase());

    const clampedOvr = Math.max(minOvr, Math.min(maxOvr, Math.round(entry.clubOvr)));
    const rng = seededRandom(hashString(`goat_peer_${goatState.monthKey}_${entry.uid}`));
    const played = Math.max(entry.played, Math.min(GOAT_DAILY_MATCH_LIMIT * dayOfMonth, Math.round(effectiveActivityScale * (1.8 + rng() * 1.4))));
    const gf = Math.max(entry.goalsFor, Math.round(played * (1.2 + rng() * 1.15)));
    const ga = Math.max(entry.goalsAgainst, Math.round(played * (0.9 + rng() * 0.9)));
    const wins = Math.min(played, Math.max(entry.won, Math.round(played * (0.35 + rng() * 0.35))));
    const draws = Math.min(played - wins, Math.round((played - wins) * 0.35));
    const losses = Math.max(0, played - wins - draws);

    members.push({
      id: `goat_real_${entry.uid}`,
      clubName: entry.clubName,
      shortName: entry.shortName,
      managerName: entry.managerName,
      primaryColor: entry.primaryColor,
      secondaryColor: entry.secondaryColor,
      formation: entry.formation,
      clubOvr: clampedOvr,
      skillRating: Math.max(700, Math.min(1980, userSkill + Math.round((rng() - 0.5) * 160))),
      played,
      wins,
      draws,
      losses,
      goalsFor: gf,
      goalsAgainst: ga,
      isUser: false,
      isRealPeer: true,
    });
  }

  // 3. Deterministically fill remaining slots to exact 100 teams per monthly GOAT group
  const rng = seededRandom(
    hashString(`goat_group_${goatState.monthKey}_g${goatState.groupNumber}_${goatState.pool}`)
  );

  let idx = 0;
  while (members.length < GOAT_GROUP_SIZE && idx < 950) {
    const pfx = GOAT_CLUB_PREFIXES[Math.floor(rng() * GOAT_CLUB_PREFIXES.length)];
    const root = GOAT_CLUB_ROOTS[Math.floor(rng() * GOAT_CLUB_ROOTS.length)];
    const name = `${pfx} ${root}`;
    idx += 1;
    if (usedNames.has(name.toLowerCase())) continue;
    usedNames.add(name.toLowerCase());

    const palette = GOAT_COLORS[Math.floor(rng() * GOAT_COLORS.length)];
    const ovr = Math.max(minOvr, Math.min(maxOvr, Math.round(minOvr + rng() * (maxOvr - minOvr))));
    const skill = Math.max(650, Math.min(1980, userSkill + Math.round((rng() - 0.5) * 240)));

    // Realistic distribution across 100 teams so top attackers score briskly while user can break Top 10 / Top 3 with 10 matches/day!
    const tierFactor = members.length <= 6 ? 1.36 : members.length <= 20 ? 1.12 : 0.76 + rng() * 0.42;
    const played = Math.max(2, Math.min(dayOfMonth * GOAT_DAILY_MATCH_LIMIT, Math.round(effectiveActivityScale * (1.4 + rng() * 1.5))));
    const goalsFor = Math.max(1, Math.round(played * (0.95 + rng() * 0.95) * tierFactor));
    const goalsAgainst = Math.max(1, Math.round(played * (0.85 + rng() * 0.9)));
    const wins = Math.min(played, Math.round(played * (0.3 + rng() * 0.42)));
    const draws = Math.min(played - wins, Math.round((played - wins) * 0.35));
    const losses = Math.max(0, played - wins - draws);

    members.push({
      id: `goat_g${goatState.groupNumber}_m${members.length}`,
      clubName: name,
      shortName: root.slice(0, 3).toUpperCase(),
      managerName: GOAT_MANAGERS[Math.floor(rng() * GOAT_MANAGERS.length)],
      primaryColor: palette[0],
      secondaryColor: palette[1],
      formation: FORMATIONS[Math.floor(rng() * FORMATIONS.length)],
      clubOvr: ovr,
      skillRating: skill,
      played,
      wins,
      draws,
      losses,
      goalsFor,
      goalsAgainst,
      isUser: false,
      isRealPeer: false,
    });
  }

  // Strictly rank Top 10 & Group by HIGHEST GOALS SCORED (user requirement!)
  return members.sort(
    (a, b) =>
      b.goalsFor - a.goalsFor ||
      b.goalsFor - b.goalsAgainst - (a.goalsFor - a.goalsAgainst) ||
      b.wins - a.wins ||
      b.clubOvr - a.clubOvr
  );
}

const TACTICAL_STYLE_LABELS = [
  'High-Press Attack',
  'Balanced Possession',
  'Direct Counter-Attack',
  'Wing Overload',
  'Compact Mid-Block',
  'Total Tempo Blitz',
];

export function getUserGoatRank(params: {
  career: CareerState;
  userClub: Club;
  realOnlineEntries?: OnlineDivisionEntry[];
  currentUserUid?: string | null;
  nowMs?: number;
}): { rank: number; isTop10: boolean; groupNumber: number; totalTeams: number } {
  const { career, userClub, realOnlineEntries = [], currentUserUid = null, nowMs = Date.now() } = params;
  const goatState = ensureGoatLeagueState(career, userClub, nowMs);
  const board = buildGoatGroupLeaderboard({
    career,
    userClub,
    goatState,
    realOnlineEntries,
    currentUserUid,
    nowMs,
  });
  const rank = Math.max(1, board.findIndex((m) => m.isUser) + 1);
  return {
    rank,
    isTop10: rank <= 10,
    groupNumber: goatState.groupNumber,
    totalTeams: board.length,
  };
}

/**
 * Picks 10 distinct daily opponents from the user's 100-team monthly GOAT group.
 * Every daily opponent is guaranteed within ±10 OVR of the user's club OVR,
 * and GOAT League is the only competition where you choose and challenge a team on demand.
 */
export function buildGoatDailyOpponents(params: {
  goatState: GoatLeagueState;
  userClub: Club;
  career: CareerState;
  groupMembers: GoatGroupMember[];
}): GoatDailyOpponent[] {
  const { goatState, userClub, career, groupMembers } = params;
  const userSkill = computeManagerSkillRating(career, userClub);
  const userOvr = Math.round(getClubAverageRating(userClub));
  const minOvr = Math.max(55, userOvr - 10);
  const maxOvr = Math.min(99, userOvr + 10);
  const candidates = groupMembers.filter(
    (m) => !m.isUser && m.clubOvr >= minOvr && m.clubOvr <= maxOvr
  );

  // Daily seeded selection across ±10 OVR range so each day brings 10 fresh, skill-matched rivals
  const rng = seededRandom(
    hashString(`goat_daily_${goatState.monthKey}_${goatState.dailyDateKey}_g${goatState.groupNumber}`)
  );

  const scored = candidates.map((m) => {
    const skillDiff = Math.abs(m.skillRating - userSkill);
    const jitter = rng() * 220;
    return { member: m, sortScore: skillDiff + jitter };
  });
  scored.sort((a, b) => a.sortScore - b.sortScore);

  const playedSet = new Set(goatState.playedOpponentIdsToday);
  return scored.slice(0, GOAT_DAILY_MATCH_LIMIT).map((item, idx) => ({
    slotIndex: idx + 1,
    member: item.member,
    playedToday: playedSet.has(item.member.id),
    tacticalStyleLabel: TACTICAL_STYLE_LABELS[(idx + hashString(item.member.id)) % TACTICAL_STYLE_LABELS.length],
  }));
}

/**
 * Converts a GOAT daily opponent into a full playable Club with 3 active kits (Home, Away, 3rd)
 * and a balanced 18-man squad calibrated to their exact OVR.
 */
export function buildPlayableGoatClub(member: GoatGroupMember): Club {
  const positionDistribution: Position[] = [
    'GK', 'GK',
    'DEF', 'DEF', 'DEF', 'DEF', 'DEF', 'DEF',
    'MID', 'MID', 'MID', 'MID', 'MID', 'MID',
    'FWD', 'FWD', 'FWD', 'FWD',
  ];

  const targetOvr = Math.max(58, Math.min(95, Math.round(member.clubOvr)));
  const squad: Player[] = positionDistribution.map((pos, idx) => {
    const delta = (idx % 5) - 2;
    const p = generatePlayer(pos, Math.max(55, Math.min(95, targetOvr + delta)), {
      exactRating: Math.max(55, Math.min(95, targetOvr + delta)),
    });
    return {
      ...p,
      id: `goat_p_${member.id}_${idx}`,
      shirtNumber: idx + 1,
      stamina: 94,
      morale: 82,
    };
  });

  const { startingIds, benchIds } = autoPickLineup(squad, member.formation);
  const h = hashString(member.id);
  const mentalities: Club['tactics']['mentality'][] = ['defensive', 'balanced', 'attacking'];
  const passings: Club['tactics']['passing'][] = ['short', 'mixed', 'direct'];
  const pressings: Club['tactics']['pressing'][] = ['low', 'mid', 'high'];
  const tempos: Club['tactics']['tempo'][] = ['patient', 'normal', 'fast'];

  return {
    id: `goat_${member.id}`,
    name: member.clubName,
    shortName: member.shortName,
    stadiumName: `${member.clubName} GOAT Arena`,
    crest: {
      shape: 'crest_crown',
      pattern: 'sash',
      emblem: 'star',
      primaryColor: member.primaryColor,
      secondaryColor: member.secondaryColor,
      accentColor: '#FFFFFF',
    },
    kits: createDefaultClubKits(member.primaryColor, member.secondaryColor, member.id),
    budget: 15_000_000,
    ticketPrice: 35,
    fanCount: 32_000,
    startingOvr: targetOvr,
    isHumanPeer: member.isRealPeer,
    peerManagerName: member.managerName,
    fanLoyalty: 82,
    boardConfidence: 80,
    boardObjective: 'Finish Top 10 in GOAT League',
    objectiveTargetPos: 10,
    tactics: {
      formation: member.formation,
      mentality: mentalities[h % mentalities.length],
      passing: passings[(h >> 2) % passings.length],
      pressing: pressings[(h >> 4) % pressings.length],
      tempo: tempos[(h >> 6) % tempos.length],
    },
    squad,
    startingIds,
    benchIds,
    facilities: {
      stadiumLevel: 4,
      trainingLevel: 4,
      academyLevel: 4,
      medicalLevel: 4,
      parkingLevel: 4,
      foodCourtLevel: 4,
      merchStoreLevel: 4,
    },
    isUserClub: false,
    teamCohesion: 78,
    teamReadiness: 76,
    played: member.played,
    won: member.wins,
    drawn: member.draws,
    lost: member.losses,
    goalsFor: member.goalsFor,
    goalsAgainst: member.goalsAgainst,
    points: member.wins * 3 + member.draws,
    recentForm: [],
  };
}
