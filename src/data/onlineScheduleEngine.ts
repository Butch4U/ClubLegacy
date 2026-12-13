import {
  CareerState,
  Club,
  Fixture,
  SeasonArchiveRecord,
  SeasonStandingsRow,
  SeasonTournamentsState,
  TournamentClubRef,
} from '../types/game';
import { getClubAverageRating, sortLeagueTable } from './clubGenerator';
import { getLocalDateKey } from './liveOpsCatalog';

// =========================================================================
// ONLINE OFFICIAL MATCH TIMING & COMPETITION RULES
// =========================================================================
// - Earliest kickoff: 06:00 (360 minutes from midnight)
// - Latest kickoff:   23:30 (1410 minutes from midnight)
// - Minimum rest between ANY two matches for a team: 5 hours (300 minutes)
// - Maximum official matches per day per team: 2 (e.g., 1 Local League + 1 Cup/Champions)
// - Cup and Champions League matches take place every other day (alternating)
// - Regular time of live online matches: 10 real minutes (600,000 ms), NO fast-forward
export const MIN_KICKOFF_MINUTE = 6 * 60; // 06:00
export const MAX_KICKOFF_MINUTE = 23 * 60 + 30; // 23:30
export const MIN_REST_MINUTES = 5 * 60; // 5 hours rest
export const MAX_OFFICIAL_MATCHES_PER_DAY = 2;
export const ONLINE_MATCH_DURATION_MS = 10 * 60 * 1000; // 10 minutes real time
export const ONLINE_MATCH_TICK_MS = Math.round(ONLINE_MATCH_DURATION_MS / 90); // ~6667 ms per match minute

function hashStr(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export function formatMinuteOfDay(minuteOfDay: number): string {
  const clamped = Math.max(MIN_KICKOFF_MINUTE, Math.min(MAX_KICKOFF_MINUTE, Math.round(minuteOfDay)));
  const hh = Math.floor(clamped / 60);
  const mm = clamped % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function isOfficialOnlineCompetition(comp: Fixture['competition']): boolean {
  return comp === 'League' || comp === 'Champions' || comp === 'Cup';
}

export function isFixtureKickoffReached(
  fixture: Fixture | null | undefined,
  nowMs = Date.now()
): boolean {
  if (!fixture) return false;
  if (!isOfficialOnlineCompetition(fixture.competition)) return true;
  if (!fixture.scheduledKickoffMs) return true;
  return nowMs >= fixture.scheduledKickoffMs;
}

export function formatKickoffCountdown(
  targetMs: number | undefined,
  nowMs = Date.now()
): string {
  if (!targetMs) return '';
  const diffSec = Math.max(0, Math.floor((targetMs - nowMs) / 1000));
  if (diffSec <= 0) return 'LIVE NOW';
  const days = Math.floor(diffSec / 86400);
  const hrs = Math.floor((diffSec % 86400) / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  if (days > 0) return `${days}d ${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m`;
  return `${String(hrs).padStart(2, '0')}h ${String(mins).padStart(2, '0')}m ${String(secs).padStart(2, '0')}s`;
}

export function formatFixtureNextTime(fixture: Fixture, nowMs = Date.now()): string {
  const time = fixture.scheduledTimeLabel ?? '';
  const dayNum = (fixture.scheduledDayIndex ?? Math.max(0, fixture.round - 1)) + 1;
  if (!fixture.scheduledKickoffMs) return `Day ${dayNum}${time ? ` · ${time}` : ''}`;
  const target = new Date(fixture.scheduledKickoffMs);
  const today = new Date(nowMs);
  const isSameDay =
    target.getFullYear() === today.getFullYear() &&
    target.getMonth() === today.getMonth() &&
    target.getDate() === today.getDate();
  const tomorrow = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1);
  const isTomorrow =
    target.getFullYear() === tomorrow.getFullYear() &&
    target.getMonth() === tomorrow.getMonth() &&
    target.getDate() === tomorrow.getDate();
  if (isSameDay) return `Today · ${time}`;
  if (isTomorrow) return `Tomorrow · ${time}`;
  const monthDay = target.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  return `${monthDay} · ${time}`;
}

/**
 * Deterministic, opponent-synchronized randomized kickoff time for a matchup.
 * Both opponents compute the EXACT same time because the pair key is sorted.
 *
 * When a team has 2 official matches on the same day:
 *   - Slot 0 (early official match): randomized in [06:00 .. 18:00] (360..1080)
 *   - Slot 1 (late official match):  randomized in [max(slot0 + 300, 11:00) .. 23:30]
 * Guarantees:
 *   1. Earliest kickoff >= 06:00
 *   2. Latest kickoff <= 23:30
 *   3. Rest gap between any two matches on the same day >= 300 minutes (5 hours)
 *   4. Cross-day rest (23:30 -> 06:00 next day) is 6h 30m >= 5 hours!
 */
export function computePairKickoffMinute(params: {
  season: number;
  dayIndex: number;
  competition: 'League' | 'Champions' | 'Cup';
  homeClubId: string;
  awayClubId: string;
  slotOnDay: 0 | 1;
  earlierMatchMinute?: number;
}): number {
  const { season, dayIndex, competition, homeClubId, awayClubId, slotOnDay, earlierMatchMinute } = params;
  const pairKey = [homeClubId, awayClubId].sort().join('__');
  const seed = hashStr(`cl_ko_s${season}_d${dayIndex}_${competition}_${pairKey}_slot${slotOnDay}`);

  // Pick in clean 5-minute increments (06:00, 06:05, ..., 23:30)
  if (slotOnDay === 0) {
    // Allow full spread up to 18:00 so any second match on the same day still has >= 5h rest before 23:30
    const minSlot = MIN_KICKOFF_MINUTE; // 06:00 (360)
    const maxSlot = 18 * 60; // 18:00 (1080)
    const steps = Math.floor((maxSlot - minSlot) / 5);
    return minSlot + (seed % (steps + 1)) * 5;
  }

  const earliestSecond = Math.max(
    MIN_KICKOFF_MINUTE + MIN_REST_MINUTES,
    (earlierMatchMinute ?? MIN_KICKOFF_MINUTE) + MIN_REST_MINUTES
  );
  const clampedStart = Math.min(MAX_KICKOFF_MINUTE, earliestSecond);
  const steps = Math.max(0, Math.floor((MAX_KICKOFF_MINUTE - clampedStart) / 5));
  return clampedStart + (steps > 0 ? (seed % (steps + 1)) * 5 : 0);
}

/**
 * Computes UTC epoch ms for a season day + minuteOfDay anchored to the career's seasonStartDateKey.
 */
export function computeKickoffEpochMs(
  seasonStartDateKey: string,
  dayIndex: number,
  minuteOfDay: number
): number {
  const [y, m, d] = seasonStartDateKey.split('-').map((v) => Number(v));
  const base = new Date(
    Number.isFinite(y) ? y : new Date().getFullYear(),
    Number.isFinite(m) ? m - 1 : new Date().getMonth(),
    (Number.isFinite(d) ? d : new Date().getDate()) + dayIndex,
    Math.floor(minuteOfDay / 60),
    minuteOfDay % 60,
    0,
    0
  );
  return base.getTime();
}

/**
 * Assigns synchronized, randomized kickoff times (06:00–23:30, >=5h rest, max 2 official matches/day)
 * to all League fixtures in a season.
 * Each league round maps to dayIndex = round - 1 (1 local league match per day).
 */
export function applyOnlineScheduleToLeagueFixtures(
  fixtures: Fixture[],
  season: number,
  seasonStartDateKey = getLocalDateKey()
): Fixture[] {
  return fixtures.map((f) => {
    if (f.competition !== 'League') return f;
    const dayIndex = Math.max(0, f.round - 1);
    const minuteOfDay = computePairKickoffMinute({
      season,
      dayIndex,
      competition: 'League',
      homeClubId: f.homeClubId,
      awayClubId: f.awayClubId,
      slotOnDay: 0,
    });
    return {
      ...f,
      scheduledDayIndex: dayIndex,
      scheduledKickoffMinute: minuteOfDay,
      scheduledTimeLabel: formatMinuteOfDay(minuteOfDay),
      scheduledKickoffMs: computeKickoffEpochMs(seasonStartDateKey, dayIndex, minuteOfDay),
      isOnlineLive: true,
    };
  });
}

// =========================================================================
// CHAMPIONS LEAGUE & NATIONAL CUP ENGINE (EVERY OTHER DAY · REAL RULES)
// =========================================================================
const CONTINENTAL_CHAMPIONS_SEEDS: Omit<TournamentClubRef, 'ovr' | 'isUserClub' | 'group'>[] = [
  { id: 'cl_ext_1', name: 'Real Castilla', shortName: 'RCS', primaryColor: '#FFFFFF', secondaryColor: '#F59E0B' },
  { id: 'cl_ext_2', name: 'FC Bayern Süd', shortName: 'BYS', primaryColor: '#FF2800', secondaryColor: '#FFFFFF' },
  { id: 'cl_ext_3', name: 'Milano Neroazzurri', shortName: 'MLN', primaryColor: '#0088FF', secondaryColor: '#0B1120' },
  { id: 'cl_ext_4', name: 'Paris Étoile', shortName: 'PRS', primaryColor: '#1D4ED8', secondaryColor: '#FF2800' },
  { id: 'cl_ext_5', name: 'Northgate City', shortName: 'NGC', primaryColor: '#0088FF', secondaryColor: '#FFFFFF' },
  { id: 'cl_ext_6', name: 'Ajax Noord', shortName: 'AJX', primaryColor: '#DC2626', secondaryColor: '#FFFFFF' },
  { id: 'cl_ext_7', name: 'Lisboa Águias', shortName: 'LSB', primaryColor: '#E11D48', secondaryColor: '#FFFFFF' },
  { id: 'cl_ext_8', name: 'Stockholm Crown', shortName: 'STK', primaryColor: '#F59E0B', secondaryColor: '#0B1120' },
];

const CUP_CHALLENGER_SEEDS: Omit<TournamentClubRef, 'ovr' | 'isUserClub'>[] = [
  { id: 'cup_ext_1', name: 'Harbor Rovers', shortName: 'HRV', primaryColor: '#0284C7', secondaryColor: '#FFFFFF' },
  { id: 'cup_ext_2', name: 'Valiant Rangers', shortName: 'VLR', primaryColor: '#10B981', secondaryColor: '#0B1120' },
  { id: 'cup_ext_3', name: 'Metro Athletic', shortName: 'MTR', primaryColor: '#7C3AED', secondaryColor: '#FFFFFF' },
  { id: 'cup_ext_4', name: 'Nordic Strikers', shortName: 'NDS', primaryColor: '#F97316', secondaryColor: '#0B1120' },
];

function lookupClubLeagueKickoffOnDay(
  leagueFixtures: Fixture[],
  dayIndex: number,
  clubAId: string,
  clubBId: string
): number {
  let latestEarlier = MIN_KICKOFF_MINUTE;
  for (const lf of leagueFixtures) {
    if ((lf.scheduledDayIndex ?? lf.round - 1) !== dayIndex) continue;
    if (
      lf.homeClubId === clubAId ||
      lf.awayClubId === clubAId ||
      lf.homeClubId === clubBId ||
      lf.awayClubId === clubBId
    ) {
      latestEarlier = Math.max(latestEarlier, lf.scheduledKickoffMinute ?? MIN_KICKOFF_MINUTE);
    }
  }
  return latestEarlier;
}

/**
 * Generates real-rules Champions League (2 groups of 4 -> Semi-Finals -> Final, played every other day on EVEN days)
 * and National Cup (16-team knockout bracket -> R16, QF, SF, Final, played every other day on ODD days).
 *
 * Qualification Rules:
 * - Season 1: User enters opening Champions League & National Cup (all leagues online & active on registration).
 * - Season 2+: Finishing Top 4 (#1–#4) in Local League qualifies for Champions League; all league clubs enter National Cup (Top 6 seeded).
 */
export function buildSeasonTournaments(params: {
  season: number;
  clubs: Club[];
  userClubId: string;
  leagueFixtures: Fixture[];
  seasonStartDateKey: string;
  qualifiedForChampions: boolean;
}): SeasonTournamentsState {
  const { season, clubs, userClubId, leagueFixtures, seasonStartDateKey, qualifiedForChampions } = params;
  const userClub = clubs.find((c) => c.id === userClubId) ?? clubs[0];
  const baseOvr = Math.round(getClubAverageRating(userClub));

  // ---- 1. CHAMPIONS LEAGUE (8 clubs: Group A & Group B · 6 group matchdays + SF + Final on EVEN days) ----
  const domesticSorted = [...clubs].sort((a, b) => getClubAverageRating(b) - getClubAverageRating(a));
  const usedClNames = new Set<string>();
  const championsClubs: TournamentClubRef[] = [];

  const addClClub = (ref: TournamentClubRef) => {
    if (usedClNames.has(ref.name.toLowerCase())) return;
    usedClNames.add(ref.name.toLowerCase());
    championsClubs.push(ref);
  };

  if (qualifiedForChampions) {
    addClClub({
      id: userClub.id,
      name: userClub.name,
      shortName: userClub.shortName,
      primaryColor: userClub.crest.primaryColor,
      secondaryColor: userClub.crest.secondaryColor,
      ovr: baseOvr,
      isUserClub: true,
      group: 'A',
    });
  }

  for (const dom of domesticSorted) {
    if (championsClubs.length >= 4) break;
    if (dom.id === userClub.id) continue;
    addClClub({
      id: dom.id,
      name: dom.name,
      shortName: dom.shortName,
      primaryColor: dom.crest.primaryColor,
      secondaryColor: dom.crest.secondaryColor,
      ovr: Math.round(getClubAverageRating(dom)),
      isUserClub: false,
      group: championsClubs.length % 2 === 0 ? 'A' : 'B',
    });
  }

  for (let i = 0; i < CONTINENTAL_CHAMPIONS_SEEDS.length && championsClubs.length < 8; i++) {
    const seed = CONTINENTAL_CHAMPIONS_SEEDS[i];
    const delta = ((hashStr(`cl_ovr_${season}_${seed.id}`) % 9) - 4);
    addClClub({
      ...seed,
      ovr: Math.max(62, Math.min(94, baseOvr + delta)),
      isUserClub: false,
      group: championsClubs.filter((c) => c.group === 'A').length < 4 ? 'A' : 'B',
    });
  }

  const groupA = championsClubs.filter((c) => c.group === 'A');
  const groupB = championsClubs.filter((c) => c.group === 'B');

  // Double round-robin per 4-team group = 6 matchdays -> scheduled on EVEN days: 0, 2, 4, 6, 8, 10
  const groupPairings: [number, number][][] = [
    [[0, 1], [2, 3]],
    [[0, 2], [1, 3]],
    [[0, 3], [1, 2]],
    [[1, 0], [3, 2]],
    [[2, 0], [3, 1]],
    [[3, 0], [2, 1]],
  ];

  const championsFixtures: Fixture[] = [];
  groupPairings.forEach((pairs, mdIdx) => {
    const dayIndex = mdIdx * 2; // Every other day (0, 2, 4, 6, 8, 10)
    const roundNum = mdIdx + 1;

    const pushGroupMatch = (groupList: TournamentClubRef[], grpLabel: 'A' | 'B', aIdx: number, bIdx: number) => {
      const home = groupList[aIdx];
      const away = groupList[bIdx];
      if (!home || !away) return;
      const earlierMin = lookupClubLeagueKickoffOnDay(leagueFixtures, dayIndex, home.id, away.id);
      const koMin = computePairKickoffMinute({
        season,
        dayIndex,
        competition: 'Champions',
        homeClubId: home.id,
        awayClubId: away.id,
        slotOnDay: 1,
        earlierMatchMinute: earlierMin,
      });
      championsFixtures.push({
        id: `cl_s${season}_g${grpLabel}_r${roundNum}_${home.id}_${away.id}`,
        round: roundNum,
        homeClubId: home.id,
        awayClubId: away.id,
        competition: 'Champions',
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        events: [],
        scheduledDayIndex: dayIndex,
        scheduledKickoffMinute: koMin,
        scheduledTimeLabel: formatMinuteOfDay(koMin),
        scheduledKickoffMs: computeKickoffEpochMs(seasonStartDateKey, dayIndex, koMin),
        stageLabel: `Group ${grpLabel} · MD ${roundNum}`,
        isOnlineLive: true,
      });
    };

    pairs.forEach(([a, b]) => {
      pushGroupMatch(groupA, 'A', a, b);
      pushGroupMatch(groupB, 'B', a, b);
    });
  });

  // ---- 2. NATIONAL CUP (16 clubs -> R16 Day 1, QF Day 5, SF Day 9, Final Day 15 — ODD days, every other day cadence!) ----
  const cupClubs: TournamentClubRef[] = clubs.map((c) => ({
    id: c.id,
    name: c.name,
    shortName: c.shortName,
    primaryColor: c.crest.primaryColor,
    secondaryColor: c.crest.secondaryColor,
    ovr: Math.round(getClubAverageRating(c)),
    isUserClub: c.id === userClubId,
  }));
  for (let i = 0; i < CUP_CHALLENGER_SEEDS.length && cupClubs.length < 16; i++) {
    const seed = CUP_CHALLENGER_SEEDS[i];
    cupClubs.push({
      ...seed,
      ovr: Math.max(60, Math.min(90, baseOvr - 2 + (i % 4))),
      isUserClub: false,
    });
  }

  // Deterministic Round of 16 bracket (Day 1 = odd day, separated from Champions Day 0 & Day 2)
  const cupFixtures: Fixture[] = [];
  const r16Day = 1;
  for (let i = 0; i < 8; i++) {
    const home = cupClubs[i];
    const away = cupClubs[15 - i];
    if (!home || !away) continue;
    const earlierMin = lookupClubLeagueKickoffOnDay(leagueFixtures, r16Day, home.id, away.id);
    const koMin = computePairKickoffMinute({
      season,
      dayIndex: r16Day,
      competition: 'Cup',
      homeClubId: home.id,
      awayClubId: away.id,
      slotOnDay: 1,
      earlierMatchMinute: earlierMin,
    });
    cupFixtures.push({
      id: `cup_s${season}_r16_${i + 1}_${home.id}_${away.id}`,
      round: 1,
      homeClubId: home.id,
      awayClubId: away.id,
      competition: 'Cup',
      played: false,
      homeGoals: 0,
      awayGoals: 0,
      events: [],
      scheduledDayIndex: r16Day,
      scheduledKickoffMinute: koMin,
      scheduledTimeLabel: formatMinuteOfDay(koMin),
      scheduledKickoffMs: computeKickoffEpochMs(seasonStartDateKey, r16Day, koMin),
      stageLabel: 'Round of 16',
      isOnlineLive: true,
    });
  }

  return {
    season,
    userInChampions: qualifiedForChampions,
    userInCup: true,
    championsClubs,
    championsFixtures,
    cupClubs,
    cupFixtures,
  };
}

export interface GroupTableRow {
  club: TournamentClubRef;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
}

export function computeChampionsGroupTable(
  clubs: TournamentClubRef[],
  fixtures: Fixture[],
  group: 'A' | 'B'
): GroupTableRow[] {
  const members = clubs.filter((c) => c.group === group);
  const map = new Map<string, GroupTableRow>();
  members.forEach((club) => {
    map.set(club.id, {
      club,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      points: 0,
    });
  });

  fixtures
    .filter((f) => f.played && f.stageLabel?.startsWith(`Group ${group}`))
    .forEach((f) => {
      const h = map.get(f.homeClubId);
      const a = map.get(f.awayClubId);
      if (!h || !a) return;
      h.played += 1;
      a.played += 1;
      h.goalsFor += f.homeGoals;
      h.goalsAgainst += f.awayGoals;
      a.goalsFor += f.awayGoals;
      a.goalsAgainst += f.homeGoals;
      if (f.homeGoals > f.awayGoals) {
        h.won += 1;
        h.points += 3;
        a.lost += 1;
      } else if (f.homeGoals < f.awayGoals) {
        a.won += 1;
        a.points += 3;
        h.lost += 1;
      } else {
        h.drawn += 1;
        a.drawn += 1;
        h.points += 1;
        a.points += 1;
      }
    });

  return Array.from(map.values()).sort(
    (x, y) =>
      y.points - x.points ||
      y.goalsFor - y.goalsAgainst - (x.goalsFor - x.goalsAgainst) ||
      y.goalsFor - x.goalsFor ||
      y.club.ovr - x.club.ovr
  );
}

function simulateAiScore(homeOvr: number, awayOvr: number, seedStr: string, knockoutNoDraw: boolean): [number, number] {
  const h = hashStr(seedStr);
  const r1 = ((h % 1000) / 1000);
  const r2 = (((h >> 10) % 1000) / 1000);
  const diff = homeOvr + 1.5 - awayOvr;
  let hg = Math.max(0, Math.round(r1 * 2.6 + (diff > 0 ? diff * 0.09 : 0)));
  let ag = Math.max(0, Math.round(r2 * 2.2 + (diff < 0 ? -diff * 0.09 : 0)));
  if (knockoutNoDraw && hg === ag) {
    if (r1 >= r2) hg += 1;
    else ag += 1;
  }
  return [hg, ag];
}

/**
 * Advances non-user Cup and Champions League matches up through the current season day
 * (and generates subsequent knockout rounds: Cup QF/SF/Final and CL Semi-Finals/Final)
 * so both tables and brackets dynamically evolve as the season moves on!
 */
export function advanceTournamentsWithSeasonDay(params: {
  tournaments: SeasonTournamentsState;
  currentDayIndex: number;
  userClubId: string;
  leagueFixtures: Fixture[];
  seasonStartDateKey: string;
}): SeasonTournamentsState {
  const { tournaments, currentDayIndex, userClubId, leagueFixtures, seasonStartDateKey } = params;
  const clOvrMap = new Map(tournaments.championsClubs.map((c) => [c.id, c.ovr]));
  const cupOvrMap = new Map(tournaments.cupClubs.map((c) => [c.id, c.ovr]));

  // 1. Simulate due non-user Champions League matches
  let clFixtures = tournaments.championsFixtures.map((f) => {
    if (f.played) return f;
    const isUserInMatch = f.homeClubId === userClubId || f.awayClubId === userClubId;
    const due = (f.scheduledDayIndex ?? 0) < currentDayIndex;
    if (!due || isUserInMatch) return f;
    const isKnockout = !f.stageLabel?.startsWith('Group');
    const [hg, ag] = simulateAiScore(
      clOvrMap.get(f.homeClubId) ?? 74,
      clOvrMap.get(f.awayClubId) ?? 74,
      `${f.id}_res`,
      isKnockout
    );
    return { ...f, played: true, homeGoals: hg, awayGoals: ag };
  });

  // Generate CL Semi-Finals (Day 14) once all 24 Group Stage matches are played
  const allGroupPlayed = clFixtures
    .filter((f) => f.stageLabel?.startsWith('Group'))
    .every((f) => f.played);
  const hasClSf = clFixtures.some((f) => f.stageLabel === 'Semi-Final');
  if (allGroupPlayed && !hasClSf) {
    const grpA = computeChampionsGroupTable(tournaments.championsClubs, clFixtures, 'A');
    const grpB = computeChampionsGroupTable(tournaments.championsClubs, clFixtures, 'B');
    const sfPairs: [TournamentClubRef | undefined, TournamentClubRef | undefined][] = [
      [grpA[0]?.club, grpB[1]?.club],
      [grpB[0]?.club, grpA[1]?.club],
    ];
    const sfDay = 14;
    sfPairs.forEach(([home, away], idx) => {
      if (!home || !away) return;
      const earlierMin = lookupClubLeagueKickoffOnDay(leagueFixtures, sfDay, home.id, away.id);
      const koMin = computePairKickoffMinute({
        season: tournaments.season,
        dayIndex: sfDay,
        competition: 'Champions',
        homeClubId: home.id,
        awayClubId: away.id,
        slotOnDay: 1,
        earlierMatchMinute: earlierMin,
      });
      clFixtures = [
        ...clFixtures,
        {
          id: `cl_s${tournaments.season}_sf_${idx + 1}_${home.id}_${away.id}`,
          round: 7,
          homeClubId: home.id,
          awayClubId: away.id,
          competition: 'Champions',
          played: false,
          homeGoals: 0,
          awayGoals: 0,
          events: [],
          scheduledDayIndex: sfDay,
          scheduledKickoffMinute: koMin,
          scheduledTimeLabel: formatMinuteOfDay(koMin),
          scheduledKickoffMs: computeKickoffEpochMs(seasonStartDateKey, sfDay, koMin),
          stageLabel: 'Semi-Final',
          isOnlineLive: true,
        },
      ];
    });
  }

  // Generate CL Final (Day 18) once Semi-Finals are played
  const sfMatches = clFixtures.filter((f) => f.stageLabel === 'Semi-Final');
  const hasClFinal = clFixtures.some((f) => f.stageLabel === 'Final');
  if (sfMatches.length === 2 && sfMatches.every((f) => f.played) && !hasClFinal) {
    const w1 = sfMatches[0].homeGoals >= sfMatches[0].awayGoals ? sfMatches[0].homeClubId : sfMatches[0].awayClubId;
    const w2 = sfMatches[1].homeGoals >= sfMatches[1].awayGoals ? sfMatches[1].homeClubId : sfMatches[1].awayClubId;
    const finalDay = 18;
    const earlierMin = lookupClubLeagueKickoffOnDay(leagueFixtures, finalDay, w1, w2);
    const koMin = computePairKickoffMinute({
      season: tournaments.season,
      dayIndex: finalDay,
      competition: 'Champions',
      homeClubId: w1,
      awayClubId: w2,
      slotOnDay: 1,
      earlierMatchMinute: earlierMin,
    });
    clFixtures = [
      ...clFixtures,
      {
        id: `cl_s${tournaments.season}_final_${w1}_${w2}`,
        round: 8,
        homeClubId: w1,
        awayClubId: w2,
        competition: 'Champions',
        played: false,
        homeGoals: 0,
        awayGoals: 0,
        events: [],
        scheduledDayIndex: finalDay,
        scheduledKickoffMinute: koMin,
        scheduledTimeLabel: formatMinuteOfDay(koMin),
        scheduledKickoffMs: computeKickoffEpochMs(seasonStartDateKey, finalDay, koMin),
        stageLabel: 'Final',
        isOnlineLive: true,
      },
    ];
  }

  let championsWinnerName = tournaments.championsWinnerName;
  const clFinal = clFixtures.find((f) => f.stageLabel === 'Final' && f.played);
  if (clFinal) {
    const winId = clFinal.homeGoals >= clFinal.awayGoals ? clFinal.homeClubId : clFinal.awayClubId;
    championsWinnerName = tournaments.championsClubs.find((c) => c.id === winId)?.name;
  }

  // 2. Simulate due non-user Cup matches & generate next knockout stages (QF Day 5, SF Day 9, Final Day 15)
  let cupFixtures = tournaments.cupFixtures.map((f) => {
    if (f.played) return f;
    const isUserInMatch = f.homeClubId === userClubId || f.awayClubId === userClubId;
    const due = (f.scheduledDayIndex ?? 0) < currentDayIndex;
    if (!due || isUserInMatch) return f;
    const [hg, ag] = simulateAiScore(
      cupOvrMap.get(f.homeClubId) ?? 72,
      cupOvrMap.get(f.awayClubId) ?? 72,
      `${f.id}_res`,
      true
    );
    return { ...f, played: true, homeGoals: hg, awayGoals: ag };
  });

  const stageSpecs: {
    prevStage: string;
    nextStage: string;
    roundNum: number;
    dayIndex: number;
    expectedPrevCount: number;
  }[] = [
    { prevStage: 'Round of 16', nextStage: 'Quarter-Final', roundNum: 2, dayIndex: 5, expectedPrevCount: 8 },
    { prevStage: 'Quarter-Final', nextStage: 'Semi-Final', roundNum: 3, dayIndex: 9, expectedPrevCount: 4 },
    { prevStage: 'Semi-Final', nextStage: 'Final', roundNum: 4, dayIndex: 15, expectedPrevCount: 2 },
  ];

  for (const spec of stageSpecs) {
    const prevMatches = cupFixtures.filter((f) => f.stageLabel === spec.prevStage);
    const hasNext = cupFixtures.some((f) => f.stageLabel === spec.nextStage);
    if (prevMatches.length === spec.expectedPrevCount && prevMatches.every((f) => f.played) && !hasNext) {
      const winners = prevMatches.map((m) => (m.homeGoals >= m.awayGoals ? m.homeClubId : m.awayClubId));
      for (let i = 0; i < winners.length; i += 2) {
        const homeId = winners[i];
        const awayId = winners[i + 1];
        if (!homeId || !awayId) continue;
        const earlierMin = lookupClubLeagueKickoffOnDay(leagueFixtures, spec.dayIndex, homeId, awayId);
        const koMin = computePairKickoffMinute({
          season: tournaments.season,
          dayIndex: spec.dayIndex,
          competition: 'Cup',
          homeClubId: homeId,
          awayClubId: awayId,
          slotOnDay: 1,
          earlierMatchMinute: earlierMin,
        });
        cupFixtures = [
          ...cupFixtures,
          {
            id: `cup_s${tournaments.season}_r${spec.roundNum}_${i / 2 + 1}_${homeId}_${awayId}`,
            round: spec.roundNum,
            homeClubId: homeId,
            awayClubId: awayId,
            competition: 'Cup',
            played: false,
            homeGoals: 0,
            awayGoals: 0,
            events: [],
            scheduledDayIndex: spec.dayIndex,
            scheduledKickoffMinute: koMin,
            scheduledTimeLabel: formatMinuteOfDay(koMin),
            scheduledKickoffMs: computeKickoffEpochMs(seasonStartDateKey, spec.dayIndex, koMin),
            stageLabel: spec.nextStage,
            isOnlineLive: true,
          },
        ];
      }
    }
  }

  let cupWinnerName = tournaments.cupWinnerName;
  const cupFinal = cupFixtures.find((f) => f.stageLabel === 'Final' && f.played);
  if (cupFinal) {
    const winId = cupFinal.homeGoals >= cupFinal.awayGoals ? cupFinal.homeClubId : cupFinal.awayClubId;
    cupWinnerName = tournaments.cupClubs.find((c) => c.id === winId)?.name;
  }

  return {
    ...tournaments,
    championsFixtures: clFixtures,
    cupFixtures,
    championsWinnerName,
    cupWinnerName,
  };
}

/**
 * Archives the finished season's full Local League table + Cup/Champions League winners
 * so players can view ALL seasons' Local League match tables and an All-Time table!
 */
export function buildSeasonArchiveRecord(career: CareerState): SeasonArchiveRecord {
  const sorted = sortLeagueTable(career.clubs);
  const userPos = Math.max(1, sorted.findIndex((c) => c.id === career.userClubId) + 1);
  const standings: SeasonStandingsRow[] = sorted.map((c) => ({
    clubId: c.id,
    clubName: c.name,
    shortName: c.shortName,
    primaryColor: c.crest.primaryColor,
    secondaryColor: c.crest.secondaryColor,
    isUserClub: c.id === career.userClubId,
    ovr: Math.round(getClubAverageRating(c)),
    played: c.played,
    won: c.won,
    drawn: c.drawn,
    lost: c.lost,
    goalsFor: c.goalsFor,
    goalsAgainst: c.goalsAgainst,
    points: c.points,
  }));

  return {
    season: career.season,
    monthLabel: career.monthLabel ?? `Season ${career.season}`,
    leagueName: career.leagueName ?? 'Local Premier Division',
    divisionTier: career.divisionTier ?? 1,
    userPosition: userPos,
    qualifiedForChampions: userPos <= 4,
    qualifiedForCup: true,
    championClubName: sorted[0]?.name ?? 'Unknown',
    cupWinnerName: career.tournaments?.cupWinnerName,
    championsWinnerName: career.tournaments?.championsWinnerName,
    standings,
  };
}

/**
 * Aggregates All-Time Local League table across all archived seasons + the live current season.
 */
export function buildAllSeasonsAggregateTable(career: CareerState): SeasonStandingsRow[] {
  const map = new Map<string, SeasonStandingsRow>();
  const mergeRow = (row: SeasonStandingsRow) => {
    const key = row.isUserClub ? '__user_club__' : row.clubName.toLowerCase();
    const prev = map.get(key);
    if (!prev) {
      map.set(key, { ...row });
    } else {
      prev.ovr = row.ovr;
      prev.played += row.played;
      prev.won += row.won;
      prev.drawn += row.drawn;
      prev.lost += row.lost;
      prev.goalsFor += row.goalsFor;
      prev.goalsAgainst += row.goalsAgainst;
      prev.points += row.points;
    }
  };

  (career.seasonHistory ?? []).forEach((s) => s.standings.forEach(mergeRow));
  sortLeagueTable(career.clubs).forEach((c) =>
    mergeRow({
      clubId: c.id,
      clubName: c.name,
      shortName: c.shortName,
      primaryColor: c.crest.primaryColor,
      secondaryColor: c.crest.secondaryColor,
      isUserClub: c.id === career.userClubId,
      ovr: Math.round(getClubAverageRating(c)),
      played: c.played,
      won: c.won,
      drawn: c.drawn,
      lost: c.lost,
      goalsFor: c.goalsFor,
      goalsAgainst: c.goalsAgainst,
      points: c.points,
    })
  );

  return Array.from(map.values()).sort(
    (a, b) =>
      b.points - a.points ||
      b.goalsFor - b.goalsAgainst - (a.goalsFor - a.goalsAgainst) ||
      b.goalsFor - a.goalsFor
  );
}

export function getNextUpcomingOfficialFixtures(career: CareerState): Fixture[] {
  const uid = career.userClubId;
  const league = career.fixtures.filter(
    (f) => !f.played && f.competition === 'League' && (f.homeClubId === uid || f.awayClubId === uid)
  );
  const champs = (career.tournaments?.championsFixtures ?? []).filter(
    (f) => !f.played && (f.homeClubId === uid || f.awayClubId === uid)
  );
  const cup = (career.tournaments?.cupFixtures ?? []).filter(
    (f) => !f.played && (f.homeClubId === uid || f.awayClubId === uid)
  );
  return [...league, ...champs, ...cup].sort(
    (a, b) =>
      (a.scheduledDayIndex ?? a.round - 1) - (b.scheduledDayIndex ?? b.round - 1) ||
      (a.scheduledKickoffMinute ?? 600) - (b.scheduledKickoffMinute ?? 600)
  );
}

export interface OnlineTournamentPeerInput {
  uid: string;
  managerName: string;
  clubName: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  clubOvr: number;
}

export interface OnlineTournamentMatchInput {
  homeUid: string;
  awayUid: string;
  homeGoals: number;
  awayGoals: number;
  round: number;
}

/**
 * Merges real Firestore online managers and their live synced results into the season's
 * Online Champions League and Online National Cup brackets without breaking fixture IDs.
 * Returns null if nothing changed (prevents unnecessary React state updates / Firestore writes).
 */
export function mergeOnlinePeersIntoTournaments(params: {
  tournaments: SeasonTournamentsState;
  currentUserUid: string;
  championsPeers: OnlineTournamentPeerInput[];
  cupPeers: OnlineTournamentPeerInput[];
  championsMatches: OnlineTournamentMatchInput[];
  cupMatches: OnlineTournamentMatchInput[];
}): SeasonTournamentsState | null {
  const {
    tournaments,
    currentUserUid,
    championsPeers,
    cupPeers,
    championsMatches,
    cupMatches,
  } = params;

  let changed = false;

  const hydrateClubs = (
    clubs: TournamentClubRef[],
    peers: OnlineTournamentPeerInput[]
  ): TournamentClubRef[] => {
    const otherPeers = peers.filter((p) => p.uid !== currentUserUid);
    if (otherPeers.length === 0) return clubs;

    // Keep peers already assigned to a slot pinned to that same slot
    const assignedUids = new Set<string>();
    clubs.forEach((c) => {
      if (c.onlineUid && otherPeers.some((p) => p.uid === c.onlineUid)) {
        assignedUids.add(c.onlineUid);
      }
    });
    const unassignedPeers = otherPeers.filter((p) => !assignedUids.has(p.uid));
    let nextPeerIdx = 0;

    return clubs.map((club) => {
      if (club.isUserClub) {
        if (club.onlineUid !== currentUserUid) {
          changed = true;
          return { ...club, onlineUid: currentUserUid };
        }
        return club;
      }

      // Refresh existing online peer slot
      if (club.onlineUid) {
        const matched = otherPeers.find((p) => p.uid === club.onlineUid);
        if (matched) {
          if (
            club.name !== matched.clubName ||
            club.shortName !== matched.shortName ||
            club.primaryColor !== matched.primaryColor ||
            club.secondaryColor !== matched.secondaryColor ||
            club.ovr !== matched.clubOvr ||
            club.managerName !== matched.managerName
          ) {
            changed = true;
            return {
              ...club,
              name: matched.clubName,
              shortName: matched.shortName,
              primaryColor: matched.primaryColor,
              secondaryColor: matched.secondaryColor,
              ovr: matched.clubOvr,
              managerName: matched.managerName,
            };
          }
          return club;
        }
      }

      // Bind an unassigned real online peer into this tournament slot
      if (nextPeerIdx < unassignedPeers.length) {
        const peer = unassignedPeers[nextPeerIdx++];
        changed = true;
        return {
          ...club,
          name: peer.clubName,
          shortName: peer.shortName,
          primaryColor: peer.primaryColor,
          secondaryColor: peer.secondaryColor,
          ovr: peer.clubOvr,
          onlineUid: peer.uid,
          managerName: peer.managerName,
        };
      }
      return club;
    });
  };

  const applyOnlineResults = (
    fixtures: Fixture[],
    clubs: TournamentClubRef[],
    matches: OnlineTournamentMatchInput[]
  ): Fixture[] => {
    if (matches.length === 0) return fixtures;
    const uidByClubId = new Map<string, string>();
    clubs.forEach((c) => {
      if (c.onlineUid) uidByClubId.set(c.id, c.onlineUid);
    });

    return fixtures.map((fx) => {
      if (fx.played) return fx;
      const homeUid = uidByClubId.get(fx.homeClubId);
      const awayUid = uidByClubId.get(fx.awayClubId);
      if (!homeUid || !awayUid) return fx;

      const found = matches.find(
        (m) =>
          m.round === fx.round &&
          ((m.homeUid === homeUid && m.awayUid === awayUid) ||
            (m.homeUid === awayUid && m.awayUid === homeUid))
      );
      if (!found) return fx;

      const sameOrder = found.homeUid === homeUid;
      changed = true;
      return {
        ...fx,
        played: true,
        homeGoals: sameOrder ? found.homeGoals : found.awayGoals,
        awayGoals: sameOrder ? found.awayGoals : found.homeGoals,
      };
    });
  };

  const nextClClubs = hydrateClubs(tournaments.championsClubs, championsPeers);
  const nextCupClubs = hydrateClubs(tournaments.cupClubs, cupPeers);
  const nextClFixtures = applyOnlineResults(
    tournaments.championsFixtures,
    nextClClubs,
    championsMatches
  );
  const nextCupFixtures = applyOnlineResults(
    tournaments.cupFixtures,
    nextCupClubs,
    cupMatches
  );

  if (!changed) return null;

  return {
    ...tournaments,
    championsClubs: nextClClubs,
    cupClubs: nextCupClubs,
    championsFixtures: nextClFixtures,
    cupFixtures: nextCupFixtures,
  };
}

export function computeUserTournamentStats(
  tournaments: SeasonTournamentsState | undefined,
  userClubId: string,
  competition: 'Champions' | 'Cup'
): {
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
} {
  const list =
    competition === 'Champions'
      ? tournaments?.championsFixtures ?? []
      : tournaments?.cupFixtures ?? [];
  let played = 0;
  let won = 0;
  let drawn = 0;
  let lost = 0;
  let goalsFor = 0;
  let goalsAgainst = 0;

  for (const fx of list) {
    if (!fx.played) continue;
    if (fx.homeClubId !== userClubId && fx.awayClubId !== userClubId) continue;
    const isHome = fx.homeClubId === userClubId;
    const gf = isHome ? fx.homeGoals : fx.awayGoals;
    const ga = isHome ? fx.awayGoals : fx.homeGoals;
    played += 1;
    goalsFor += gf;
    goalsAgainst += ga;
    if (gf > ga) won += 1;
    else if (gf === ga) drawn += 1;
    else lost += 1;
  }

  return {
    played,
    won,
    drawn,
    lost,
    goalsFor,
    goalsAgainst,
    points: won * 3 + drawn,
  };
}
