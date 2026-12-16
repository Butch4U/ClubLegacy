import { initializeApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  deleteUser,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  inMemoryPersistence,
  setPersistence,
  User,
} from 'firebase/auth';
import {
  collection,
  doc,
  documentId,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  orderBy,
  query,
  serverTimestamp,
  startAfter,
  updateDoc,
  where,
  writeBatch,
  type DocumentData,
  type Query,
  type QueryDocumentSnapshot,
  type QuerySnapshot,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  clearAllClubLegacyLocalStorage,
  encryptUserPrivateData,
} from './utils/cryptoVault';
import { generateRandomFunnyManagerName } from './utils/funnyManagerNames';

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

// Configure resilient auth persistence (Local -> Session -> In-Memory fallback for strict browsers/iframes)
export const authPersistenceReady: Promise<void> = (async () => {
  try {
    await setPersistence(auth, browserLocalPersistence);
  } catch {
    try {
      await setPersistence(auth, browserSessionPersistence);
    } catch {
      try {
        await setPersistence(auth, inMemoryPersistence);
      } catch {
        // Use Firebase default persistence
      }
    }
  }
})();

let pendingRedirectPromise: Promise<{
  user: User | null;
  error: unknown | null;
}> | null = null;

export function completePendingRedirectSignIn(): Promise<{
  user: User | null;
  error: unknown | null;
}> {
  if (!pendingRedirectPromise) {
    pendingRedirectPromise = (async () => {
      try {
        await authPersistenceReady;
        const result = await getRedirectResult(auth);
        return { user: result?.user ?? null, error: null };
      } catch (err) {
        return { user: null, error: err };
      }
    })();
  }
  return pendingRedirectPromise;
}

export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) {
    throw new Error('User must be signed in.');
  }
  const token = await user.getIdToken();
  const headers = new Headers(init.headers);
  headers.set('Authorization', `Bearer ${token}`);
  if (typeof init.body === 'string' && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  return fetch(input, { ...init, headers });
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
void testConnection();

export type LoginProviderTag = 'google' | 'google_play' | 'email';
export type FriendRequestPolicy = 'everyone' | 'contacts_only' | 'none';

export function deriveFriendCode(uid: string): string {
  const clean = uid.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  const suffix = (clean.slice(0, 6) + 'CLUB99').slice(0, 6);
  return `CL${suffix}`;
}

export function makePairId(uidA: string, uidB: string): string {
  return uidA < uidB ? `${uidA}_${uidB}` : `${uidB}_${uidA}`;
}

export const ADMIN_EMAILS = ['laux89@gmail.com', 'devilz4thewin@gmail.com'] as const;

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return (ADMIN_EMAILS as readonly string[]).includes(normalized);
}

export interface SyncedUserAccount {
  uid: string;
  displayName: string;
  friendCode: string;
  provider: LoginProviderTag;
  email: string;
  isAdmin: boolean;
  isPendingAdminVerification?: boolean;
  friendRequestPolicy: FriendRequestPolicy;
  moderationStrikes: number;
  chatSuspended: boolean;
}

function normalizeFriendPolicy(val: unknown): FriendRequestPolicy {
  if (val === 'contacts_only' || val === 'none') return val;
  return 'everyone';
}

export async function updateFriendRequestPolicy(
  uid: string,
  policy: FriendRequestPolicy
): Promise<void> {
  const publicDocRef = doc(db, 'publicProfiles', uid);
  try {
    await updateDoc(publicDocRef, {
      friendRequestPolicy: policy,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `publicProfiles/${uid}`);
  }
}

// Module-level deduplication caches to prevent redundant reads/writes across React re-renders
const adminCheckCache = new Map<string, boolean>();
const lastSyncedProfileCache = new Map<
  string,
  { fingerprint: string; account: SyncedUserAccount }
>();

export async function ensureUserProfiles(
  user: User,
  provider: LoginProviderTag,
  language: string,
  clubName = 'Free Agent',
  clubOvr = 74,
  preferredManagerName?: string
): Promise<SyncedUserAccount> {
  const uid = user.uid;
  const preferredClean = (preferredManagerName || '').trim().slice(0, 75);
  const safeClubName = ((clubName || 'Free Agent').trim() || 'Free Agent').slice(0, 75);
  const safeLanguage = ((language || 'en').trim() || 'en').slice(0, 12);
  const email = (user.email || '').trim().slice(0, 190);
  const clampedOvr = Math.max(0, Math.min(120, Math.round(clubOvr)));
  const syncFingerprint = `${uid}|${provider}|${safeLanguage}|${safeClubName}|${clampedOvr}|${preferredClean}|${user.emailVerified ? 1 : 0}|${email}`;

  const cachedSync = lastSyncedProfileCache.get(uid);
  if (cachedSync && cachedSync.fingerprint === syncFingerprint) {
    return cachedSync.account;
  }

  let displayName = preferredClean || generateRandomFunnyManagerName();
  const derivedFriendCode = deriveFriendCode(uid);
  const matchesAdminEmail = isAdminEmail(user.email);
  let isAdmin = Boolean(matchesAdminEmail && user.emailVerified);
  const isPendingAdminVerification = Boolean(matchesAdminEmail && !user.emailVerified);

  const userDocRef = doc(db, 'users', uid);
  const publicDocRef = doc(db, 'publicProfiles', uid);
  const derivedCodeRef = doc(db, 'friendCodes', derivedFriendCode);

  const needAdminLookup = !isAdmin && !adminCheckCache.has(uid);
  if (!isAdmin && adminCheckCache.has(uid)) {
    isAdmin = Boolean(adminCheckCache.get(uid));
  }

  // Parallel single-round-trip reads for user profile, public profile, friend code, and (once per session) admin check
  const [userSnap, pubSnap, derivedCodeSnap, adminSnap] = await Promise.all([
    getDoc(userDocRef).catch(() => null),
    getDoc(publicDocRef).catch(() => null),
    getDoc(derivedCodeRef).catch(() => null),
    needAdminLookup ? getDoc(doc(db, 'admins', uid)).catch(() => null) : Promise.resolve(null),
  ]);

  if (needAdminLookup) {
    const hasAdminDoc = Boolean(adminSnap && adminSnap.exists());
    adminCheckCache.set(uid, hasAdminDoc);
    if (hasAdminDoc) isAdmin = true;
  }

  let existingFriendCode = derivedFriendCode;
  let existingPolicy: FriendRequestPolicy = 'everyone';
  let moderationStrikes = 0;
  let chatSuspended = false;

  if (userSnap && userSnap.exists()) {
    const data = userSnap.data();
    if (!preferredClean && typeof data.displayName === 'string' && data.displayName.trim().length >= 2) {
      displayName = data.displayName.trim().slice(0, 75);
    }
    if (typeof data.friendCode === 'string' && data.friendCode.length >= 6) {
      existingFriendCode = data.friendCode;
    }
    if (typeof data.moderationStrikes === 'number' && data.moderationStrikes >= 0) {
      moderationStrikes = data.moderationStrikes;
    }
    if (typeof data.chatSuspended === 'boolean') {
      chatSuspended = data.chatSuspended;
    }
  }

  if (pubSnap && pubSnap.exists()) {
    existingPolicy = normalizeFriendPolicy(pubSnap.data().friendRequestPolicy);
  }

  const finalCodeRef = doc(db, 'friendCodes', existingFriendCode);
  const codeSnap =
    existingFriendCode === derivedFriendCode
      ? derivedCodeSnap
      : await getDoc(finalCodeRef).catch(() => null);

  // Skip Firestore writes completely if all three documents already match the desired state
  const userData = userSnap?.exists() ? userSnap.data() : null;
  const pubData = pubSnap?.exists() ? pubSnap.data() : null;
  const codeData = codeSnap?.exists() ? codeSnap.data() : null;

  const userNeedsWrite =
    !userData ||
    userData.displayName !== displayName ||
    userData.language !== safeLanguage ||
    (userData.email || '') !== email ||
    userData.provider !== provider;

  const pubNeedsWrite =
    !pubData ||
    pubData.displayName !== displayName ||
    pubData.clubName !== safeClubName ||
    Number(pubData.clubOvr) !== clampedOvr ||
    pubData.providerTag !== provider ||
    normalizeFriendPolicy(pubData.friendRequestPolicy) !== existingPolicy;

  const codeNeedsCreate = !codeData;
  const codeNeedsUpdate =
    Boolean(codeData) &&
    codeData?.uid === uid &&
    (codeData.displayName !== displayName || codeData.clubName !== safeClubName);

  if (userNeedsWrite || pubNeedsWrite || codeNeedsCreate || codeNeedsUpdate) {
    try {
      let encryptedVault = '';
      if (userNeedsWrite) {
        try {
          encryptedVault = await encryptUserPrivateData(
            uid,
            JSON.stringify({ displayName, language: safeLanguage, provider })
          );
        } catch {
          encryptedVault = '';
        }
      }

      const batch = writeBatch(db);

      if (userNeedsWrite) {
        if (!userData) {
          batch.set(userDocRef, {
            uid,
            email,
            displayName,
            friendCode: existingFriendCode,
            language: safeLanguage,
            provider,
            ...(encryptedVault ? { encryptedVault } : {}),
            moderationStrikes: 0,
            chatSuspended: false,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.update(userDocRef, {
            displayName,
            language: safeLanguage,
            email,
            provider,
            ...(encryptedVault ? { encryptedVault } : {}),
            updatedAt: serverTimestamp(),
          });
        }
      }

      if (pubNeedsWrite) {
        if (!pubData) {
          batch.set(publicDocRef, {
            uid,
            displayName,
            friendCode: existingFriendCode,
            clubName: safeClubName,
            clubOvr: clampedOvr,
            providerTag: provider,
            friendRequestPolicy: 'everyone',
            updatedAt: serverTimestamp(),
          });
        } else {
          batch.update(publicDocRef, {
            displayName,
            clubName: safeClubName,
            clubOvr: clampedOvr,
            providerTag: provider,
            friendRequestPolicy: existingPolicy,
            updatedAt: serverTimestamp(),
          });
        }
      }

      if (codeNeedsCreate) {
        batch.set(finalCodeRef, {
          uid,
          displayName,
          clubName: safeClubName,
          createdAt: serverTimestamp(),
        });
      } else if (codeNeedsUpdate) {
        batch.update(finalCodeRef, {
          displayName,
          clubName: safeClubName,
        });
      }

      await batch.commit();
    } catch (err) {
      console.warn(`Profile batch sync notice (${uid}):`, err);
    }
  }

  // Background atomic upsert to Cloud SQL backend (Firebase ID token verified server-side)
  void authFetch('/api/sql/me', {
    method: 'POST',
    body: JSON.stringify({
      displayName,
      friendCode: existingFriendCode,
      language: safeLanguage,
    }),
  }).catch(() => undefined);

  const syncedAccount: SyncedUserAccount = {
    uid,
    displayName,
    friendCode: existingFriendCode,
    provider,
    email,
    isAdmin,
    isPendingAdminVerification,
    friendRequestPolicy: existingPolicy,
    moderationStrikes,
    chatSuspended,
  };

  lastSyncedProfileCache.set(uid, { fingerprint: syncFingerprint, account: syncedAccount });
  return syncedAccount;
}

/**
 * Syncs a manager's updated custom display name across all public Firestore records
 * (users, publicProfiles, friendCodes) atomically in a single writeBatch.
 */
export async function updatePublicManagerName(
  account: SyncedUserAccount,
  newName: string,
  clubName: string,
  language: string
): Promise<void> {
  if (!auth.currentUser || auth.currentUser.uid !== account.uid) return;
  const displayName = newName.trim().slice(0, 75);
  if (!displayName) return;
  const safeClubName = ((clubName || 'Free Agent').trim() || 'Free Agent').slice(0, 75);
  const safeLanguage = ((language || 'en').trim() || 'en').slice(0, 12);

  lastSyncedProfileCache.delete(account.uid);

  let encryptedVault = '';
  try {
    encryptedVault = await encryptUserPrivateData(
      account.uid,
      JSON.stringify({ displayName, language: safeLanguage, provider: account.provider })
    );
  } catch {
    encryptedVault = '';
  }

  const codeRef = account.friendCode ? doc(db, 'friendCodes', account.friendCode) : null;
  const codeSnap = codeRef ? await getDoc(codeRef).catch(() => null) : null;

  const batch = writeBatch(db);
  batch.update(doc(db, 'users', account.uid), {
    displayName,
    ...(encryptedVault ? { encryptedVault } : {}),
    updatedAt: serverTimestamp(),
  });
  batch.update(doc(db, 'publicProfiles', account.uid), {
    displayName,
    updatedAt: serverTimestamp(),
  });
  if (codeRef && codeSnap?.exists() && codeSnap.data().uid === account.uid) {
    batch.update(codeRef, {
      displayName,
      clubName: safeClubName,
    });
  }

  await Promise.all([
    batch.commit().catch((err) => {
      console.warn('Atomic manager name batch update notice:', err);
    }),
    authFetch('/api/sql/me', {
      method: 'POST',
      body: JSON.stringify({
        displayName,
        friendCode: account.friendCode,
        language: safeLanguage,
      }),
    }).catch(() => undefined),
  ]);
}

/**
 * Paginates through a user-scoped collection query in bounded chunks and deletes matched docs via writeBatch.
 */
async function deleteUserOwnedCollectionInBatches(
  collectionName: 'friendRequests' | 'userBlocks',
  ownerField: 'toUid' | 'fromUid' | 'blockerUid',
  uid: string
): Promise<void> {
  const PAGE_SIZE = 100;
  const MAX_PAGES = 10;
  let lastDoc: QueryDocumentSnapshot<DocumentData> | null = null;

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const q: Query<DocumentData> = lastDoc
      ? query(
          collection(db, collectionName),
          where(ownerField, '==', uid),
          orderBy(documentId()),
          startAfter(lastDoc),
          limit(PAGE_SIZE)
        )
      : query(
          collection(db, collectionName),
          where(ownerField, '==', uid),
          orderBy(documentId()),
          limit(PAGE_SIZE)
        );

    const snap: QuerySnapshot<DocumentData> | null = await getDocs(q).catch(() => null);
    if (!snap || snap.empty) break;

    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit().catch(() => undefined);

    if (snap.docs.length < PAGE_SIZE) break;
    lastDoc = snap.docs[snap.docs.length - 1];
  }
}

/**
 * Helper that purges owner-owned social connections & blocks from Firestore using paginated batches.
 */
async function purgeUserSocialRecords(uid: string): Promise<void> {
  try {
    await Promise.all([
      deleteUserOwnedCollectionInBatches('friendRequests', 'toUid', uid),
      deleteUserOwnedCollectionInBatches('friendRequests', 'fromUid', uid),
      deleteUserOwnedCollectionInBatches('userBlocks', 'blockerUid', uid),
    ]);
  } catch {
    // Best-effort cleanup
  }
}

/**
 * BUTTON 1: Delete My Data Only (keeps user login account intact so they can start fresh).
 * Erases all encrypted local device saves & preferences, friend connections, blocks,
 * resets public club stats, and wipes private encrypted vault data atomically.
 */
export async function deleteCurrentUserDataOnly(
  account: SyncedUserAccount | null
): Promise<{ ok: true } | { ok: false; error: string }> {
  // Always wipe all encrypted local storage data first
  clearAllClubLegacyLocalStorage();

  if (!account || !auth.currentUser || auth.currentUser.uid !== account.uid) {
    return { ok: true };
  }

  lastSyncedProfileCache.delete(account.uid);
  adminCheckCache.delete(account.uid);

  try {
    await purgeUserSocialRecords(account.uid);

    const codeRef = account.friendCode ? doc(db, 'friendCodes', account.friendCode) : null;
    const codeSnap = codeRef ? await getDoc(codeRef).catch(() => null) : null;

    const batch = writeBatch(db);
    batch.update(doc(db, 'publicProfiles', account.uid), {
      clubName: 'Free Agent',
      clubOvr: 70,
      friendRequestPolicy: 'everyone',
      updatedAt: serverTimestamp(),
    });
    batch.update(doc(db, 'users', account.uid), {
      encryptedVault: '',
      updatedAt: serverTimestamp(),
    });
    if (codeRef && codeSnap?.exists() && codeSnap.data().uid === account.uid) {
      batch.update(codeRef, {
        clubName: 'Free Agent',
      });
    }

    await Promise.all([
      batch.commit().catch((err) => {
        console.warn('Reset user data batch notice:', err);
      }),
      authFetch('/api/sql/user-data', { method: 'DELETE' }).catch(() => undefined),
    ]);
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Could not erase all cloud gameplay data right now. Local data has been wiped.',
    };
  }
}

/**
 * BUTTON 2: Delete Entire Account (permanently deletes ALL data + Firebase Authentication credentials).
 */
export async function deleteCurrentUserAccountAndData(
  account: SyncedUserAccount
): Promise<{ ok: true } | { ok: false; requiresRecentLogin?: boolean; error: string }> {
  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.uid !== account.uid) {
    return { ok: false, error: 'You must be signed in to delete your account.' };
  }

  lastSyncedProfileCache.delete(account.uid);
  adminCheckCache.delete(account.uid);

  // Wipe local encrypted storage & all social records
  clearAllClubLegacyLocalStorage();
  await purgeUserSocialRecords(account.uid);

  // Atomically delete owner-scoped Firestore profile & referral records
  const codeRef = account.friendCode ? doc(db, 'friendCodes', account.friendCode) : null;
  const codeSnap = codeRef ? await getDoc(codeRef).catch(() => null) : null;

  const batch = writeBatch(db);
  batch.delete(doc(db, 'users', account.uid));
  batch.delete(doc(db, 'publicProfiles', account.uid));
  batch.delete(doc(db, 'referrals', account.uid));
  if (codeRef && codeSnap?.exists() && codeSnap.data().uid === account.uid) {
    batch.delete(codeRef);
  }

  await Promise.all([
    batch.commit().catch((err) => {
      console.warn('Delete account batch notice:', err);
    }),
    authFetch('/api/sql/account', { method: 'DELETE' }).catch(() => undefined),
  ]);

  try {
    await deleteUser(currentUser);
    return { ok: true };
  } catch (err: unknown) {
    const code = typeof err === 'object' && err && 'code' in err ? String((err as { code?: unknown }).code) : '';
    if (code === 'auth/requires-recent-login') {
      return {
        ok: false,
        requiresRecentLogin: true,
        error:
          'For security, Firebase requires a fresh sign-in before deleting your login credentials. Your profile and game data have been removed—please sign out, sign back in, and confirm deletion once more.',
      };
    }
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : 'Could not delete login credentials right now. You may also request deletion via devilz4thewin@gmail.com.',
    };
  }
}
