import { User } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import { autoPickLineup, generatePlayer, getClubAverageRating, uid } from '../data/clubGenerator';
import { createDefaultClubKits } from '../data/kitCatalog';
import { getRegionalZone } from '../data/liveOpsCatalog';
import { Club, Formation, OnlineLeagueKey, Player, Position, RegionalZoneId } from '../types/game';

const LEAGUE_SHORT_CODE: Record<OnlineLeagueKey, { code: string; title: string }> = {
  premier_league: { code: 'epl', title: 'Premier League' },
  la_liga: { code: 'laliga', title: 'La Liga' },
  premium_league: { code: 'prem', title: 'Premium League' },
  serie_elite: { code: 'serie', title: 'Serie Elite' },
  bundesliga_pro: { code: 'bundes', title: 'Bundesliga Pro' },
  ligue_royale: { code: 'ligue', title: 'Ligue Royale' },
};

export interface OnlineDivisionMeta {
  divisionId: string;
  monthKey: string;
  regionId: RegionalZoneId;
  onlineLeagueKey: OnlineLeagueKey;
  pool: 'standard' | 'pro';
  skillBracketId: string;
  ovrMin: number;
  ovrMax: number;
  title: string;
}

export interface OnlineDivisionEntry {
  uid: string;
  divisionId: string;
  managerName: string;
  clubName: string;
  shortName: string;
  primaryColor: string;
  secondaryColor: string;
  formation: Formation;
  clubOvr: number;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
  regionId: RegionalZoneId;
  updatedAtMs: number;
}

export interface OnlineMatchRecord {
  id: string;
  divisionId: string;
  recordedByUid: string;
  homeUid: string;
  homeClubName: string;
  awayUid: string;
  awayClubName: string;
  homeGoals: number;
  awayGoals: number;
  round: number;
  createdAtMs: number;
}

const VALID_FORMATIONS: Formation[] = ['4-3-3', '4-4-2', '4-2-3-1', '3-5-2', '5-3-2'];

export function computeOnlineDivisionMeta(
  regionId: RegionalZoneId,
  clubOvr: number,
  nowMs = Date.now(),
  options?: {
    onlineLeagueKey?: OnlineLeagueKey;
    pool?: 'standard' | 'pro';
    skillBracketId?: string;
  }
): OnlineDivisionMeta {
  const d = new Date(nowMs);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const monthKey = `${year}-${month}`;

  // Strict 10-OVR bands so max difference inside a division is <= 10 OVR
  const clampedOvr = Math.max(50, Math.min(99, Math.round(clubOvr)));
  const bandFloor = Math.max(50, Math.min(90, Math.floor(clampedOvr / 10) * 10));
  const ovrMin = bandFloor;
  const ovrMax = Math.min(100, bandFloor + 10);

  const onlineLeagueKey: OnlineLeagueKey = options?.onlineLeagueKey ?? 'premier_league';
  const leagueMeta = LEAGUE_SHORT_CODE[onlineLeagueKey] ?? LEAGUE_SHORT_CODE.premier_league;
  const pool: 'standard' | 'pro' = options?.pool ?? 'standard';
  const poolCode = pool === 'standard' ? 'std' : 'pro';
  const skillBracketId = (options?.skillBracketId ?? 'sk2').replace(/[^a-z0-9]/gi, '').slice(0, 6) || 'sk2';

  const zone = getRegionalZone(regionId);
  const divisionId = `${year}_${month}_${regionId}_${leagueMeta.code}_${poolCode}_${skillBracketId}_o${ovrMin}`;
  const title = `${leagueMeta.title} · ${zone.serverCode} · OVR ${ovrMin}–${ovrMax} (${pool === 'standard' ? 'Standard' : 'VIP'} Pool)`;

  return {
    divisionId,
    monthKey,
    regionId,
    onlineLeagueKey,
    pool,
    skillBracketId,
    ovrMin,
    ovrMax,
    title: title.slice(0, 100),
  };
}

function sanitizeColor(hex: string | undefined, fallback: string): string {
  if (typeof hex === 'string' && hex.length >= 4 && hex.length <= 12) {
    return hex;
  }
  return fallback;
}

function sanitizeShortName(shortName: string | undefined, clubName: string): string {
  const clean = (shortName || clubName || 'CLB').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  return (clean + 'FC').slice(0, 3);
}

function sanitizeFormation(f: Formation | undefined): Formation {
  return f && VALID_FORMATIONS.includes(f) ? f : '4-3-3';
}

export function computeOnlineChampionsMeta(
  regionId: RegionalZoneId,
  clubOvr: number,
  nowMs = Date.now(),
  options?: {
    onlineLeagueKey?: OnlineLeagueKey;
    pool?: 'standard' | 'pro';
    skillBracketId?: string;
  }
): OnlineDivisionMeta {
  const d = new Date(nowMs);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const monthKey = `${year}-${month}`;

  const clampedOvr = Math.max(50, Math.min(99, Math.round(clubOvr)));
  const bandFloor = Math.max(50, Math.min(90, Math.floor(clampedOvr / 10) * 10));
  const ovrMin = bandFloor;
  const ovrMax = Math.min(100, bandFloor + 10);

  const onlineLeagueKey: OnlineLeagueKey = options?.onlineLeagueKey ?? 'premier_league';
  const pool: 'standard' | 'pro' = options?.pool ?? 'standard';
  const poolCode = pool === 'standard' ? 'std' : 'pro';
  const skillBracketId = (options?.skillBracketId ?? 'sk2').replace(/[^a-z0-9]/gi, '').slice(0, 6) || 'sk2';

  const zone = getRegionalZone(regionId);
  const divisionId = `${year}_${month}_${regionId}_cl_${poolCode}_${skillBracketId}_o${ovrMin}`;
  const title = `Online Champions League · ${zone.serverCode} · OVR ${ovrMin}–${ovrMax}`;

  return {
    divisionId,
    monthKey,
    regionId,
    onlineLeagueKey,
    pool,
    skillBracketId,
    ovrMin,
    ovrMax,
    title: title.slice(0, 100),
  };
}

export function computeOnlineCupMeta(
  regionId: RegionalZoneId,
  clubOvr: number,
  nowMs = Date.now(),
  options?: {
    onlineLeagueKey?: OnlineLeagueKey;
    pool?: 'standard' | 'pro';
    skillBracketId?: string;
  }
): OnlineDivisionMeta {
  const d = new Date(nowMs);
  const year = d.getUTCFullYear();
  const month = String(d.getUTCMonth() + 1).padStart(2, '0');
  const monthKey = `${year}-${month}`;

  const clampedOvr = Math.max(50, Math.min(99, Math.round(clubOvr)));
  const bandFloor = Math.max(50, Math.min(90, Math.floor(clampedOvr / 10) * 10));
  const ovrMin = bandFloor;
  const ovrMax = Math.min(100, bandFloor + 10);

  const onlineLeagueKey: OnlineLeagueKey = options?.onlineLeagueKey ?? 'premier_league';
  const leagueMeta = LEAGUE_SHORT_CODE[onlineLeagueKey] ?? LEAGUE_SHORT_CODE.premier_league;
  const pool: 'standard' | 'pro' = options?.pool ?? 'standard';
  const poolCode = pool === 'standard' ? 'std' : 'pro';
  const skillBracketId = (options?.skillBracketId ?? 'sk2').replace(/[^a-z0-9]/gi, '').slice(0, 6) || 'sk2';

  const divisionId = `${year}_${month}_${regionId}_cup_${leagueMeta.code}_${poolCode}_o${ovrMin}`;
  const title = `Online National Cup · ${leagueMeta.title} · OVR ${ovrMin}–${ovrMax}`;

  return {
    divisionId,
    monthKey,
    regionId,
    onlineLeagueKey,
    pool,
    skillBracketId,
    ovrMin,
    ovrMax,
    title: title.slice(0, 100),
  };
}

async function syncClubToResolvedDivisionMeta(
  user: User,
  club: Club,
  managerName: string,
  meta: OnlineDivisionMeta,
  statsOverride?: {
    played: number;
    won: number;
    drawn: number;
    lost: number;
    goalsFor: number;
    goalsAgainst: number;
    points: number;
  }
): Promise<OnlineDivisionMeta> {
  const clubOvr = Math.max(40, Math.min(100, Math.round(getClubAverageRating(club))));
  const divisionRef = doc(db, 'onlineDivisions', meta.divisionId);
  const entryRef = doc(db, 'onlineDivisions', meta.divisionId, 'entries', user.uid);

  // Step 1: Ensure division parent document exists
  try {
    const divSnap = await getDoc(divisionRef);
    if (!divSnap.exists()) {
      await setDoc(divisionRef, {
        divisionId: meta.divisionId,
        monthKey: meta.monthKey,
        regionId: meta.regionId,
        ovrMin: meta.ovrMin,
        ovrMax: meta.ovrMax,
        title: meta.title.slice(0, 100),
        createdByUid: user.uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `onlineDivisions/${meta.divisionId}`);
  }

  // Step 2: Create or update the user's own entry doc (grants membership for live division listeners)
  const playedVal = statsOverride ? statsOverride.played : club.played || 0;
  const wonVal = statsOverride ? statsOverride.won : club.won || 0;
  const drawnVal = statsOverride ? statsOverride.drawn : club.drawn || 0;
  const lostVal = statsOverride ? statsOverride.lost : club.lost || 0;
  const gfVal = statsOverride ? statsOverride.goalsFor : club.goalsFor || 0;
  const gaVal = statsOverride ? statsOverride.goalsAgainst : club.goalsAgainst || 0;
  const ptsVal = statsOverride ? statsOverride.points : club.points || 0;

  const payload = {
    managerName: (managerName || user.displayName || 'Manager').slice(0, 80),
    clubName: (club.name || 'Club Legacy FC').slice(0, 80),
    shortName: sanitizeShortName(club.shortName, club.name),
    primaryColor: sanitizeColor(club.crest?.primaryColor, '#0088FF'),
    secondaryColor: sanitizeColor(club.crest?.secondaryColor, '#FF2800'),
    formation: sanitizeFormation(club.tactics?.formation),
    clubOvr,
    played: Math.max(0, Math.min(40, Math.round(playedVal))),
    won: Math.max(0, Math.min(40, Math.round(wonVal))),
    drawn: Math.max(0, Math.min(40, Math.round(drawnVal))),
    lost: Math.max(0, Math.min(40, Math.round(lostVal))),
    goalsFor: Math.max(0, Math.min(300, Math.round(gfVal))),
    goalsAgainst: Math.max(0, Math.min(300, Math.round(gaVal))),
    points: Math.max(0, Math.min(120, Math.round(ptsVal))),
    regionId: meta.regionId,
    updatedAt: serverTimestamp(),
  };

  try {
    const entrySnap = await getDoc(entryRef);
    if (!entrySnap.exists()) {
      await setDoc(entryRef, {
        uid: user.uid,
        divisionId: meta.divisionId,
        ...payload,
        createdAt: serverTimestamp(),
      });
    } else {
      await updateDoc(entryRef, payload);
    }
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.WRITE,
      `onlineDivisions/${meta.divisionId}/entries/${user.uid}`
    );
  }

  return meta;
}

export async function syncClubToOnlineDivision(
  user: User,
  club: Club,
  managerName: string,
  regionId: RegionalZoneId,
  nowMs = Date.now(),
  options?: {
    onlineLeagueKey?: OnlineLeagueKey;
    pool?: 'standard' | 'pro';
    skillBracketId?: string;
  }
): Promise<OnlineDivisionMeta> {
  const clubOvr = Math.max(40, Math.min(100, Math.round(getClubAverageRating(club))));
  const meta = computeOnlineDivisionMeta(regionId, clubOvr, nowMs, options);
  return syncClubToResolvedDivisionMeta(user, club, managerName, meta);
}

export async function syncClubToOnlineChampionsDivision(
  user: User,
  club: Club,
  managerName: string,
  regionId: RegionalZoneId,
  nowMs = Date.now(),
  options?: {
    onlineLeagueKey?: OnlineLeagueKey;
    pool?: 'standard' | 'pro';
    skillBracketId?: string;
  },
  statsOverride?: {
    played: number;
    won: number;
    drawn: number;
    lost: number;
    goalsFor: number;
    goalsAgainst: number;
    points: number;
  }
): Promise<OnlineDivisionMeta> {
  const clubOvr = Math.max(40, Math.min(100, Math.round(getClubAverageRating(club))));
  const meta = computeOnlineChampionsMeta(regionId, clubOvr, nowMs, options);
  return syncClubToResolvedDivisionMeta(user, club, managerName, meta, statsOverride);
}

export async function syncClubToOnlineCupDivision(
  user: User,
  club: Club,
  managerName: string,
  regionId: RegionalZoneId,
  nowMs = Date.now(),
  options?: {
    onlineLeagueKey?: OnlineLeagueKey;
    pool?: 'standard' | 'pro';
    skillBracketId?: string;
  },
  statsOverride?: {
    played: number;
    won: number;
    drawn: number;
    lost: number;
    goalsFor: number;
    goalsAgainst: number;
    points: number;
  }
): Promise<OnlineDivisionMeta> {
  const clubOvr = Math.max(40, Math.min(100, Math.round(getClubAverageRating(club))));
  const meta = computeOnlineCupMeta(regionId, clubOvr, nowMs, options);
  return syncClubToResolvedDivisionMeta(user, club, managerName, meta, statsOverride);
}

export function subscribeToOnlineDivision(
  divisionId: string,
  onEntries: (entries: OnlineDivisionEntry[]) => void,
  onMatches: (matches: OnlineMatchRecord[]) => void,
  onError?: (message: string) => void
): () => void {
  const entriesQ = query(
    collection(db, 'onlineDivisions', divisionId, 'entries'),
    where('divisionId', '==', divisionId),
    limit(12)
  );

  const matchesQ = query(
    collection(db, 'onlineDivisions', divisionId, 'matches'),
    where('divisionId', '==', divisionId),
    orderBy('createdAt', 'desc'),
    limit(15)
  );

  const unsubEntries = onSnapshot(
    entriesQ,
    (snap) => {
      const list: OnlineDivisionEntry[] = snap.docs.map((d) => {
        const data = d.data();
        const ts = data.updatedAt instanceof Timestamp ? data.updatedAt.toMillis() : Date.now();
        return {
          uid: String(data.uid || d.id),
          divisionId: String(data.divisionId || divisionId),
          managerName: String(data.managerName || 'Manager'),
          clubName: String(data.clubName || 'Online Club'),
          shortName: String(data.shortName || 'CLB'),
          primaryColor: String(data.primaryColor || '#0088FF'),
          secondaryColor: String(data.secondaryColor || '#FF2800'),
          formation: sanitizeFormation(data.formation as Formation),
          clubOvr: Number(data.clubOvr || 72),
          played: Number(data.played || 0),
          won: Number(data.won || 0),
          drawn: Number(data.drawn || 0),
          lost: Number(data.lost || 0),
          goalsFor: Number(data.goalsFor || 0),
          goalsAgainst: Number(data.goalsAgainst || 0),
          points: Number(data.points || 0),
          regionId: (data.regionId as RegionalZoneId) || 'eu_east',
          updatedAtMs: ts,
        };
      });

      list.sort(
        (a, b) =>
          b.points - a.points ||
          b.goalsFor - b.goalsAgainst - (a.goalsFor - a.goalsAgainst) ||
          b.goalsFor - a.goalsFor ||
          b.clubOvr - a.clubOvr
      );

      onEntries(list);
    },
    (err) => {
      onError?.(err.message);
    }
  );

  const unsubMatches = onSnapshot(
    matchesQ,
    (snap) => {
      const list: OnlineMatchRecord[] = snap.docs.map((d) => {
        const data = d.data();
        const ts = data.createdAt instanceof Timestamp ? data.createdAt.toMillis() : Date.now();
        return {
          id: d.id,
          divisionId: String(data.divisionId || divisionId),
          recordedByUid: String(data.recordedByUid || ''),
          homeUid: String(data.homeUid || ''),
          homeClubName: String(data.homeClubName || 'Home'),
          awayUid: String(data.awayUid || ''),
          awayClubName: String(data.awayClubName || 'Away'),
          homeGoals: Number(data.homeGoals || 0),
          awayGoals: Number(data.awayGoals || 0),
          round: Number(data.round || 1),
          createdAtMs: ts,
        };
      });
      onMatches(list);
    },
    (err) => {
      // Fallback gracefully if composite index is still building or unavailable
      console.warn('Online division matches listener notice:', err.message);
      onMatches([]);
    }
  );

  return () => {
    unsubEntries();
    unsubMatches();
  };
}

export async function recordOnlineMatchResult(params: {
  divisionId: string;
  recordedByUid: string;
  homeUid: string;
  homeClubName: string;
  awayUid: string;
  awayClubName: string;
  homeGoals: number;
  awayGoals: number;
  round: number;
}): Promise<void> {
  if (params.homeUid === params.awayUid) return;
  const matchId = `m_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  const matchRef = doc(db, 'onlineDivisions', params.divisionId, 'matches', matchId);

  try {
    await setDoc(matchRef, {
      divisionId: params.divisionId,
      recordedByUid: params.recordedByUid,
      homeUid: params.homeUid,
      homeClubName: params.homeClubName.slice(0, 80),
      awayUid: params.awayUid,
      awayClubName: params.awayClubName.slice(0, 80),
      homeGoals: Math.max(0, Math.min(25, Math.round(params.homeGoals))),
      awayGoals: Math.max(0, Math.min(25, Math.round(params.awayGoals))),
      round: Math.max(1, Math.min(40, Math.round(params.round))),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(
      err,
      OperationType.CREATE,
      `onlineDivisions/${params.divisionId}/matches/${matchId}`
    );
  }
}

/**
 * Generates a playable opponent Club matching a real online manager's synced OVR, formation, and crest colors
 * so the player can challenge them directly in LiveMatchView.
 */
export function buildPlayableOnlineClub(entry: OnlineDivisionEntry): Club {
  const positionDistribution: Position[] = [
    'GK', 'GK',
    'DEF', 'DEF', 'DEF', 'DEF', 'DEF', 'DEF',
    'MID', 'MID', 'MID', 'MID', 'MID', 'MID',
    'FWD', 'FWD', 'FWD', 'FWD',
  ];

  const targetOvr = Math.max(55, Math.min(96, Math.round(entry.clubOvr)));
  const squad: Player[] = positionDistribution.map((pos, idx) => {
    const jitter = (idx % 5) - 2;
    const p = generatePlayer(pos, Math.max(52, Math.min(98, targetOvr + jitter)));
    return {
      ...p,
      id: `onl_${entry.uid.slice(0, 8)}_${idx}_${uid('p').slice(-4)}`,
      shirtNumber: idx + 1,
      stamina: 95,
      morale: 82,
    };
  });

  const { startingIds, benchIds } = autoPickLineup(squad, entry.formation);

  return {
    id: `online_${entry.uid}`,
    name: entry.clubName,
    shortName: entry.shortName,
    stadiumName: `${entry.clubName} Arena`,
    crest: {
      shape: 'shield',
      pattern: 'halves',
      emblem: 'star',
      primaryColor: entry.primaryColor,
      secondaryColor: entry.secondaryColor,
    },
    kits: createDefaultClubKits(entry.primaryColor, entry.secondaryColor, entry.uid),
    budget: 15_000_000,
    ticketPrice: 35,
    fanCount: 28_000,
    startingOvr: targetOvr,
    isHumanPeer: true,
    peerManagerName: entry.managerName,
    fanLoyalty: 80,
    boardConfidence: 80,
    boardObjective: 'Win Online Division',
    objectiveTargetPos: 4,
    tactics: {
      formation: entry.formation,
      mentality: 'balanced',
      passing: 'mixed',
      pressing: 'mid',
      tempo: 'normal',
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
    teamReadiness: 82,
    played: entry.played,
    won: entry.won,
    drawn: entry.drawn,
    lost: entry.lost,
    goalsFor: entry.goalsFor,
    goalsAgainst: entry.goalsAgainst,
    points: entry.points,
    recentForm: [],
  };
}
