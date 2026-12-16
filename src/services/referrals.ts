import {
  collection,
  doc,
  documentId,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  startAfter,
  updateDoc,
  where,
  type DocumentData,
  type QueryDocumentSnapshot,
} from 'firebase/firestore';
import { db } from '../firebase';

const PENDING_REF_STORAGE_KEY = 'club_legacy_pending_ref_v1';

export interface ReferralRecord {
  referredUid: string;
  referredName: string;
  referredClub: string;
  referrerUid: string;
  referrerCode: string;
  matchesWon: number;
  campusLevelSum: number;
  clubOvr: number;
  topFourFinished: boolean;
}

export interface ReferralMilestoneDef {
  id: 'join' | 'wins_3' | 'campus_10' | 'elite_78';
  title: string;
  description: string;
  rewardCash: number;
  rewardBoostShots: number;
  isReached: (rec: ReferralRecord) => boolean;
}

export const REFERRAL_WELCOME_BONUS = {
  cash: 1_500_000,
  boostShots: 3,
};

export const REFERRAL_MILESTONES: ReferralMilestoneDef[] = [
  {
    id: 'join',
    title: 'Friend Joined Club Legacy',
    description: 'Your invited friend created their manager account with your code.',
    rewardCash: 3_000_000,
    rewardBoostShots: 5,
    isReached: () => true,
  },
  {
    id: 'wins_3',
    title: 'Friend Won 3+ Matches',
    description: 'Your invited friend guided their club to 3 career victories.',
    rewardCash: 2_500_000,
    rewardBoostShots: 3,
    isReached: (r) => r.matchesWon >= 3,
  },
  {
    id: 'campus_10',
    title: 'Friend Built Campus (Lv 10+)',
    description: 'Your invited friend upgraded their stadium & campus facilities to 10+ total levels.',
    rewardCash: 4_000_000,
    rewardBoostShots: 5,
    isReached: (r) => r.campusLevelSum >= 10,
  },
  {
    id: 'elite_78',
    title: 'Friend Reached 78+ OVR or Top 4',
    description: 'Your invited friend built a 78+ OVR squad or achieved a Top 4 league finish.',
    rewardCash: 8_000_000,
    rewardBoostShots: 10,
    isReached: (r) => r.clubOvr >= 78 || r.topFourFinished,
  },
];

export function capturePendingReferralCode(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    const params = new URLSearchParams(window.location.search);
    const refParam = params.get('ref')?.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (refParam && refParam.length >= 6 && refParam.length <= 16) {
      window.localStorage.setItem(PENDING_REF_STORAGE_KEY, refParam);
      params.delete('ref');
      const nextSearch = params.toString();
      const nextUrl = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', nextUrl);
      return refParam;
    }
    return window.localStorage.getItem(PENDING_REF_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function getPendingReferralCode(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(PENDING_REF_STORAGE_KEY);
  } catch {
    return null;
  }
}

export function clearPendingReferralCode(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(PENDING_REF_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export function buildInviteLink(friendCode: string): string {
  if (typeof window === 'undefined') return `https://clublegacy.app/?ref=${friendCode}`;
  return `${window.location.origin}/?ref=${encodeURIComponent(friendCode)}`;
}

// Track whether the current signed-in user has a referral doc so we avoid redundant reads/writes
const referralDocCache = new Map<string, boolean>();

export async function redeemReferralCode(params: {
  myUid: string;
  myName: string;
  myClub: string;
  rawCode: string;
  matchesWon: number;
  campusLevelSum: number;
  clubOvr: number;
  topFourFinished: boolean;
}): Promise<{ ok: boolean; message: string; referrerName?: string; alreadyRedeemed?: boolean }> {
  const code = params.rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!code || code.length < 6 || code.length > 16) {
    return { ok: false, message: 'Enter a valid invite code (e.g. CL9A4F2B).' };
  }

  try {
    const myRefDoc = doc(db, 'referrals', params.myUid);
    const existingSnap = await getDoc(myRefDoc);
    if (existingSnap.exists()) {
      referralDocCache.set(params.myUid, true);
      clearPendingReferralCode();
      return {
        ok: false,
        alreadyRedeemed: true,
        message: 'You have already redeemed a friend invite code on this account.',
      };
    }

    const codeSnap = await getDoc(doc(db, 'friendCodes', code));
    if (!codeSnap.exists()) {
      return { ok: false, message: `No manager found with invite code "${code}".` };
    }

    const target = codeSnap.data();
    const referrerUid = String(target.uid ?? '');
    if (!referrerUid || referrerUid === params.myUid) {
      return { ok: false, message: 'You cannot redeem your own invite code.' };
    }

    await setDoc(myRefDoc, {
      referredUid: params.myUid,
      referredName: (params.myName || 'Manager').slice(0, 75),
      referredClub: (params.myClub || 'New Club').slice(0, 75),
      referrerUid,
      referrerCode: code,
      matchesWon: Math.max(0, Math.min(10000, Math.round(params.matchesWon))),
      campusLevelSum: Math.max(0, Math.min(100, Math.round(params.campusLevelSum))),
      clubOvr: Math.max(0, Math.min(120, Math.round(params.clubOvr))),
      topFourFinished: Boolean(params.topFourFinished),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    referralDocCache.set(params.myUid, true);
    clearPendingReferralCode();

    return {
      ok: true,
      referrerName: String(target.displayName ?? 'Manager'),
      message: `Invite code from ${String(target.displayName ?? 'Manager')} redeemed! Welcome Bonus unlocked.`,
    };
  } catch (err) {
    console.warn('Referral redemption error:', err);
    return {
      ok: false,
      message: 'Could not redeem invite code right now. Please try again in a moment.',
    };
  }
}

const lastSyncedReferralPayload = new Map<string, string>();

function mapReferralDoc(
  d: { id: string; data: () => Record<string, unknown> },
  fallbackReferrerUid: string
): ReferralRecord {
  const data = d.data();
  return {
    referredUid: String(data.referredUid ?? d.id),
    referredName: String(data.referredName ?? 'Manager'),
    referredClub: String(data.referredClub ?? 'Club'),
    referrerUid: String(data.referrerUid ?? fallbackReferrerUid),
    referrerCode: String(data.referrerCode ?? ''),
    matchesWon: Number(data.matchesWon ?? 0),
    campusLevelSum: Number(data.campusLevelSum ?? 0),
    clubOvr: Number(data.clubOvr ?? 70),
    topFourFinished: Boolean(data.topFourFinished),
  };
}

export async function syncMyReferralProgress(params: {
  myUid: string;
  myName: string;
  myClub: string;
  matchesWon: number;
  campusLevelSum: number;
  clubOvr: number;
  topFourFinished: boolean;
}): Promise<void> {
  const cached = referralDocCache.get(params.myUid);
  if (cached === false) return;

  const cleanName = (params.myName || 'Manager').slice(0, 75);
  const cleanClub = (params.myClub || 'Club').slice(0, 75);
  const cleanWins = Math.max(0, Math.min(10000, Math.round(params.matchesWon)));
  const cleanCampus = Math.max(0, Math.min(100, Math.round(params.campusLevelSum)));
  const cleanOvr = Math.max(0, Math.min(120, Math.round(params.clubOvr)));
  const cleanTop4 = Boolean(params.topFourFinished);

  const fingerprint = `${cleanName}|${cleanClub}|${cleanWins}|${cleanCampus}|${cleanOvr}|${cleanTop4 ? 1 : 0}`;
  if (lastSyncedReferralPayload.get(params.myUid) === fingerprint) {
    return;
  }

  try {
    const myRefDoc = doc(db, 'referrals', params.myUid);
    if (cached === undefined) {
      const snap = await getDoc(myRefDoc);
      if (!snap.exists()) {
        referralDocCache.set(params.myUid, false);
        return;
      }
      referralDocCache.set(params.myUid, true);
    }

    await updateDoc(myRefDoc, {
      referredName: cleanName,
      referredClub: cleanClub,
      matchesWon: cleanWins,
      campusLevelSum: cleanCampus,
      clubOvr: cleanOvr,
      topFourFinished: cleanTop4,
      updatedAt: serverTimestamp(),
    });
    lastSyncedReferralPayload.set(params.myUid, fingerprint);
  } catch (err) {
    console.warn('Referral progress sync notice:', err);
  }
}

export interface ReferralPageResult {
  records: ReferralRecord[];
  lastDoc: QueryDocumentSnapshot<DocumentData> | null;
  hasMore: boolean;
}

/**
 * On-demand paginated read of invited friends' referral progress (avoids holding a permanent live listener).
 */
export async function fetchMyReferrals(
  myUid: string,
  pageSize = 25,
  cursor?: QueryDocumentSnapshot<DocumentData> | null
): Promise<ReferralPageResult> {
  const safePageSize = Math.max(1, Math.min(50, pageSize));
  try {
    const indexedQ = cursor
      ? query(
          collection(db, 'referrals'),
          where('referrerUid', '==', myUid),
          orderBy('createdAt', 'desc'),
          orderBy(documentId(), 'desc'),
          startAfter(cursor),
          limit(safePageSize)
        )
      : query(
          collection(db, 'referrals'),
          where('referrerUid', '==', myUid),
          orderBy('createdAt', 'desc'),
          orderBy(documentId(), 'desc'),
          limit(safePageSize)
        );
    const snap = await getDocs(indexedQ);
    const records = snap.docs.map((d) => mapReferralDoc(d, myUid));
    return {
      records,
      lastDoc: snap.docs.length > 0 ? snap.docs[snap.docs.length - 1] : null,
      hasMore: snap.docs.length === safePageSize,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    const code = typeof err === 'object' && err && 'code' in err ? String((err as { code?: unknown }).code) : '';
    if (!cursor && (code === 'failed-precondition' || msg.includes('index'))) {
      try {
        const fallbackSnap = await getDocs(
          query(collection(db, 'referrals'), where('referrerUid', '==', myUid), limit(safePageSize))
        );
        return {
          records: fallbackSnap.docs.map((d) => mapReferralDoc(d, myUid)),
          lastDoc: fallbackSnap.docs.length > 0 ? fallbackSnap.docs[fallbackSnap.docs.length - 1] : null,
          hasMore: false,
        };
      } catch (fallbackErr) {
        console.warn('Referral fallback fetch notice:', fallbackErr);
      }
    } else {
      console.warn('Referral fetch notice:', err);
    }
    return { records: [], lastDoc: null, hasMore: false };
  }
}

export function subscribeMyReferrals(
  myUid: string,
  onChange: (records: ReferralRecord[]) => void
): () => void {
  const q = query(
    collection(db, 'referrals'),
    where('referrerUid', '==', myUid),
    limit(25)
  );
  return onSnapshot(
    q,
    (snap) => {
      onChange(snap.docs.map((d) => mapReferralDoc(d, myUid)));
    },
    (err) => {
      console.warn('Referral subscription notice:', err);
    }
  );
}
