import {
  AcademyProspect,
  Achievement,
  CareerState,
  Club,
  ClubAmbitionId,
  CrestConfig,
  Fixture,
  Formation,
  InboxMessage,
  ManagerAvatarConfig,
  ManagerProfile,
  Player,
  Position,
  PresetClubOption,
  TransferTarget,
} from '../types/game';
import { FORMATION_SLOTS } from './assets';
import {
  AUCTION_CYCLE_MS,
  DAILY_INCOME_MULTIPLIER,
  getBuildingLevelIncomeMultiplier,
  createInitialFacilityCondition,
  getFacilityCondition,
} from './campusConfig';
import { getAmbitionById, getCountryById } from './clubExtras';

const FIRST_NAMES = [
  'Lukas', 'Mateo', 'Liam', 'Noah', 'Oliver', 'Kaspar', 'Marcus', 'Hugo',
  'Enzo', 'Julian', 'Sander', 'Viktor', 'Gabriel', 'Daniel', 'Emil', 'Leo',
  'Tiago', 'Rasmus', 'Nico', 'Adrian', 'Stefan', 'Bruno', 'Karl', 'Tobias',
  'Diego', 'Henrik', 'Milan', 'Theo', 'Samuel', 'Aleksei', 'Martin', 'Rafael',
];

const LAST_NAMES = [
  'Lindqvist', 'Navarro', 'Keller', 'Tamm', 'Vance', 'Moretti', 'Silva', 'Bauer',
  'Dupont', 'Kask', 'Fernandez', 'Holm', 'Kovacs', 'Sterling', 'Almeida', 'Richter',
  'Berg', 'Novak', 'Mendes', 'Sorensen', 'Kuznetsov', 'Vargas', 'Rebane', 'Bianchi',
  'Olsen', 'Mercier', 'Pinto', 'Fischer', 'Nieminen', 'Costa', 'Sato', 'Hayes',
];

const PLAYER_NATIONS = [
  'England', 'Spain', 'Germany', 'France', 'Italy', 'Netherlands',
  'Portugal', 'Estonia', 'Sweden', 'Norway', 'Brazil', 'Argentina', 'Croatia', 'Belgium',
];

const ACADEMY_TRAITS = [
  'Lethal Finisher',
  'Ice-Cold Playmaker',
  'Dead-Ball Maestro',
  'Relentless Engine',
  'Sky King',
  'Vision Architect',
  'Wall Guardian',
];

export const PRESET_CLUBS: PresetClubOption[] = [
  {
    id: 'northgate_city',
    name: 'Northgate City',
    shortName: 'NGC',
    city: 'Manchester',
    stadiumName: 'Northgate Arena',
    tierLabel: 'Continental Premier',
    difficulty: 'Title Contender',
    boardObjective: 'Win the League Title',
    objectiveTargetPos: 1,
    budget: 24_000_000,
    avgRating: 78,
    crest: {
      shape: 'shield',
      pattern: 'halves',
      emblem: 'crown',
      primaryColor: '#0284C7',
      secondaryColor: '#F8FAFC',
    },
    description: 'Elite backing and championship expectations. Anything short of silverware brings board pressure.',
  },
  {
    id: 'atletico_valiente',
    name: 'Atlético Valiente',
    shortName: 'VAL',
    city: 'Valencia',
    stadiumName: 'Estadio Sol',
    tierLabel: 'Continental Premier',
    difficulty: 'Title Contender',
    boardObjective: 'Finish Top 2 & Reach Cup Final',
    objectiveTargetPos: 2,
    budget: 19_500_000,
    avgRating: 77,
    crest: {
      shape: 'classic',
      pattern: 'stripes',
      emblem: 'flame',
      primaryColor: '#DC2626',
      secondaryColor: '#F8FAFC',
    },
    description: 'Passionate fanbase and aggressive pressing identity. Built for high-tempo attacking football.',
  },
  {
    id: 'fc_nordkirchen',
    name: 'FC Nordkirchen',
    shortName: 'FCN',
    city: 'Hamburg',
    stadiumName: 'Nordpark Stadion',
    tierLabel: 'Continental Premier',
    difficulty: 'European Push',
    boardObjective: 'Qualify for Top 4',
    objectiveTargetPos: 4,
    budget: 15_000_000,
    avgRating: 75,
    crest: {
      shape: 'shield',
      pattern: 'sash',
      emblem: 'eagle',
      primaryColor: '#1E3A5F',
      secondaryColor: '#D97706',
    },
    description: 'Sleeping giant with a state-of-the-art academy ready to break back into the top four.',
  },
  {
    id: 'tallinn_united',
    name: 'Tallinn United',
    shortName: 'TLU',
    city: 'Tallinn',
    stadiumName: 'Baltic Park',
    tierLabel: 'Continental Premier',
    difficulty: 'Rebuild',
    boardObjective: 'Secure Top 6 Finish',
    objectiveTargetPos: 6,
    budget: 11_500_000,
    avgRating: 73,
    crest: {
      shape: 'diamond',
      pattern: 'stripes',
      emblem: 'star',
      primaryColor: '#2563EB',
      secondaryColor: '#0F172A',
    },
    description: 'Ambitious Nordic-Baltic challenger investing heavily in young prodigies and modern analytics.',
  },
  {
    id: 'sporting_solara',
    name: 'Sporting Solara',
    shortName: 'SOL',
    city: 'Lisbon',
    stadiumName: 'Parque Solara',
    tierLabel: 'Continental Premier',
    difficulty: 'European Push',
    boardObjective: 'Finish Top 4 & Develop Youth',
    objectiveTargetPos: 4,
    budget: 13_500_000,
    avgRating: 74,
    crest: {
      shape: 'rounded',
      pattern: 'hoops',
      emblem: 'ball',
      primaryColor: '#10B981',
      secondaryColor: '#F8FAFC',
    },
    description: 'Renowned talent factory producing technical midfielders and high-resale prodigies.',
  },
  {
    id: 'harbor_rovers',
    name: 'Harbor Rovers',
    shortName: 'HRV',
    city: 'Bristol',
    stadiumName: 'Dockside Ground',
    tierLabel: 'Continental Premier',
    difficulty: 'Underdog',
    boardObjective: 'Avoid Bottom 2 & Outperform Odds',
    objectiveTargetPos: 8,
    budget: 8_500_000,
    avgRating: 70,
    crest: {
      shape: 'classic',
      pattern: 'halves',
      emblem: 'anchor',
      primaryColor: '#881337',
      secondaryColor: '#CBD5E1',
    },
    description: 'True underdog story. Tight wage budget, loyal supporters, and zero room for transfer mistakes.',
  },
];

const EXTRA_RIVAL_CLUBS: Omit<PresetClubOption, 'description' | 'difficulty' | 'tierLabel'>[] = [
  {
    id: 'olympique_lumiere',
    name: 'Olympique Lumière',
    shortName: 'OLM',
    city: 'Lyon',
    stadiumName: 'Stade Lumière',
    boardObjective: 'Finish Top 3',
    objectiveTargetPos: 3,
    budget: 18_000_000,
    avgRating: 76,
    crest: { shape: 'shield', pattern: 'sash', emblem: 'star', primaryColor: '#2563EB', secondaryColor: '#DC2626' },
  },
  {
    id: 'ac_verona_nova',
    name: 'AC Verona Nova',
    shortName: 'ACV',
    city: 'Verona',
    stadiumName: 'Stadio Nuova',
    boardObjective: 'Finish Top 5',
    objectiveTargetPos: 5,
    budget: 14_000_000,
    avgRating: 74,
    crest: { shape: 'classic', pattern: 'stripes', emblem: 'crown', primaryColor: '#D97706', secondaryColor: '#1E3A5F' },
  },
  {
    id: 'ajaxon_amstel',
    name: 'FC Amstel',
    shortName: 'AMS',
    city: 'Amsterdam',
    stadiumName: 'Amstel Arena',
    boardObjective: 'Finish Top 4',
    objectiveTargetPos: 4,
    budget: 15_500_000,
    avgRating: 75,
    crest: { shape: 'rounded', pattern: 'halves', emblem: 'flame', primaryColor: '#DC2626', secondaryColor: '#F8FAFC' },
  },
  {
    id: 'real_castilla',
    name: 'Real Castilla',
    shortName: 'RCS',
    city: 'Madrid',
    stadiumName: 'Estadio Real',
    boardObjective: 'Win the League Title',
    objectiveTargetPos: 1,
    budget: 25_000_000,
    avgRating: 79,
    crest: { shape: 'shield', pattern: 'solid', emblem: 'crown', primaryColor: '#F8FAFC', secondaryColor: '#D97706' },
  },
  {
    id: 'nordic_malmo',
    name: 'Skandia BK',
    shortName: 'SKB',
    city: 'Malmö',
    stadiumName: 'Skandia Stadium',
    boardObjective: 'Finish Mid-Table',
    objectiveTargetPos: 7,
    budget: 10_000_000,
    avgRating: 71,
    crest: { shape: 'diamond', pattern: 'hoops', emblem: 'anchor', primaryColor: '#0284C7', secondaryColor: '#F8FAFC' },
  },
];

let uidCounter = 1;
export function uid(prefix: string): string {
  uidCounter += 1;
  return `${prefix}_${Date.now().toString(36)}_${uidCounter}_${Math.random().toString(36).slice(2, 6)}`;
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

export function calculatePlayerValue(rating: number, age: number, potential: number): number {
  const base = Math.pow(Math.max(1, rating - 54), 2.35) * 4800;
  const ageFactor = age <= 21 ? 1.45 : age <= 25 ? 1.2 : age <= 29 ? 1.0 : age <= 32 ? 0.68 : 0.4;
  const potBonus = Math.max(0, potential - rating) * 140_000;
  return Math.round((base * ageFactor + potBonus) / 50_000) * 50_000;
}

export function calculatePlayerWage(rating: number): number {
  const raw = Math.pow(Math.max(1, rating - 56), 2.05) * 110;
  return Math.max(4_500, Math.round(raw / 500) * 500);
}

export function generatePlayer(
  position: Position,
  targetRating: number,
  options?: {
    isWonderkid?: boolean;
    minAge?: number;
    maxAge?: number;
    nation?: string;
    shirtNumber?: number;
    exactRating?: number;
  }
): Player {
  const isWonderkid = options?.isWonderkid ?? false;
  // Retire age is 32, so generated players are always <= 31 (default 19..30)
  const age = isWonderkid
    ? randInt(18, 20)
    : randInt(options?.minAge ?? 19, Math.min(31, options?.maxAge ?? 30));

  const rating =
    typeof options?.exactRating === 'number'
      ? Math.min(95, Math.max(58, options.exactRating))
      : Math.min(93, Math.max(60, targetRating + randInt(-3, 3)));
  const potential = isWonderkid
    ? Math.min(95, Math.max(rating + 10, rating + randInt(11, 17)))
    : age <= 23
    ? Math.min(92, rating + randInt(3, 9))
    : Math.min(92, rating + randInt(0, 3));

  const value = calculatePlayerValue(rating, age, potential);
  const wage = calculatePlayerWage(rating);

  const defaultNum =
    options?.shirtNumber ??
    (position === 'GK' ? pick([1, 13, 23]) : randInt(2, 34));

  return {
    id: uid('pl'),
    name: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
    nationality: options?.nation ?? pick(PLAYER_NATIONS),
    position,
    shirtNumber: defaultNum,
    age,
    rating,
    potential,
    xp: randInt(10, 55),
    stamina: randInt(88, 100),
    morale: randInt(72, 90),
    form: Number((6.4 + Math.random() * 1.4).toFixed(1)),
    value,
    wage,
    goals: 0,
    assists: 0,
    appearances: 0,
    yellowCards: 0,
    isWonderkid,
    injuredMatches: 0,
    sharpness: 2,
  };
}

export function autoPickLineup(squad: Player[], formation: Formation): { startingIds: string[]; benchIds: string[] } {
  const slots = FORMATION_SLOTS[formation];
  const available = [...squad].sort((a, b) => {
    const scoreA = a.injuredMatches > 0 ? -100 : a.rating * 0.75 + a.stamina * 0.25;
    const scoreB = b.injuredMatches > 0 ? -100 : b.rating * 0.75 + b.stamina * 0.25;
    return scoreB - scoreA;
  });

  const startingIds: string[] = [];
  const used = new Set<string>();

  for (const slot of slots) {
    const match = available.find((p) => p.position === slot.role && !used.has(p.id));
    if (match) {
      startingIds.push(match.id);
      used.add(match.id);
    } else {
      const fallback = available.find((p) => !used.has(p.id));
      if (fallback) {
        startingIds.push(fallback.id);
        used.add(fallback.id);
      }
    }
  }

  const benchIds = available
    .filter((p) => !used.has(p.id))
    .slice(0, 7)
    .map((p) => p.id);

  return { startingIds, benchIds };
}

export function generateSquad(avgRating: number): Player[] {
  const squad: Player[] = [];
  // 2 GK, 6 DEF, 6 MID, 4 FWD = 18 players (including 2 wonderkids!) with authentic squad numbers
  const blueprint: { pos: Position; delta: number; num: number; wonderkid?: boolean }[] = [
    { pos: 'GK', delta: 1, num: 1 },
    { pos: 'GK', delta: -4, num: 13 },
    { pos: 'DEF', delta: 2, num: 4 },
    { pos: 'DEF', delta: 1, num: 5 },
    { pos: 'DEF', delta: 0, num: 2 },
    { pos: 'DEF', delta: -1, num: 3 },
    { pos: 'DEF', delta: -3, num: 15, wonderkid: true },
    { pos: 'DEF', delta: -4, num: 22 },
    { pos: 'MID', delta: 3, num: 10 },
    { pos: 'MID', delta: 1, num: 8 },
    { pos: 'MID', delta: 0, num: 6 },
    { pos: 'MID', delta: -1, num: 16 },
    { pos: 'MID', delta: -2, num: 18, wonderkid: true },
    { pos: 'MID', delta: -3, num: 21 },
    { pos: 'FWD', delta: 3, num: 9 },
    { pos: 'FWD', delta: 1, num: 7 },
    { pos: 'FWD', delta: -1, num: 11 },
    { pos: 'FWD', delta: -3, num: 19 },
  ];

  for (const bp of blueprint) {
    squad.push(
      generatePlayer(bp.pos, avgRating + bp.delta, {
        isWonderkid: bp.wonderkid,
        shirtNumber: bp.num,
      })
    );
  }

  return squad;
}

export function generateSchedule(clubIds: string[]): Fixture[] {
  // Double round-robin Berger algorithm for N even teams (10 teams -> 18 rounds, 5 matches/round)
  const teams = [...clubIds];
  if (teams.length % 2 !== 0) teams.push('BYE');
  const n = teams.length;
  const half = n / 2;
  const firstHalfRounds: { home: string; away: string }[][] = [];

  const rotating = teams.slice(1);
  for (let round = 0; round < n - 1; round++) {
    const matches: { home: string; away: string }[] = [];
    const roundTeams = [teams[0], ...rotating];
    for (let i = 0; i < half; i++) {
      const t1 = roundTeams[i];
      const t2 = roundTeams[n - 1 - i];
      if (t1 !== 'BYE' && t2 !== 'BYE') {
        if (round % 2 === 0 && i === 0) {
          matches.push({ home: t1, away: t2 });
        } else if (i % 2 === 1) {
          matches.push({ home: t2, away: t1 });
        } else {
          matches.push({ home: t1, away: t2 });
        }
      }
    }
    firstHalfRounds.push(matches);
    rotating.unshift(rotating.pop()!);
  }

  const fixtures: Fixture[] = [];
  // First leg (rounds 1..9)
  firstHalfRounds.forEach((matches, idx) => {
    matches.forEach((m) => {
      fixtures.push({
        id: uid('fix'),
        round: idx + 1,
        homeClubId: m.home,
        awayClubId: m.away,
        competition: 'League',
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        events: [],
      });
    });
  });

  // Return leg (rounds 10..18)
  firstHalfRounds.forEach((matches, idx) => {
    matches.forEach((m) => {
      fixtures.push({
        id: uid('fix'),
        round: idx + 1 + (n - 1),
        homeClubId: m.away,
        awayClubId: m.home,
        competition: 'League',
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        events: [],
      });
    });
  });

  return fixtures;
}

function seededCycleRng(seed: number): () => number {
  let s = Math.abs(seed) % 2147483647;
  if (s <= 0) s = 1337;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

export function generateTransferMarket(
  avgLevel: number,
  specialtyNegotiator: boolean,
  nowMs = Date.now()
): TransferTarget[] {
  const cycleId = Math.floor(nowMs / AUCTION_CYCLE_MS);
  const endsAtMs = (cycleId + 1) * AUCTION_CYCLE_MS;
  const secondsLeft = Math.max(1, Math.ceil((endsAtMs - nowMs) / 1000));
  const ovrBand = Math.round(avgLevel / 2) * 2;
  const rng = seededCycleRng(cycleId * 7919 + ovrBand * 31);

  const sellerClubs = [
    'SC Braga Nova', 'FC Basel', 'AS Monaco', 'PSV Zuid', 'Real Betis',
    'Atalanta Nord', 'RB Salzburg', 'Celtic Park', 'Feyenoord', 'FC Copenhagen',
  ];
  const targets: TransferTarget[] = [];

  // Every market lot is a 4-minute LIVE USER-ONLY AUCTION spanning -5 to +5 OVR around the team's average OVR (age <= 31; retire age 32)
  const slots: { pos: Position; delta: number; isWonderkid: boolean }[] = [
    { pos: 'FWD', delta: 5, isWonderkid: false },
    { pos: 'MID', delta: 4, isWonderkid: true },
    { pos: 'DEF', delta: 3, isWonderkid: false },
    { pos: 'GK', delta: 2, isWonderkid: false },
    { pos: 'FWD', delta: 1, isWonderkid: true },
    { pos: 'MID', delta: 0, isWonderkid: false },
    { pos: 'DEF', delta: 0, isWonderkid: false },
    { pos: 'MID', delta: -1, isWonderkid: true },
    { pos: 'DEF', delta: -2, isWonderkid: false },
    { pos: 'FWD', delta: -3, isWonderkid: false },
    { pos: 'GK', delta: -4, isWonderkid: false },
    { pos: 'MID', delta: -5, isWonderkid: false },
  ];

  slots.forEach((slot, idx) => {
    const exactOvr = Math.min(95, Math.max(58, avgLevel + slot.delta));
    const age = slot.isWonderkid
      ? 18 + Math.floor(rng() * 3)
      : 19 + Math.floor(rng() * 13); // 19..31 (retire age 32)
    const potential = slot.isWonderkid
      ? Math.min(95, exactOvr + 10 + Math.floor(rng() * 7))
      : age <= 23
      ? Math.min(92, exactOvr + 3 + Math.floor(rng() * 6))
      : Math.min(92, exactOvr + Math.floor(rng() * 4));
    const estimatedValue = Math.max(
      250_000,
      calculatePlayerValue(exactOvr, age, potential)
    );
    const wage = calculatePlayerWage(exactOvr);
    const first = FIRST_NAMES[Math.floor(rng() * FIRST_NAMES.length)];
    const last = LAST_NAMES[Math.floor(rng() * LAST_NAMES.length)];
    const nation = PLAYER_NATIONS[Math.floor(rng() * PLAYER_NATIONS.length)];

    const player: Player = {
      id: `genpl_${cycleId}_${ovrBand}_${idx}`,
      name: `${first} ${last}`,
      nationality: nation,
      position: slot.pos,
      shirtNumber: slot.pos === 'GK' ? 1 : 2 + ((idx * 3 + cycleId) % 30),
      age,
      rating: exactOvr,
      potential,
      xp: 20 + Math.floor(rng() * 35),
      stamina: 92 + Math.floor(rng() * 8),
      morale: 76 + Math.floor(rng() * 16),
      form: Number((6.5 + rng() * 1.4).toFixed(1)),
      value: estimatedValue,
      wage,
      goals: 0,
      assists: 0,
      appearances: 0,
      yellowCards: 0,
      isWonderkid: slot.isWonderkid,
      injuredMatches: 0,
      sharpness: 3,
    };

    const discount = specialtyNegotiator ? 0.9 : 1.0;
    const openingAsk = Math.max(
      200_000,
      Math.round((estimatedValue * 0.78 * discount) / 50_000) * 50_000
    );

    targets.push({
      id: `genlot_${cycleId}_${ovrBand}_${idx}`,
      player,
      sellingClub: sellerClubs[(idx + cycleId) % sellerClubs.length],
      sellerUid: 'system',
      source: 'generated',
      estimatedValue,
      askingPrice: openingAsk,
      isAuction: true,
      currentBid: openingAsk,
      highestBidder: 'No Bids Yet',
      highestBidderUid: '',
      cycleId,
      endsAtMs,
      endsAtRoundTick: secondsLeft,
      minIncrement: Math.max(50_000, Math.round((openingAsk * 0.06) / 25_000) * 25_000),
      userHasBid: false,
    });
  });

  return targets;
}

export function generateAcademyProspects(academyLevel: number): AcademyProspect[] {
  const baseRating = 60 + academyLevel * 2;
  const positions: Position[] = ['DEF', 'MID', 'FWD'];
  const nowMs = Date.now();
  const dayMs = 24 * 60 * 60 * 1000;
  return positions.map((pos, idx) => {
    const rating = baseRating + randInt(-2, 3);
    const potential = Math.min(95, rating + randInt(12, 20));
    const age = idx === 0 ? 16 : randInt(16, 18);
    const initialDays = idx === 0 ? 7 : randInt(2, 5);
    const enrolledAtMs = nowMs - initialDays * dayMs;
    const isProdigy = idx === 0;
    const trainingDaysRequired = isProdigy ? 8 : 10;
    return {
      id: uid('acad'),
      name: `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`,
      nationality: pick(PLAYER_NATIONS),
      position: pos,
      age,
      rating,
      potential,
      progress: Math.min(100, Math.round((initialDays / trainingDaysRequired) * 100)),
      trait: pick(ACADEMY_TRAITS),
      preferredFoot: Math.random() < 0.25 ? 'Left' : 'Right',
      enrolledAtMs,
      trainingDaysRequired,
      bonusTrainingDays: 0,
      isProdigy,
      prodigyNotified: isProdigy,
      skills: {
        pace: Math.min(92, Math.max(46, rating + (pos === 'FWD' ? 4 : pos === 'DEF' ? -1 : 1) + randInt(-4, 4))),
        shooting: Math.min(92, Math.max(35, rating + (pos === 'FWD' ? 5 : pos === 'DEF' ? -14 : -2) + randInt(-4, 4))),
        passing: Math.min(92, Math.max(45, rating + (pos === 'MID' ? 5 : -3) + randInt(-4, 4))),
        dribbling: Math.min(92, Math.max(44, rating + (pos === 'MID' || pos === 'FWD' ? 3 : -6) + randInt(-4, 4))),
        defending: Math.min(92, Math.max(30, rating + (pos === 'DEF' ? 6 : pos === 'FWD' ? -18 : -4) + randInt(-4, 4))),
        physical: Math.min(92, Math.max(45, rating + (pos === 'DEF' ? 4 : -1) + randInt(-4, 4))),
      },
    };
  });
}

export function createInitialAchievements(): Achievement[] {
  return [
    {
      id: 'first_steps',
      title: 'First Steps',
      description: 'Sign your first managerial contract and complete your first matchday.',
      category: 'Career',
      rarity: 'Uncommon',
      target: 1,
      progress: 0,
    },
    {
      id: 'top_dog_1',
      title: 'Top Dog I',
      description: 'Record 5 career victories across all competitions.',
      category: 'Career',
      rarity: 'Uncommon',
      target: 5,
      progress: 0,
    },
    {
      id: 'top_dog_2',
      title: 'Top Dog II',
      description: 'Record 15 career victories as a head coach.',
      category: 'Career',
      rarity: 'Rare',
      target: 15,
      progress: 0,
    },
    {
      id: 'goal_machine_1',
      title: 'Goal Machine I',
      description: 'Have your squad score 15 goals during your career.',
      category: 'Matchday',
      rarity: 'Uncommon',
      target: 15,
      progress: 0,
    },
    {
      id: 'goal_machine_2',
      title: 'Goal Machine II',
      description: 'Have your squad score 45 goals during your career.',
      category: 'Matchday',
      rarity: 'Rare',
      target: 45,
      progress: 0,
    },
    {
      id: 'golden_glove_1',
      title: 'Golden Glove I',
      description: 'Keep 3 clean sheets in competitive matches.',
      category: 'Matchday',
      rarity: 'Uncommon',
      target: 3,
      progress: 0,
    },
    {
      id: 'golden_glove_2',
      title: 'Golden Glove II',
      description: 'Keep 8 clean sheets in competitive matches.',
      category: 'Matchday',
      rarity: 'Rare',
      target: 8,
      progress: 0,
    },
    {
      id: 'gentleman',
      title: 'Gentleman',
      description: 'Complete 5 fair-play matches without receiving a yellow card.',
      category: 'Matchday',
      rarity: 'Rare',
      target: 5,
      progress: 0,
    },
    {
      id: 'mogul',
      title: 'Transfer Mogul',
      description: 'Complete 4 player signings or sales on the market.',
      category: 'Transfers',
      rarity: 'Rare',
      target: 4,
      progress: 0,
    },
    {
      id: 'level_up',
      title: 'Level Up',
      description: 'Develop 3 players to increase their overall rating through training & matches.',
      category: 'Development',
      rarity: 'Rare',
      target: 3,
      progress: 0,
    },
    {
      id: 'youth_pioneer',
      title: 'Youth Pioneer',
      description: 'Promote a homegrown prodigy from the Youth Academy into the senior squad.',
      category: 'Development',
      rarity: 'Rare',
      target: 1,
      progress: 0,
    },
    {
      id: 'tactical_lab',
      title: 'Tactical Lab',
      description: 'Test your formation in 2 risk-free Friendly matches.',
      category: 'Matchday',
      rarity: 'Uncommon',
      target: 2,
      progress: 0,
    },
    {
      id: 'league_champion',
      title: 'League Champion',
      description: 'Lift the Continental Premier Division trophy at the end of a season.',
      category: 'Career',
      rarity: 'Ultra Rare',
      target: 1,
      progress: 0,
      rewardCash: 3_000_000,
    },
    {
      id: 'top_dog_3',
      title: 'Century Tactician',
      description: 'Record 50 career victories across all competitions.',
      category: 'Career',
      rarity: 'Ultra Rare',
      target: 50,
      progress: 0,
      rewardCash: 4_000_000,
      rewardBoostShots: 5,
    },
    {
      id: 'goal_machine_3',
      title: 'Total Football Century',
      description: 'Have your squad score 100 goals during your managerial career.',
      category: 'Matchday',
      rarity: 'Ultra Rare',
      target: 100,
      progress: 0,
      rewardCash: 2_500_000,
      rewardBoostShots: 4,
    },
    {
      id: 'golden_glove_3',
      title: 'Iron Curtain',
      description: 'Record 20 clean sheets in competitive matches.',
      category: 'Matchday',
      rarity: 'Ultra Rare',
      target: 20,
      progress: 0,
      rewardCash: 2_500_000,
      rewardBoostShots: 3,
    },
    {
      id: 'campus_builder_1',
      title: 'Campus Architect',
      description: 'Upgrade your Club Campus buildings to 12 combined levels.',
      category: 'Campus',
      rarity: 'Uncommon',
      target: 12,
      progress: 0,
      rewardCash: 1_200_000,
    },
    {
      id: 'campus_builder_2',
      title: 'Empire Complex',
      description: 'Build a world-class Campus reaching 24 combined facility levels.',
      category: 'Campus',
      rarity: 'Rare',
      target: 24,
      progress: 0,
      rewardCash: 3_500_000,
      rewardBoostShots: 4,
    },
    {
      id: 'sponsor_tycoon',
      title: 'Commercial Partner',
      description: 'Sign both a Main Club Sponsor and a Stadium Naming Rights deal.',
      category: 'Campus',
      rarity: 'Uncommon',
      target: 2,
      progress: 0,
      rewardCash: 1_000_000,
    },
    {
      id: 'wealthy_club',
      title: 'Financial Powerhouse',
      description: 'Grow your club treasury to €30,000,000 or more.',
      category: 'Transfers',
      rarity: 'Rare',
      target: 30,
      progress: 0,
      rewardBoostShots: 5,
    },
    {
      id: 'wonderkid_scout',
      title: 'Prodigy Collector',
      description: 'Hold at least 3 tagged Prodigies in your senior squad simultaneously.',
      category: 'Development',
      rarity: 'Rare',
      target: 3,
      progress: 0,
      rewardCash: 1_500_000,
      rewardBoostShots: 3,
    },
    {
      id: 'goat_contender',
      title: 'GOAT Contender',
      description: 'Compete in 5 matches inside the Global GOAT League.',
      category: 'Career',
      rarity: 'Rare',
      target: 5,
      progress: 0,
      rewardCash: 2_000_000,
      rewardBoostShots: 3,
    },
    {
      id: 'goat_champion',
      title: 'GOAT Legend',
      description: 'Win 10 matches in the Global GOAT League.',
      category: 'Career',
      rarity: 'Ultra Rare',
      target: 10,
      progress: 0,
      rewardCash: 5_000_000,
      rewardBoostShots: 8,
    },
    // Friend Invite & Friend-Success Achievements
    {
      id: 'invite_first_friend',
      title: 'Club Ambassador',
      description: 'Invite 1 friend who joins Club Legacy using your personal invite code.',
      category: 'Social',
      rarity: 'Uncommon',
      target: 1,
      progress: 0,
      rewardCash: 1_500_000,
      rewardBoostShots: 3,
    },
    {
      id: 'invite_three_friends',
      title: 'Squad Recruiter',
      description: 'Invite 3 friends who join Club Legacy using your invite code.',
      category: 'Social',
      rarity: 'Rare',
      target: 3,
      progress: 0,
      rewardCash: 3_500_000,
      rewardBoostShots: 6,
    },
    {
      id: 'friend_first_wins',
      title: 'Mentor of Champions',
      description: 'Celebrate an invited friend reaching 3+ career match victories.',
      category: 'Social',
      rarity: 'Rare',
      target: 1,
      progress: 0,
      rewardCash: 2_000_000,
      rewardBoostShots: 4,
    },
    {
      id: 'friend_campus_built',
      title: 'Infrastructure Mentor',
      description: 'Have an invited friend upgrade their Club Campus to 10+ total levels.',
      category: 'Social',
      rarity: 'Rare',
      target: 1,
      progress: 0,
      rewardCash: 2_500_000,
      rewardBoostShots: 4,
    },
    {
      id: 'friend_elite_rise',
      title: 'Brotherhood of Legends',
      description: 'Have an invited friend reach 78+ Club OVR or finish Top 4 in their league.',
      category: 'Social',
      rarity: 'Ultra Rare',
      target: 1,
      progress: 0,
      rewardCash: 5_000_000,
      rewardBoostShots: 8,
    },
    {
      id: 'recession',
      title: 'Recession Warning',
      description: 'Drop your club treasury into negative balance (Secret Achievement).',
      category: 'Career',
      rarity: 'Ultra Rare',
      target: 1,
      progress: 0,
      secret: true,
    },
    // Progressive 10-Level Achievements (Max 1 Level Per Season · Scaling Rewards!)
    {
      id: 'leveled_clean_sheets',
      title: 'Clean Sheet Fortress',
      description:
        'Keep clean sheets in a single season (month): Lv.1 = 10 up to Lv.10 = 100 (10 → 20 → 30 → … → 100). Max 1 level earned per season.',
      category: 'Matchday',
      rarity: 'Ultra Rare',
      target: 10,
      progress: 0,
      level: 0,
      maxLevel: 10,
      levelTargets: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100],
      levelRewardsCash: [
        1_500_000, 3_000_000, 5_000_000, 8_000_000, 12_500_000,
        16_000_000, 20_000_000, 25_000_000, 30_000_000, 38_000_000,
      ],
      levelRewardsBoosts: [3, 6, 10, 15, 22, 28, 35, 42, 50, 65],
      rewardCash: 1_500_000,
      rewardBoostShots: 3,
      seasonal: true,
    },
    {
      id: 'leveled_season_goals',
      title: 'Goal Dynasty',
      description:
        'Score goals in a single season (month): 20 → 40 → 60 → … → 200 across 10 escalating levels. Max 1 level per season.',
      category: 'Matchday',
      rarity: 'Rare',
      target: 20,
      progress: 0,
      level: 0,
      maxLevel: 10,
      levelTargets: [20, 40, 60, 80, 100, 120, 140, 160, 180, 200],
      levelRewardsCash: [
        1_200_000, 2_500_000, 4_500_000, 7_500_000, 12_000_000,
        15_500_000, 19_500_000, 24_000_000, 29_000_000, 36_000_000,
      ],
      levelRewardsBoosts: [2, 5, 9, 14, 20, 26, 32, 40, 48, 60],
      rewardCash: 1_200_000,
      rewardBoostShots: 2,
      seasonal: true,
    },
    {
      id: 'leveled_season_wins',
      title: 'Season Dominator',
      description:
        'Win competitive matches in a single season (month): 10 → 20 → 30 → … → 100 across 10 levels. Max 1 level per season.',
      category: 'Career',
      rarity: 'Ultra Rare',
      target: 10,
      progress: 0,
      level: 0,
      maxLevel: 10,
      levelTargets: [10, 20, 30, 40, 50, 60, 70, 80, 90, 100],
      levelRewardsCash: [
        1_500_000, 3_000_000, 5_500_000, 8_500_000, 13_000_000,
        17_000_000, 21_500_000, 26_500_000, 32_000_000, 40_000_000,
      ],
      levelRewardsBoosts: [3, 6, 10, 16, 22, 28, 36, 44, 52, 65],
      rewardCash: 1_500_000,
      rewardBoostShots: 3,
      seasonal: true,
    },
    {
      id: 'leveled_player_growth',
      title: 'Talent Developer',
      description:
        'Level up player ratings in a single season (month): 5 → 10 → 15 → … → 50 across 10 levels. Max 1 level per season.',
      category: 'Development',
      rarity: 'Rare',
      target: 5,
      progress: 0,
      level: 0,
      maxLevel: 10,
      levelTargets: [5, 10, 15, 20, 25, 30, 35, 40, 45, 50],
      levelRewardsCash: [
        1_000_000, 2_200_000, 4_000_000, 6_500_000, 10_000_000,
        13_500_000, 17_000_000, 21_000_000, 26_000_000, 32_000_000,
      ],
      levelRewardsBoosts: [2, 5, 8, 12, 18, 24, 30, 36, 44, 55],
      rewardCash: 1_000_000,
      rewardBoostShots: 2,
      seasonal: true,
    },
    {
      id: 'leveled_transfer_master',
      title: 'Market Architect',
      description:
        'Complete player transfers in a single season (month): 3 → 6 → 9 → … → 30 across 10 levels. Max 1 level per season.',
      category: 'Transfers',
      rarity: 'Rare',
      target: 3,
      progress: 0,
      level: 0,
      maxLevel: 10,
      levelTargets: [3, 6, 9, 12, 15, 18, 21, 24, 27, 30],
      levelRewardsCash: [
        1_000_000, 2_000_000, 3_800_000, 6_000_000, 9_500_000,
        12_500_000, 16_000_000, 20_000_000, 25_000_000, 30_000_000,
      ],
      levelRewardsBoosts: [2, 4, 8, 12, 16, 22, 28, 34, 42, 52],
      rewardCash: 1_000_000,
      rewardBoostShots: 2,
      seasonal: true,
    },
    {
      id: 'leveled_early_retire',
      title: 'Club Legend Farewell',
      description:
        'Retire 32-year-old veterans early mid-season to honor their legacy (Levels 1–10, max 1 level per season, scaling rewards).',
      category: 'Career',
      rarity: 'Rare',
      target: 1,
      progress: 0,
      level: 0,
      maxLevel: 10,
      levelTargets: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      levelRewardsCash: [
        1_200_000, 2_500_000, 4_500_000, 7_000_000, 11_000_000,
        14_500_000, 18_500_000, 23_000_000, 28_000_000, 35_000_000,
      ],
      levelRewardsBoosts: [3, 6, 10, 15, 20, 26, 32, 40, 48, 60],
      rewardCash: 1_200_000,
      rewardBoostShots: 3,
      seasonal: false,
    },
    {
      id: 'leveled_campus_empire',
      title: 'Campus & Stadium Tycoon',
      description:
        'Expand your Club Facilities to combined building levels from Lv.1 (10) up to Lv.10 (160). Max 1 level per season.',
      category: 'Campus',
      rarity: 'Ultra Rare',
      target: 10,
      progress: 0,
      level: 0,
      maxLevel: 10,
      levelTargets: [10, 20, 35, 50, 70, 90, 110, 130, 145, 160],
      levelRewardsCash: [
        1_200_000, 2_500_000, 4_500_000, 7_500_000, 11_500_000,
        15_500_000, 20_000_000, 26_000_000, 32_000_000, 42_000_000,
      ],
      levelRewardsBoosts: [2, 5, 8, 13, 18, 24, 32, 40, 50, 65],
      rewardCash: 1_200_000,
      rewardBoostShots: 2,
      seasonal: false,
    },
    {
      id: 'leveled_goat_hunter',
      title: 'GOAT Arena Striker',
      description:
        'Score goals in the Monthly GOAT League across 10 career tiers (5 → 15 → 30 → 50 → 75 → 105 → 140 → 180 → 225 → 275). Max 1 level per season.',
      category: 'Career',
      rarity: 'Ultra Rare',
      target: 5,
      progress: 0,
      level: 0,
      maxLevel: 10,
      levelTargets: [5, 15, 30, 50, 75, 105, 140, 180, 225, 275],
      levelRewardsCash: [
        1_500_000, 3_000_000, 5_500_000, 8_500_000, 13_000_000,
        17_500_000, 22_500_000, 28_000_000, 35_000_000, 45_000_000,
      ],
      levelRewardsBoosts: [3, 6, 10, 15, 22, 30, 38, 46, 56, 70],
      rewardCash: 1_500_000,
      rewardBoostShots: 3,
      seasonal: false,
    },
    {
      id: 'leveled_trophy_dynasty',
      title: 'Silverware Dynasty',
      description:
        'Lift League, Champions League & National Cup trophies across 10 career levels (1 → 2 → 3 → 5 → 7 → 10 → 13 → 16 → 20 → 25). Max 1 level per season.',
      category: 'Career',
      rarity: 'Ultra Rare',
      target: 1,
      progress: 0,
      level: 0,
      maxLevel: 10,
      levelTargets: [1, 2, 3, 5, 7, 10, 13, 16, 20, 25],
      levelRewardsCash: [
        2_000_000, 4_000_000, 7_000_000, 11_000_000, 16_000_000,
        22_000_000, 28_000_000, 35_000_000, 44_000_000, 55_000_000,
      ],
      levelRewardsBoosts: [4, 8, 12, 18, 25, 32, 40, 50, 62, 80],
      rewardCash: 2_000_000,
      rewardBoostShots: 4,
      seasonal: false,
    },
    {
      id: 'leveled_fair_play',
      title: 'Fair Play Legend',
      description:
        'Complete card-free fair-play matches across 10 career levels (5 → 10 → 18 → 28 → 40 → 55 → 70 → 90 → 115 → 140). Max 1 level per season.',
      category: 'Matchday',
      rarity: 'Rare',
      target: 5,
      progress: 0,
      level: 0,
      maxLevel: 10,
      levelTargets: [5, 10, 18, 28, 40, 55, 70, 90, 115, 140],
      levelRewardsCash: [
        1_000_000, 2_000_000, 3_500_000, 5_500_000, 8_500_000,
        12_000_000, 15_500_000, 19_500_000, 24_500_000, 31_000_000,
      ],
      levelRewardsBoosts: [2, 4, 7, 11, 16, 21, 27, 33, 40, 50],
      rewardCash: 1_000_000,
      rewardBoostShots: 2,
      seasonal: false,
    },
  ];
}

export const STANDARD_STARTER_BUDGET = 10_000_000; // Fair medium starter wallet (€10.0M) for every starting club
export const MAX_LEAGUE_OVR_SPREAD = 10; // Max 10 OVR difference across any league division
export const MAX_CLUB_OVR_GROWTH = 15; // No club may grow more than +15 OVR above its baseline

const PEER_MANAGER_NAMES = [
  'K. Lindholm', 'M. Valente', 'D. Kowalski', 'S. Bergmann', 'R. De Vries',
  'E. Tamm', 'T. Moretti', 'L. Fontaine', 'A. Petrescu', 'J. Gallagher',
  'N. Solberg', 'C. Navarro', 'P. Halvorsen', 'V. Novak', 'H. Vermeulen',
  'F. Pellegrini', 'O. Lindqvist', 'B. Kovacs', 'G. Castellano', 'I. Petrovic',
];

export function getClubManagerName(club: { id?: string; name?: string; peerManagerName?: string }): string {
  if (club.peerManagerName && club.peerManagerName.trim().length > 0) {
    return club.peerManagerName;
  }
  const key = `${club.id ?? ''}:${club.name ?? ''}`;
  let hash = 0;
  for (let i = 0; i < key.length; i++) {
    hash = (hash * 31 + key.charCodeAt(i)) | 0;
  }
  return PEER_MANAGER_NAMES[Math.abs(hash) % PEER_MANAGER_NAMES.length];
}

const EXTRA_FILL_CLUB_PREFIXES = ['Sporting', 'Real', 'Atletico', 'FC', 'SC', 'United', 'Dynamo', 'Inter'];
const EXTRA_FILL_CLUB_CITIES = ['Harbor', 'Valkyr', 'Solis', 'Crown', 'Northgate', 'Meridian', 'Alder', 'Crestwood'];

export function getClubStartingOvr(club: Club): number {
  return club.startingOvr ?? getClubAverageRating(club);
}

export function getClubMaxAllowedOvr(club: Club): number {
  return Math.min(95, getClubStartingOvr(club) + MAX_CLUB_OVR_GROWTH);
}

export interface MatchdayEconomics {
  stadiumCapacity: number;
  fanCount: number;
  ticketPrice: number;
  maxTicketPrice: number;
  fairPrice: number;
  expectedAttendance: number;
  fillPercent: number;
  homeWinBonusPct: number;
  ticketIncome: number;
  parkingIncome: number;
  foodCourtIncome: number;
  merchIncome: number;
  museumIncome: number;
  stadiumSponsorIncome: number;
  totalHomeMatchIncome: number;
  fanGrowthOnWin: number;
  fanDeltaOnLoss: number;
  priceSentiment: 'Fan Friendly' | 'Balanced' | 'Premium' | 'Overpriced';
}

export interface TicketPricePreviewRow {
  price: number;
  fillPercent: number;
  expectedAttendance: number;
  ticketIncome: number;
  totalHomeMatchIncome: number;
  homeWinBonusPct: number;
  priceSentiment: MatchdayEconomics['priceSentiment'];
}

export function calculateMatchdayEconomics(
  club: Club,
  leaguePos = 5,
  trophiesCount = 0,
  overrideTicketPrice?: number
): MatchdayEconomics {
  const stadiumLvl = club.facilities.stadiumLevel ?? 1;
  const parkingLvl = club.facilities.parkingLevel ?? 1;
  const foodLvl = club.facilities.foodCourtLevel ?? 1;
  const merchLvl = club.facilities.merchStoreLevel ?? 1;
  const museumLvl = club.facilities.museumLevel ?? 1;

  // Individual building maintenance condition (keep at 100% for full revenue!)
  const eff = (cond: number) => 0.45 + 0.55 * (cond / 100);
  const stadiumEff = eff(getFacilityCondition(club, 'stadiumLevel'));
  const parkingEff = eff(getFacilityCondition(club, 'parkingLevel'));
  const foodEff = eff(getFacilityCondition(club, 'foodCourtLevel'));
  const merchEff = eff(getFacilityCondition(club, 'merchStoreLevel'));
  const museumEff = eff(getFacilityCondition(club, 'museumLevel'));

  const stadiumCapacity = 10_000 + stadiumLvl * 6_500; // Lv1: 16.5k -> Lv10: 75k
  const fanCount = club.fanCount ?? 12_500;
  const stadiumSponsor = club.activeStadiumSponsor;
  const maxTicketPrice = stadiumSponsor?.maxTicketPriceCap ?? 75;
  const ticketPrice = Math.max(
    15,
    Math.min(maxTicketPrice, overrideTicketPrice ?? club.ticketPrice ?? 30)
  );

  // Better team performance + stronger OVR + Top-10 GOAT Stadium Sponsor lets the club charge MORE per ticket!
  const recentWins = (club.recentForm ?? []).slice(-5).filter((r) => r === 'W').length;
  const clubOvr = getClubAverageRating(club);
  const tableSuccessPremium =
    leaguePos === 1
      ? 11
      : leaguePos <= 2
      ? 8.5
      : leaguePos <= 4
      ? 6
      : leaguePos <= 6
      ? 3
      : 0;
  const ovrPremium = Math.max(0, (clubOvr - 70) * 0.55);
  const streakPremium = recentWins * 1.4;
  const sponsorTicketBoost = stadiumSponsor?.ticketPriceBonusEur ?? 0;

  const fairPrice =
    23 +
    stadiumLvl * 3.2 +
    tableSuccessPremium +
    ovrPremium +
    streakPremium +
    sponsorTicketBoost;
  const priceRatio = ticketPrice / fairPrice;

  // Smooth demand curve so players clearly see exact fill % changes at every ticket price
  let priceDemandFactor = 1.0;
  if (priceRatio <= 0.72) priceDemandFactor = 1.24;
  else if (priceRatio <= 0.9) priceDemandFactor = 1.12;
  else if (priceRatio <= 1.06) priceDemandFactor = 1.0;
  else if (priceRatio <= 1.25) priceDemandFactor = 0.84;
  else if (priceRatio <= 1.45) priceDemandFactor = 0.66;
  else if (priceRatio <= 1.7) priceDemandFactor = 0.48;
  else priceDemandFactor = 0.34;

  const parkingAccessBoost = 1 + (parkingLvl - 1) * 0.04 * parkingEff;
  const loyaltyFactor = 0.74 + (club.fanLoyalty / 100) * 0.36;
  const formFactor =
    leaguePos <= 2 ? 1.18 : leaguePos <= 4 ? 1.12 : leaguePos <= 6 ? 1.05 : 0.94;

  const rawDemand =
    fanCount * priceDemandFactor * parkingAccessBoost * loyaltyFactor * formFactor * stadiumEff;
  const expectedAttendance = Math.min(stadiumCapacity, Math.max(2_200, Math.round(rawDemand)));
  const fillPercent = Math.min(100, Math.round((expectedAttendance / stadiumCapacity) * 100));

  // More fans = stronger home crowd winning chance boost (+0.8% up to +7.8%!)
  const homeWinBonusPct = Number(
    Math.min(7.8, (fillPercent / 100) * 5.2 + stadiumLvl * 0.26).toFixed(1)
  );

  const ticketIncome = Math.round(
    expectedAttendance *
      ticketPrice *
      getBuildingLevelIncomeMultiplier(stadiumLvl) *
      DAILY_INCOME_MULTIPLIER
  );
  const parkingIncome = Math.round(
    expectedAttendance *
      3.2 *
      getBuildingLevelIncomeMultiplier(parkingLvl) *
      parkingEff *
      DAILY_INCOME_MULTIPLIER
  );
  const foodCourtIncome = Math.round(
    expectedAttendance *
      7.4 *
      getBuildingLevelIncomeMultiplier(foodLvl) *
      foodEff *
      DAILY_INCOME_MULTIPLIER
  );
  const merchIncome = Math.round(
    expectedAttendance *
      8.4 *
      getBuildingLevelIncomeMultiplier(merchLvl) *
      (club.fanLoyalty / 80) *
      merchEff *
      DAILY_INCOME_MULTIPLIER
  );
  const museumIncome = Math.round(
    ((180_000 + expectedAttendance * 1.35) * getBuildingLevelIncomeMultiplier(museumLvl) +
      trophiesCount * 45_000) *
      museumEff *
      DAILY_INCOME_MULTIPLIER
  );
  const stadiumSponsorIncome = Math.round(
    (stadiumSponsor?.perHomeMatchBonus ?? 0) * DAILY_INCOME_MULTIPLIER
  );

  const totalHomeMatchIncome =
    ticketIncome +
    parkingIncome +
    foodCourtIncome +
    merchIncome +
    museumIncome +
    stadiumSponsorIncome;

  const priceSentiment: MatchdayEconomics['priceSentiment'] =
    priceRatio <= 0.85
      ? 'Fan Friendly'
      : priceRatio <= 1.12
      ? 'Balanced'
      : priceRatio <= 1.4
      ? 'Premium'
      : 'Overpriced';

  const fanGrowthOnWin = Math.round(
    (420 +
      stadiumLvl * 110 +
      merchLvl * 95 * merchEff +
      museumLvl * 65 * museumEff +
      (leaguePos <= 4 ? 260 : leaguePos <= 6 ? 140 : 0)) *
      (priceRatio <= 1.05 ? 1.15 : priceRatio > 1.35 ? 0.65 : 0.95)
  );
  const fanDeltaOnLoss = priceRatio > 1.35 ? -260 : -90;

  return {
    stadiumCapacity,
    fanCount,
    ticketPrice,
    maxTicketPrice,
    fairPrice: Math.round(fairPrice),
    expectedAttendance,
    fillPercent,
    homeWinBonusPct,
    ticketIncome,
    parkingIncome,
    foodCourtIncome,
    merchIncome,
    museumIncome,
    stadiumSponsorIncome,
    totalHomeMatchIncome,
    fanGrowthOnWin,
    fanDeltaOnLoss,
    priceSentiment,
  };
}

export function previewTicketPriceMatrix(
  club: Club,
  leaguePos = 5,
  trophiesCount = 0
): TicketPricePreviewRow[] {
  const maxCap = club.activeStadiumSponsor?.maxTicketPriceCap ?? 75;
  const pricePoints =
    maxCap >= 100
      ? [18, 30, 45, 60, 75, 90, maxCap]
      : [15, 25, 35, 45, 60, 75];

  return pricePoints.map((price) => {
    const econ = calculateMatchdayEconomics(club, leaguePos, trophiesCount, price);
    return {
      price,
      fillPercent: econ.fillPercent,
      expectedAttendance: econ.expectedAttendance,
      ticketIncome: econ.ticketIncome,
      totalHomeMatchIncome: econ.totalHomeMatchIncome,
      homeWinBonusPct: econ.homeWinBonusPct,
      priceSentiment: econ.priceSentiment,
    };
  });
}

export function getMonthSeasonLabel(seasonNumber: number): string {
  const months = [
    'January', 'February', 'March', 'April', 'May', 'June',
    'July', 'August', 'September', 'October', 'November', 'December',
  ];
  const now = new Date();
  const idx = (now.getMonth() + seasonNumber - 1) % 12;
  const year = now.getFullYear() + Math.floor((now.getMonth() + seasonNumber - 1) / 12);
  return `${months[idx]} ${year} Cycle`;
}

export interface OnboardingSubmission {
  managerName: string;
  managerNationality: string;
  avatarUrl: string;
  avatarConfig?: ManagerAvatarConfig;
  specialty: ManagerProfile['specialty'];
  countryId: string;
  ambitionId: ClubAmbitionId;
  fanbaseName: string;
  stadiumNameOverride?: string;
  joinMidSeason?: boolean;
  mode: 'create' | 'takeover';
  presetClubId?: string;
  customClub?: {
    name: string;
    shortName: string;
    stadiumName: string;
    crest: CrestConfig;
    challenge: 'Title Contender' | 'European Push' | 'Underdog';
  };
}

function buildBalancedRivals(
  userClub: Club,
  countryId: string,
  targetCount: number,
  seedOffset = 0
): Club[] {
  const country = getCountryById(countryId);
  const userOvr = getClubAverageRating(userClub);
  // Strict <= 10 OVR spread across the entire division: [minOvr .. maxOvr] with maxOvr - minOvr <= 10
  const minDivisionOvr = Math.max(60, userOvr - 5);
  const maxDivisionOvr = Math.min(90, minDivisionOvr + MAX_LEAGUE_OVR_SPREAD);

  const formations: Formation[] = ['4-3-3', '4-4-2', '4-2-3-1', '3-5-2', '5-3-2'];
  const basePresets = country.clubs.filter((c) => c.id !== userClub.id && c.name !== userClub.name);
  const rivals: Club[] = [];

  for (let i = 0; i < targetCount; i++) {
    const preset = basePresets[i];
    // Evenly distribute opponent OVRs strictly inside [minDivisionOvr, maxDivisionOvr]
    const ratio = targetCount > 1 ? i / (targetCount - 1) : 0.5;
    const clampedTargetOvr = Math.max(
      minDivisionOvr,
      Math.min(maxDivisionOvr, Math.round(minDivisionOvr + ratio * (maxDivisionOvr - minDivisionOvr)))
    );

    const isHumanPeer = true;
    const assignedManagerName =
      PEER_MANAGER_NAMES[(i + seedOffset * 3) % PEER_MANAGER_NAMES.length];
    const form = pick(formations);
    let squad = generateSquad(clampedTargetOvr);
    const lineup = autoPickLineup(squad, form);
    let actualOvr = Math.round(
      lineup.startingIds
        .map((id) => squad.find((p) => p.id === id)?.rating ?? clampedTargetOvr)
        .reduce((a, b) => a + b, 0) / Math.max(1, lineup.startingIds.length)
    );
    // Normalize any random variance so actual club OVR strictly obeys [minDivisionOvr, maxDivisionOvr]
    if (actualOvr < minDivisionOvr || actualOvr > maxDivisionOvr) {
      const targetBound = actualOvr < minDivisionOvr ? minDivisionOvr : maxDivisionOvr;
      const shift = targetBound - actualOvr;
      squad = squad.map((p) => {
        const nextR = Math.max(55, Math.min(95, p.rating + shift));
        return {
          ...p,
          rating: nextR,
          potential: Math.max(nextR, p.potential),
          value: calculatePlayerValue(nextR, p.age, Math.max(nextR, p.potential)),
          wage: calculatePlayerWage(nextR),
        };
      });
      actualOvr = Math.round(
        lineup.startingIds
          .map((id) => squad.find((p) => p.id === id)?.rating ?? targetBound)
          .reduce((a, b) => a + b, 0) / Math.max(1, lineup.startingIds.length)
      );
    }

    if (preset) {
      rivals.push({
        id: seedOffset > 0 ? `${preset.id}_s${seedOffset}` : preset.id,
        name: preset.name,
        shortName: preset.shortName,
        stadiumName: preset.stadiumName,
        fanbaseName: preset.fanbaseName,
        crest: preset.crest,
        budget: STANDARD_STARTER_BUDGET,
        ticketPrice: 30,
        fanCount: 11_000 + Math.round(ratio * 4_500),
        startingOvr: actualOvr,
        isHumanPeer,
        peerManagerName: assignedManagerName,
        fanLoyalty: 70,
        boardConfidence: 75,
        boardObjective: preset.boardObjective,
        objectiveTargetPos: preset.objectiveTargetPos,
        tactics: {
          formation: form,
          mentality: pick(['defensive', 'balanced', 'attacking']),
          passing: pick(['short', 'mixed', 'direct']),
          pressing: pick(['low', 'mid', 'high']),
          tempo: pick(['patient', 'normal', 'fast']),
          forwardLine: pick(['attack_only', 'support_midfield', 'drop_deep']),
          midfieldLine: pick(['push_forward', 'stay_in_position', 'protect_defence']),
          defenderLine: pick(['attacking_fullbacks', 'support_midfield', 'defend_deep']),
        },
        squad,
        startingIds: lineup.startingIds,
        benchIds: lineup.benchIds,
        facilities: {
          stadiumLevel: 2,
          trainingLevel: 2,
          academyLevel: 2,
          medicalLevel: 2,
          parkingLevel: 1,
          foodCourtLevel: 1,
          merchStoreLevel: 1,
          museumLevel: 1,
        },
        isUserClub: false,
        teamCohesion: 72,
        teamReadiness: 60,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        points: 0,
        recentForm: [],
      });
    } else {
      // Additional division club to complete the 12-team 22-round schedule
      const prefix = EXTRA_FILL_CLUB_PREFIXES[(i + seedOffset) % EXTRA_FILL_CLUB_PREFIXES.length];
      const city = EXTRA_FILL_CLUB_CITIES[(i + seedOffset * 2) % EXTRA_FILL_CLUB_CITIES.length];
      const clubName = `${prefix} ${city}`;
      const shortName = city.slice(0, 3).toUpperCase();
      rivals.push({
        id: uid('club'),
        name: clubName,
        shortName,
        stadiumName: `${city} Arena`,
        fanbaseName: `${city} Supporters`,
        crest: {
          shape: pick(['shield', 'classic', 'diamond', 'rounded']),
          pattern: pick(['stripes', 'halves', 'sash', 'hoops']),
          emblem: pick(['star', 'eagle', 'crown', 'ball', 'flame']),
          primaryColor: pick(['#2563EB', '#DC2626', '#059669', '#D97706', '#7C3AED', '#0284C7']),
          secondaryColor: '#F8FAFC',
        },
        budget: STANDARD_STARTER_BUDGET,
        ticketPrice: 28,
        fanCount: 11_500,
        startingOvr: actualOvr,
        isHumanPeer: true,
        peerManagerName: assignedManagerName,
        fanLoyalty: 68,
        boardConfidence: 74,
        boardObjective: 'Compete for Top 6 Cup Qualification',
        objectiveTargetPos: 6,
        tactics: {
          formation: form,
          mentality: pick(['defensive', 'balanced', 'attacking']),
          passing: pick(['short', 'mixed', 'direct']),
          pressing: pick(['low', 'mid', 'high']),
          tempo: pick(['patient', 'normal', 'fast']),
          forwardLine: pick(['attack_only', 'support_midfield', 'drop_deep']),
          midfieldLine: pick(['push_forward', 'stay_in_position', 'protect_defence']),
          defenderLine: pick(['attacking_fullbacks', 'support_midfield', 'defend_deep']),
        },
        squad,
        startingIds: lineup.startingIds,
        benchIds: lineup.benchIds,
        facilities: {
          stadiumLevel: 1,
          trainingLevel: 2,
          academyLevel: 1,
          medicalLevel: 1,
          parkingLevel: 1,
          foodCourtLevel: 1,
          merchStoreLevel: 1,
        },
        isUserClub: false,
        teamCohesion: 70,
        teamReadiness: 58,
        played: 0,
        won: 0,
        drawn: 0,
        lost: 0,
        goalsFor: 0,
        goalsAgainst: 0,
        points: 0,
        recentForm: [],
      });
    }
  }

  return rivals;
}

export function reseedMonthlyDivision(
  userClub: Club,
  countryId: string,
  nextSeason: number
): { clubs: Club[]; fixtures: Fixture[]; totalRounds: number; divisionTier: number } {
  const rivals = buildBalancedRivals(userClub, countryId, 11, nextSeason);
  const clubs = [userClub, ...rivals];
  const fixtures = generateSchedule(clubs.map((c) => c.id));
  const totalRounds = (clubs.length - 1) * 2; // 12 clubs -> 22 rounds (finishes cleanly inside 1 month)
  const userOvr = getClubAverageRating(userClub);
  const divisionTier = userOvr >= 82 ? 1 : userOvr >= 77 ? 2 : userOvr >= 72 ? 3 : 4;
  return { clubs, fixtures, totalRounds, divisionTier };
}

function simulateMidSeasonOpening(
  clubs: Club[],
  fixtures: Fixture[],
  userClubId: string,
  completedRounds: number
): { clubs: Club[]; fixtures: Fixture[] } {
  // Pre-simulate rounds 1..completedRounds so a mid-season joiner takes over a competitive Top-6 contender!
  const statsMap: Record<
    string,
    { p: number; w: number; d: number; l: number; gf: number; ga: number; pts: number; form: ('W' | 'D' | 'L')[] }
  > = {};
  clubs.forEach((c) => {
    statsMap[c.id] = { p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0, form: [] };
  });

  const ovrMap = new Map(clubs.map((c) => [c.id, getClubAverageRating(c)]));

  const updatedFixtures = fixtures.map((f) => {
    if (f.round > completedRounds) return f;

    const hOvr = ovrMap.get(f.homeClubId) ?? 72;
    const aOvr = ovrMap.get(f.awayClubId) ?? 72;
    const userInvolvement = f.homeClubId === userClubId ? 1.6 : f.awayClubId === userClubId ? -1.4 : 0;
    const diff = hOvr + 1.2 - aOvr + userInvolvement;

    let hg = Math.max(0, Math.round(Math.random() * 2.1 + (diff > 0 ? diff * 0.09 : 0)));
    let ag = Math.max(0, Math.round(Math.random() * 1.9 + (diff < 0 ? -diff * 0.09 : 0)));

    // Keep the user club solidly around Top 5–7 contention (~1.5–1.65 pts/game)
    if (f.homeClubId === userClubId && f.round % 3 !== 0 && hg < ag) {
      hg = ag + (f.round % 2 === 0 ? 1 : 0);
    } else if (f.awayClubId === userClubId && f.round % 4 === 0 && ag < hg) {
      ag = hg;
    }

    const hs = statsMap[f.homeClubId];
    const as = statsMap[f.awayClubId];
    hs.p += 1;
    as.p += 1;
    hs.gf += hg;
    hs.ga += ag;
    as.gf += ag;
    as.ga += hg;

    if (hg > ag) {
      hs.w += 1;
      hs.pts += 3;
      hs.form.push('W');
      as.l += 1;
      as.form.push('L');
    } else if (ag > hg) {
      as.w += 1;
      as.pts += 3;
      as.form.push('W');
      hs.l += 1;
      hs.form.push('L');
    } else {
      hs.d += 1;
      hs.pts += 1;
      hs.form.push('D');
      as.d += 1;
      as.pts += 1;
      as.form.push('D');
    }

    return { ...f, played: true, homeGoals: hg, awayGoals: ag };
  });

  const updatedClubs = clubs.map((c) => {
    const st = statsMap[c.id];
    return {
      ...c,
      played: st.p,
      won: st.w,
      drawn: st.d,
      lost: st.l,
      goalsFor: st.gf,
      goalsAgainst: st.ga,
      points: st.pts,
      recentForm: st.form.slice(-6),
    };
  });

  return { clubs: updatedClubs, fixtures: updatedFixtures };
}

export function createNewCareer(input: OnboardingSubmission): CareerState {
  const country = getCountryById(input.countryId);
  const ambition = getAmbitionById(input.ambitionId);
  const joinMidSeason = Boolean(input.joinMidSeason);

  const manager: ManagerProfile = {
    id: uid('mgr'),
    name: input.managerName.trim() || 'Alex Mercer',
    nationality: input.managerNationality,
    avatarUrl: input.avatarUrl,
    avatarConfig: input.avatarConfig,
    specialty: input.specialty,
    careerWins: 0,
    careerDraws: 0,
    careerLosses: 0,
    careerGoals: 0,
    careerCleanSheets: 0,
    fairPlayMatches: 0,
    playersTraded: 0,
    playersLeveledUp: 0,
    youthPromoted: 0,
    friendliesPlayed: 0,
    earlyRetirements: 0,
    seasonWins: 0,
    seasonGoals: 0,
    seasonCleanSheets: 0,
    seasonTransfers: 0,
    seasonLevelUps: 0,
    seasonEarlyRetirements: 0,
    createdAt: new Date().toISOString(),
  };

  let userClub: Club;
  const chosenFanbase = input.fanbaseName.trim();

  if (input.mode === 'takeover' && input.presetClubId) {
    const preset = country.clubs.find((c) => c.id === input.presetClubId) || country.clubs[0];
    // Balanced starting OVR (if joining mid-season, guarantee a competitive Top-6 capable rating >= 73)
    const startTargetOvr = joinMidSeason ? Math.max(73, preset.avgRating) : preset.avgRating;
    const squad = generateSquad(startTargetOvr);
    const lineup = autoPickLineup(squad, '4-3-3');
    const actualStartOvr = Math.round(
      lineup.startingIds
        .map((id) => squad.find((p) => p.id === id)?.rating ?? startTargetOvr)
        .reduce((a, b) => a + b, 0) / Math.max(1, lineup.startingIds.length)
    );

    userClub = {
      id: preset.id,
      name: preset.name,
      shortName: preset.shortName,
      stadiumName: input.stadiumNameOverride?.trim() || preset.stadiumName,
      fanbaseName: chosenFanbase || preset.fanbaseName,
      ambitionId: ambition.id,
      crest: preset.crest,
      budget: STANDARD_STARTER_BUDGET,
      ticketPrice: 30,
      fanCount: 13_500,
      startingOvr: actualStartOvr,
      isHumanPeer: true,
      fanLoyalty: 72,
      boardConfidence: 76,
      boardObjective: joinMidSeason ? 'Push into Top 6 (Cup) or Top 4 (Championships)' : preset.boardObjective,
      objectiveTargetPos: joinMidSeason ? 6 : preset.objectiveTargetPos,
      tactics: {
        formation: '4-3-3',
        mentality: 'balanced',
        passing: 'mixed',
        pressing: 'mid',
        tempo: 'normal',
        forwardLine: 'attack_only',
        midfieldLine: 'stay_in_position',
        defenderLine: 'defend_deep',
      },
      squad,
      startingIds: lineup.startingIds,
      benchIds: lineup.benchIds,
      facilities: {
        stadiumLevel: 2,
        trainingLevel: 2,
        academyLevel: 2,
        medicalLevel: 2,
        parkingLevel: 1,
        foodCourtLevel: 1,
        merchStoreLevel: 1,
        museumLevel: 1,
      },
      facilityCondition: createInitialFacilityCondition(92),
      facilityUpgrades: {},
      facilityVideoCredits: {},
      isUserClub: true,
      teamCohesion: input.specialty === 'tactician' ? 78 : 72,
      teamReadiness: 60,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      points: 0,
      recentForm: [],
    };
  } else {
    const custom = input.customClub!;
    const tierStats =
      custom.challenge === 'Title Contender'
        ? { avg: 76, obj: `Finish Top 4 (Championships) in ${country.leagueName}`, pos: 4 }
        : custom.challenge === 'European Push'
        ? { avg: 74, obj: 'Finish Top 6 (Cup Qualification)', pos: 6 }
        : { avg: 71, obj: 'Challenge for Top 6 & Build Club Grounds', pos: 6 };

    const startTargetOvr = joinMidSeason ? Math.max(73, tierStats.avg) : tierStats.avg;
    const squad = generateSquad(startTargetOvr);
    const lineup = autoPickLineup(squad, '4-3-3');
    const actualStartOvr = Math.round(
      lineup.startingIds
        .map((id) => squad.find((p) => p.id === id)?.rating ?? startTargetOvr)
        .reduce((a, b) => a + b, 0) / Math.max(1, lineup.startingIds.length)
    );

    userClub = {
      id: uid('club'),
      name: custom.name.trim() || 'Aurora FC',
      shortName: (custom.shortName.trim() || 'AUR').toUpperCase().slice(0, 3),
      stadiumName: custom.stadiumName.trim() || 'Aurora Park',
      fanbaseName: chosenFanbase || country.defaultFanbaseSuggestions[0],
      ambitionId: ambition.id,
      crest: custom.crest,
      budget: STANDARD_STARTER_BUDGET,
      ticketPrice: 28,
      fanCount: 12_500,
      startingOvr: actualStartOvr,
      isHumanPeer: true,
      fanLoyalty: 76,
      boardConfidence: 80,
      boardObjective: joinMidSeason ? 'Push into Top 6 (Cup) & Top 4 Race' : tierStats.obj,
      objectiveTargetPos: tierStats.pos,
      tactics: {
        formation: '4-3-3',
        mentality: 'balanced',
        passing: 'mixed',
        pressing: 'mid',
        tempo: 'normal',
        forwardLine: 'attack_only',
        midfieldLine: 'stay_in_position',
        defenderLine: 'defend_deep',
      },
      squad,
      startingIds: lineup.startingIds,
      benchIds: lineup.benchIds,
      facilities: {
        stadiumLevel: 1,
        trainingLevel: 1,
        academyLevel: 2,
        medicalLevel: 1,
        parkingLevel: 1,
        foodCourtLevel: 1,
        merchStoreLevel: 1,
        museumLevel: 1,
      },
      facilityCondition: createInitialFacilityCondition(92),
      facilityUpgrades: {},
      facilityVideoCredits: {},
      isUserClub: true,
      teamCohesion: input.specialty === 'tactician' ? 76 : 70,
      teamReadiness: 58,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      points: 0,
      recentForm: [],
    };
  }

  // Build balanced 12-club 1-month league (strictly <= 10 OVR spread; matched managers + AI fill)
  const seeded = reseedMonthlyDivision(userClub, country.id, 1);
  let clubs = seeded.clubs;
  let fixtures = seeded.fixtures;
  const totalRounds = seeded.totalRounds; // 22 rounds = 1-month cycle
  let startRound = 1;

  if (joinMidSeason) {
    const completed = 9;
    const midState = simulateMidSeasonOpening(clubs, fixtures, userClub.id, completed);
    clubs = midState.clubs;
    fixtures = midState.fixtures;
    startRound = completed + 1; // Round 10 of 22!
  }

  const finalUserClub = clubs.find((c) => c.id === userClub.id)!;
  const sortedNow = sortLeagueTable(clubs);
  const startPos = sortedNow.findIndex((c) => c.id === userClub.id) + 1;

  const avgUserRating = getClubAverageRating(finalUserClub);

  const wonderkids = finalUserClub.squad.filter((p) => p.isWonderkid);
  const firstFixture = fixtures.find(
    (f) => f.round === startRound && (f.homeClubId === userClub.id || f.awayClubId === userClub.id)
  );
  const firstOppId = firstFixture
    ? firstFixture.homeClubId === userClub.id
      ? firstFixture.awayClubId
      : firstFixture.homeClubId
    : clubs[1].id;
  const firstOpp = clubs.find((c) => c.id === firstOppId);

  const monthLabel = getMonthSeasonLabel(1);

  const inbox: InboxMessage[] = [
    {
      id: uid('msg'),
      dateLabel: `${monthLabel} · Round ${startRound}`,
      sender: 'Board of Directors',
      senderRole: 'Club Chairman',
      subject: joinMidSeason
        ? `Mid-Season Rescue: Push ${userClub.name} into the Top 6`
        : `Welcome to ${userClub.name}, ${manager.name}`,
      body: joinMidSeason
        ? `You take charge at Round ${startRound} of ${totalRounds} with ${userClub.name} sitting #${startPos} and right in the Top 6 Cup & Top 4 Championships hunt! All 12 clubs in this 1-month division are competing across 22 rounds. You start with a €10.0M club treasury.`
        : `Welcome to ${country.name}'s ${country.leagueName} (${monthLabel})! All 12 clubs in this 1-month division battle across 22 rounds for the title. Finish Top 4 to qualify for the Championships or Top 6 for the Cup. Visit Club Grounds to set ticket prices, upgrade facilities, and sign your Shirt Sponsor.`,
      read: false,
      category: 'board',
    },
    {
      id: uid('msg'),
      dateLabel: `${monthLabel} · Round ${startRound}`,
      sender: 'Chief Scout Henrik Lind',
      senderRole: 'Head of Recruitment',
      subject: `Squad Report: ${wonderkids.length} High-Potential Prodigies Identified`,
      body: `Our scouting team highlighted ${wonderkids.map((w) => `${w.name} (${w.age}y, POT ${w.potential})`).join(' and ')}. Remember: regular training grows your squad steadily, and smart team settings + live touchline presence can overcome stronger rivals.`,
      read: false,
      category: 'scout',
    },
    {
      id: uid('msg'),
      dateLabel: `${monthLabel} · Round ${startRound}`,
      sender: 'Assistant Coach',
      senderRole: 'Matchday Briefing',
      subject: `Next Fixture: ${firstOpp?.name ?? 'League Opener'}`,
      body: `Round ${startRound} against ${firstOpp?.name ?? 'our rivals'} is ready. Attending the live match gives +6% Possession, home games add +5% Possession, and watching the pre-match tactical video adds another +5% Possession!`,
      read: false,
      category: 'match',
    },
  ];

  // Link some auction sellers directly to league rivals so buyer fees go directly to the selling club!
  const initialMarket = generateTransferMarket(avgUserRating, input.specialty === 'negotiator').map(
    (t, idx) => {
      const rivalSeller = clubs.filter((c) => !c.isUserClub)[idx % 11];
      return rivalSeller
        ? { ...t, sellingClub: rivalSeller.name, sellerClubId: rivalSeller.id }
        : t;
    }
  );

  return {
    id: uid('career'),
    season: 1,
    currentRound: startRound,
    totalRounds,
    monthLabel,
    divisionTier: seeded.divisionTier,
    joinedMidSeason: joinMidSeason,
    countryId: country.id,
    countryName: country.name,
    leagueName: country.leagueName,
    boostShots: 7,
    videoBoostDate: new Date().toISOString().slice(0, 10),
    videoBoostsToday: 0,
    videoCashDate: new Date().toISOString().slice(0, 10),
    videoCashToday: 0,
    manager,
    userClubId: userClub.id,
    clubs,
    fixtures,
    inbox,
    transferMarket: initialMarket,
    academy: generateAcademyProspects(userClub.facilities.academyLevel),
    achievements: createInitialAchievements(),
    trainingDoneThisRound: false,
    scoutCooldown: false,
    financialHistory: [
      {
        id: uid('fin'),
        round: startRound,
        label: `Balanced Starter Club Treasury (${country.leagueName})`,
        amount: STANDARD_STARTER_BUDGET,
        category: 'Sponsor',
      },
    ],
    trophyCabinet: [],
    lastSavedAt: new Date().toISOString(),
    lastStaminaRegenAt: new Date().toISOString(),
    videoRecoveryDate: new Date().toISOString().slice(0, 10),
    videoRecoveriesToday: 0,
    unlockedScoutReports: [],
  };
}

export function getClubAverageRating(club: Club): number {
  const starters = club.startingIds
    .map((id) => club.squad.find((p) => p.id === id))
    .filter((p): p is Player => Boolean(p));
  const pool = starters.length > 0 ? starters : club.squad;
  if (pool.length === 0) return 70;
  return Math.round(pool.reduce((sum, p) => sum + p.rating, 0) / pool.length);
}

export function sortLeagueTable(clubs: Club[]): Club[] {
  return [...clubs].sort((a, b) => {
    if (b.points !== a.points) return b.points - a.points;
    const gdA = a.goalsFor - a.goalsAgainst;
    const gdB = b.goalsFor - b.goalsAgainst;
    if (gdB !== gdA) return gdB - gdA;
    if (b.goalsFor !== a.goalsFor) return b.goalsFor - a.goalsFor;
    return a.name.localeCompare(b.name);
  });
}
