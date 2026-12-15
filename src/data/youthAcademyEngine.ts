import {
  AcademyProspect,
  CareerState,
  Club,
  DailyYouthIntakeState,
  Player,
  PlayerSkills,
  Position,
  YouthIntakeCandidate,
} from '../types/game';
import {
  calculatePlayerValue,
  calculatePlayerWage,
  getClubAverageRating,
  uid,
} from './clubGenerator';
import { getLocalDateKey, StorePackSku } from './liveOpsCatalog';

export const STANDARD_TRAINING_DAYS = 10;
export const PRODIGY_TRAINING_DAYS = 8;
export const MAX_DAILY_YOUTH_OPTIONS = 3;
export const DAY_MS = 24 * 60 * 60 * 1000;

const YOUTH_FIRST_NAMES = [
  'Luka', 'Mateo', 'Kian', 'Noah', 'Enzo', 'Soren', 'Hugo', 'Milo', 'Elias', 'Rafael',
  'Jude', 'Tariq', 'Tomas', 'Leo', 'Kai', 'Rasmus', 'Oskar', 'Niko', 'Thiago', 'Gabriel',
  'Axel', 'Diego', 'Emil', 'Marco', 'Callum', 'Bram', 'Kacper', 'Mert', 'Kento', 'Dario',
  'Yusuf', 'Filip', 'Jonas', 'Vitor', 'Ronan', 'Samu', 'Arda', 'Xavi', 'Mikkel', 'Sami',
];

const YOUTH_LAST_NAMES = [
  'Moreno', 'Lindqvist', 'Kowalski', 'Vargas', 'Novak', 'Tamm', 'Silva', 'Haddad', 'Bauer',
  'Dupont', 'Olsen', 'Richter', 'Ferreira', 'Sato', 'Keller', 'Rossi', 'Mendes', 'Horvat',
  'Bakker', 'Nyman', 'Pires', 'Gomez', 'Petrov', 'Hahn', 'Vidal', 'Kivi', 'Mori', 'Jansen',
  'Kral', 'Diaz', 'Holm', 'Serrano', 'Marek', 'Costa', 'Aaltonen', 'Bianchi', 'Valdez', 'Salo',
];

const YOUTH_NATIONS = [
  'Estonia', 'Spain', 'England', 'France', 'Germany', 'Brazil', 'Argentina', 'Portugal',
  'Italy', 'Netherlands', 'Finland', 'Sweden', 'Norway', 'Croatia', 'Belgium', 'Japan',
  'Uruguay', 'Denmark', 'Poland', 'Morocco', 'Colombia', 'Nigeria', 'South Korea', 'USA',
];

const POSITION_TRAITS: Record<Position, string[]> = {
  GK: ['Shot Stopper', 'Sweeper Keeper', 'Penalty Specialist', 'Commanding Box'],
  DEF: ['Ball-Playing CB', 'Overlapping Fullback', 'Aerial Fortress', 'Slide-Tackle Ace'],
  MID: ['Deep Playmaker', 'Box-to-Box Engine', 'Press-Resistant', 'Set-Piece Maestro'],
  FWD: ['Clinical Finisher', 'Speed Dribbler', 'Inverted Winger', 'Fox in the Box'],
};

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, Math.round(n)));
}

function randInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(arr: readonly T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

/** Generate realistic, distinct 6-attribute skills for a youth player based on position & archetype. */
export function generateYouthSkills(
  position: Position,
  rating: number,
  archetypeIndex = randInt(0, 2)
): PlayerSkills {
  const r = clamp(rating, 52, 92);
  if (position === 'GK') {
    const sweeperBonus = archetypeIndex === 0 ? 7 : 0;
    const reflexBonus = archetypeIndex === 1 ? 6 : 0;
    return {
      pace: clamp(r - 16 + sweeperBonus + randInt(-4, 5), 34, 88),
      shooting: clamp(r - 24 + randInt(-4, 5), 25, 72),
      passing: clamp(r - 4 + sweeperBonus + randInt(-5, 6), 44, 92),
      dribbling: clamp(r - 12 + sweeperBonus + randInt(-4, 5), 36, 84),
      defending: clamp(r + 6 + reflexBonus + randInt(-3, 5), 55, 96),
      physical: clamp(r + 3 + randInt(-4, 6), 52, 94),
    };
  }
  if (position === 'DEF') {
    const fullbackSpeed = archetypeIndex === 0 ? 9 : 0;
    const stopperMuscle = archetypeIndex === 1 ? 7 : 0;
    const ballPlaying = archetypeIndex === 2 ? 8 : 0;
    return {
      pace: clamp(r - 2 + fullbackSpeed + randInt(-5, 5), 46, 94),
      shooting: clamp(r - 16 + randInt(-5, 6), 34, 82),
      passing: clamp(r - 3 + ballPlaying + randInt(-4, 6), 48, 92),
      dribbling: clamp(r - 7 + fullbackSpeed + randInt(-4, 5), 44, 90),
      defending: clamp(r + 5 + stopperMuscle + randInt(-3, 5), 56, 96),
      physical: clamp(r + 3 + stopperMuscle + randInt(-4, 5), 52, 95),
    };
  }
  if (position === 'MID') {
    const playmaker = archetypeIndex === 0 ? 8 : 0;
    const engine = archetypeIndex === 1 ? 7 : 0;
    const dribbler = archetypeIndex === 2 ? 8 : 0;
    return {
      pace: clamp(r - 1 + engine + randInt(-5, 6), 50, 94),
      shooting: clamp(r - 3 + dribbler + randInt(-5, 6), 46, 92),
      passing: clamp(r + 5 + playmaker + randInt(-3, 5), 56, 96),
      dribbling: clamp(r + 3 + dribbler + randInt(-4, 5), 54, 95),
      defending: clamp(r - 4 + engine + randInt(-6, 6), 44, 91),
      physical: clamp(r - 2 + engine + randInt(-5, 6), 48, 92),
    };
  }
  // FWD
  const speedster = archetypeIndex === 0 ? 9 : 0;
  const poacher = archetypeIndex === 1 ? 8 : 0;
  const targetMan = archetypeIndex === 2 ? 9 : 0;
  return {
    pace: clamp(r + 3 + speedster - (targetMan > 0 ? 4 : 0) + randInt(-4, 5), 52, 96),
    shooting: clamp(r + 5 + poacher + randInt(-3, 5), 56, 96),
    passing: clamp(r - 5 + randInt(-5, 6), 46, 90),
    dribbling: clamp(r + 2 + speedster + randInt(-4, 6), 52, 95),
    defending: clamp(r - 22 + randInt(-5, 6), 28, 74),
    physical: clamp(r - 2 + targetMan + randInt(-5, 5), 48, 95),
  };
}

/** Boost skills when a trainee breaks through as a PRODIGY. */
export function boostSkillsForProdigy(skills: PlayerSkills): PlayerSkills {
  return {
    pace: clamp(skills.pace + 4, 40, 98),
    shooting: clamp(skills.shooting + 4, 35, 98),
    passing: clamp(skills.passing + 4, 45, 98),
    dribbling: clamp(skills.dribbling + 5, 45, 98),
    defending: clamp(skills.defending + 3, 35, 98),
    physical: clamp(skills.physical + 3, 45, 98),
  };
}

/**
 * Generates 3 daily Youth Academy candidates with:
 * - 3 distinct positions (picked from GK, DEF, MID, FWD)
 * - distinct skill spreads and traits
 * - ages starting as young as 16 (at least one 16-year-old guaranteed daily)
 */
export function generateDailyYouthCandidates(
  dateKey: string,
  academyLevel: number,
  clubAvgRating: number
): YouthIntakeCandidate[] {
  const allPositions: Position[] = ['GK', 'DEF', 'MID', 'FWD'];
  // Shuffle positions so all 3 daily options have different positions
  const shuffled = [...allPositions].sort(() => Math.random() - 0.5).slice(0, MAX_DAILY_YOUTH_OPTIONS);

  // Base OVR scales smoothly with Academy Facility level + club OVR
  const baseRating = clamp(
    Math.round(clubAvgRating * 0.45 + 31 + academyLevel * 1.15),
    59,
    78
  );

  // Ensure at least one 16-year-old is always in the daily 3 options
  const ages = [16, randInt(16, 18), randInt(16, 19)].sort(() => Math.random() - 0.5);
  const usedNames = new Set<string>();

  return shuffled.map((position, idx) => {
    let name = `${pick(YOUTH_FIRST_NAMES)} ${pick(YOUTH_LAST_NAMES)}`;
    while (usedNames.has(name)) {
      name = `${pick(YOUTH_FIRST_NAMES)} ${pick(YOUTH_LAST_NAMES)}`;
    }
    usedNames.add(name);

    const age = ages[idx];
    const rating = clamp(baseRating + randInt(-3, 4), 58, 82);
    const potential = clamp(rating + randInt(10, 19) + Math.floor(academyLevel / 5), rating + 8, 94);
    const preferredFoot =
      Math.random() < 0.14 ? 'Both' : Math.random() < 0.28 ? 'Left' : 'Right';

    return {
      id: uid(`yopt_${dateKey}`),
      name,
      nationality: pick(YOUTH_NATIONS),
      position,
      age,
      rating,
      potential,
      trait: pick(POSITION_TRAITS[position]),
      preferredFoot,
      skills: generateYouthSkills(position, rating, idx),
      signed: false,
    };
  });
}

export interface NextDailyIntakeSlotInfo {
  slotNumber: 1 | 2 | 3 | 4;
  isFree: boolean;
  isMaxed: boolean;
  priceLabel: string;
  sku: StorePackSku | null;
}

/**
 * Exact daily signing pricing:
 * - 1st daily signing: FREE
 * - 2nd daily signing: €2.99 (academy_intake_slot_2)
 * - 3rd daily signing: €5.99 (academy_intake_slot_3)
 */
export function getNextDailyIntakeSlot(signedCount: number): NextDailyIntakeSlotInfo {
  if (signedCount <= 0) {
    return { slotNumber: 1, isFree: true, isMaxed: false, priceLabel: 'FREE', sku: null };
  }
  if (signedCount === 1) {
    return {
      slotNumber: 2,
      isFree: false,
      isMaxed: false,
      priceLabel: '€2.99',
      sku: 'academy_intake_slot_2',
    };
  }
  if (signedCount === 2) {
    return {
      slotNumber: 3,
      isFree: false,
      isMaxed: false,
      priceLabel: '€5.99',
      sku: 'academy_intake_slot_3',
    };
  }
  return {
    slotNumber: 4,
    isFree: false,
    isMaxed: true,
    priceLabel: 'Daily Limit Reached',
    sku: null,
  };
}

/** Calculate market sell value of an academy graduate (PRODIGY players command a premium). */
export function calculateAcademySellValue(
  rating: number,
  age: number,
  potential: number,
  isProdigy: boolean
): number {
  const baseVal = calculatePlayerValue(rating, age, potential);
  const multiplier = isProdigy ? 1.45 : 1.05;
  return Math.max(450_000, Math.round((baseVal * multiplier) / 50_000) * 50_000);
}

/**
 * Enrolls a daily candidate into the Youth Academy training roster.
 * - Standard trainees train 10 days.
 * - Every now and then (~26% + academy scaling), a signed trainee turns into a PRODIGY
 *   and unlocks Hire or Sell on Day 8 (either immediately upon joining or mid-training!).
 */
export function enrollYouthCandidate(
  candidate: YouthIntakeCandidate,
  academyLevel: number,
  nowMs = Date.now()
): { trainee: AcademyProspect; immediateProdigy: boolean } {
  const prodigyChance = Math.min(0.38, 0.24 + academyLevel * 0.007);
  const hitsProdigy = Math.random() < prodigyChance;
  const immediateProdigy = hitsProdigy && Math.random() < 0.55;
  const delayedBreakthroughDay = hitsProdigy && !immediateProdigy ? randInt(2, 6) : undefined;

  const finalRating = immediateProdigy ? clamp(candidate.rating + 2, 60, 86) : candidate.rating;
  const finalPotential = immediateProdigy
    ? clamp(candidate.potential + randInt(5, 9), finalRating + 12, 95)
    : candidate.potential;
  const finalSkills = immediateProdigy
    ? boostSkillsForProdigy(candidate.skills)
    : candidate.skills;
  const trainingDaysRequired = immediateProdigy ? PRODIGY_TRAINING_DAYS : STANDARD_TRAINING_DAYS;

  const trainee: AcademyProspect = {
    id: uid('acad'),
    name: candidate.name,
    nationality: candidate.nationality,
    position: candidate.position,
    age: Math.max(16, candidate.age),
    rating: finalRating,
    potential: finalPotential,
    progress: 0,
    trait: candidate.trait,
    preferredFoot: candidate.preferredFoot,
    skills: finalSkills,
    enrolledAtMs: nowMs,
    enrolledDateKey: getLocalDateKey(nowMs),
    trainingDaysRequired,
    bonusTrainingDays: 0,
    isProdigy: immediateProdigy,
    prodigyBreakthroughDay: delayedBreakthroughDay,
    prodigyNotified: immediateProdigy,
    sellValue: calculateAcademySellValue(finalRating, candidate.age, finalPotential, immediateProdigy),
  };

  return { trainee, immediateProdigy };
}

/** Normalize legacy AcademyProspect records so old saves seamlessly adopt the 10-day / 8-day PRODIGY system. */
export function normalizeAcademyProspect(
  prospect: AcademyProspect,
  nowMs = Date.now()
): AcademyProspect {
  const isProdigy = Boolean(prospect.isProdigy);
  const trainingDaysRequired =
    prospect.trainingDaysRequired ?? (isProdigy ? PRODIGY_TRAINING_DAYS : STANDARD_TRAINING_DAYS);

  // If legacy prospect has no enrolledAtMs, backdate proportionally from legacy progress (0..100)
  let enrolledAtMs = prospect.enrolledAtMs;
  if (typeof enrolledAtMs !== 'number' || Number.isNaN(enrolledAtMs)) {
    const legacyDaysDone = Math.round(
      (Math.min(100, Math.max(0, prospect.progress ?? 0)) / 100) * trainingDaysRequired
    );
    enrolledAtMs = nowMs - legacyDaysDone * DAY_MS;
  }

  const skills = prospect.skills ?? generateYouthSkills(prospect.position, prospect.rating, 0);
  const sellValue =
    prospect.sellValue ??
    calculateAcademySellValue(prospect.rating, prospect.age, prospect.potential, isProdigy);

  return {
    ...prospect,
    age: Math.max(16, prospect.age),
    preferredFoot: prospect.preferredFoot ?? 'Right',
    skills,
    enrolledAtMs,
    enrolledDateKey: prospect.enrolledDateKey ?? getLocalDateKey(enrolledAtMs),
    trainingDaysRequired,
    bonusTrainingDays: prospect.bonusTrainingDays ?? 0,
    isProdigy,
    sellValue,
  };
}

export interface TraineeProgressInfo {
  daysTrained: number;
  daysRequired: number;
  daysRemaining: number;
  pct: number;
  isReady: boolean;
  isProdigy: boolean;
  effectiveRating: number;
  sellValue: number;
}

export function getTraineeProgress(
  rawProspect: AcademyProspect,
  nowMs = Date.now()
): TraineeProgressInfo {
  const prospect = normalizeAcademyProspect(rawProspect, nowMs);
  const isProdigy = Boolean(prospect.isProdigy);
  const daysRequired = isProdigy ? PRODIGY_TRAINING_DAYS : (prospect.trainingDaysRequired ?? STANDARD_TRAINING_DAYS);
  const elapsedCalendarDays = Math.floor(
    Math.max(0, nowMs - (prospect.enrolledAtMs ?? nowMs)) / DAY_MS
  );
  const totalDays = Math.min(daysRequired, elapsedCalendarDays + (prospect.bonusTrainingDays ?? 0));
  const daysRemaining = Math.max(0, daysRequired - totalDays);
  const isReady = totalDays >= daysRequired;
  const pct = Math.min(100, Math.round((totalDays / Math.max(1, daysRequired)) * 100));

  // Trainees gain up to +3 OVR (+4 if PRODIGY) by graduation day
  const maxTrainingGain = isProdigy ? 4 : 3;
  const ratingGain = Math.floor((totalDays / Math.max(1, daysRequired)) * maxTrainingGain);
  const effectiveRating = Math.min(prospect.potential, prospect.rating + ratingGain);
  const sellValue = calculateAcademySellValue(
    effectiveRating,
    prospect.age,
    prospect.potential,
    isProdigy
  );

  return {
    daysTrained: totalDays,
    daysRequired,
    daysRemaining,
    pct,
    isReady,
    isProdigy,
    effectiveRating,
    sellValue,
  };
}

/**
 * Ensures today's 3 daily Youth Academy candidates exist for the current calendar date
 * and triggers any mid-training PRODIGY breakthroughs once a trainee reaches their breakthrough day.
 */
export function syncYouthAcademyState(
  career: CareerState,
  club: Club,
  nowMs = Date.now()
): {
  changed: boolean;
  dailyYouthIntake: DailyYouthIntakeState;
  academy: AcademyProspect[];
  newProdigies: AcademyProspect[];
} {
  const todayKey = getLocalDateKey(nowMs);
  let changed = false;

  let dailyYouthIntake = career.dailyYouthIntake;
  if (
    !dailyYouthIntake ||
    dailyYouthIntake.dateKey !== todayKey ||
    !Array.isArray(dailyYouthIntake.candidates) ||
    dailyYouthIntake.candidates.length !== MAX_DAILY_YOUTH_OPTIONS
  ) {
    dailyYouthIntake = {
      dateKey: todayKey,
      candidates: generateDailyYouthCandidates(
        todayKey,
        club.facilities.academyLevel,
        getClubAverageRating(club)
      ),
      signedCount: 0,
      unlockedPaidSlots: 0,
    };
    changed = true;
  }

  const newProdigies: AcademyProspect[] = [];
  const academy = career.academy.map((raw) => {
    const normalized = normalizeAcademyProspect(raw, nowMs);
    if (
      raw.enrolledAtMs === undefined ||
      raw.skills === undefined ||
      raw.trainingDaysRequired === undefined
    ) {
      changed = true;
    }

    const progress = getTraineeProgress(normalized, nowMs);

    // Check mid-training PRODIGY breakthrough!
    if (
      !normalized.isProdigy &&
      typeof normalized.prodigyBreakthroughDay === 'number' &&
      progress.daysTrained >= normalized.prodigyBreakthroughDay
    ) {
      const upgradedRating = clamp(normalized.rating + 2, 60, 88);
      const upgradedPot = clamp(normalized.potential + randInt(5, 8), upgradedRating + 12, 95);
      const upgradedSkills = boostSkillsForProdigy(
        normalized.skills ?? generateYouthSkills(normalized.position, upgradedRating, 0)
      );
      const upgraded: AcademyProspect = {
        ...normalized,
        isProdigy: true,
        trainingDaysRequired: PRODIGY_TRAINING_DAYS,
        rating: upgradedRating,
        potential: upgradedPot,
        skills: upgradedSkills,
        prodigyNotified: true,
        sellValue: calculateAcademySellValue(upgradedRating, normalized.age, upgradedPot, true),
      };
      const updatedProg = getTraineeProgress(upgraded, nowMs);
      upgraded.progress = updatedProg.pct;
      newProdigies.push(upgraded);
      changed = true;
      return upgraded;
    }

    if (normalized.progress !== progress.pct) {
      changed = true;
      return {
        ...normalized,
        progress: progress.pct,
        sellValue: progress.sellValue,
      };
    }

    return normalized;
  });

  return { changed, dailyYouthIntake, academy, newProdigies };
}

/** Converts a graduated AcademyProspect into a full senior squad Player. */
export function buildGraduatedSeniorPlayer(
  rawProspect: AcademyProspect,
  nowMs = Date.now()
): Player {
  const prospect = normalizeAcademyProspect(rawProspect, nowMs);
  const progress = getTraineeProgress(prospect, nowMs);
  const finalRating = progress.effectiveRating;
  const isProdigy = progress.isProdigy;

  return {
    id: uid('pl'),
    name: prospect.name,
    nationality: prospect.nationality,
    position: prospect.position,
    age: Math.max(16, prospect.age),
    rating: finalRating,
    potential: prospect.potential,
    xp: 25,
    stamina: 98,
    morale: 94,
    form: isProdigy ? 7.6 : 7.2,
    value: calculatePlayerValue(finalRating, prospect.age, prospect.potential),
    wage: calculatePlayerWage(finalRating),
    goals: 0,
    assists: 0,
    appearances: 0,
    yellowCards: 0,
    isWonderkid: isProdigy,
    injuredMatches: 0,
    sharpness: 3.0,
    preferredFoot: prospect.preferredFoot ?? 'Right',
    skills: prospect.skills ?? generateYouthSkills(prospect.position, finalRating, 0),
  };
}
