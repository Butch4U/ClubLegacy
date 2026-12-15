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
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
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

export async function completePendingRedirectSignIn(): Promise<{
  user: User | null;
  error: unknown | null;
}> {
  try {
    await authPersistenceReady;
    const result = await getRedirectResult(auth);
    return { user: result?.user ?? null, error: null };
  } catch (err) {
    return { user: null, error: err };
  }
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
  let displayName =
    preferredClean ||
    generateRandomFunnyManagerName();
  const safeClubName = ((clubName || 'Free Agent').trim() || 'Free Agent').slice(0, 75);
  const safeLanguage = ((language || 'en').trim() || 'en').slice(0, 12);
  const email = (user.email || '').trim().slice(0, 190);
  const friendCode = deriveFriendCode(uid);
  const matchesAdminEmail = isAdminEmail(user.email);
  let isAdmin = Boolean(matchesAdminEmail && user.emailVerified);
  const isPendingAdminVerification = Boolean(matchesAdminEmail && !user.emailVerified);

  if (!isAdmin) {
    try {
      const adminSnap = await getDoc(doc(db, 'admins', uid));
      if (adminSnap.exists()) {
        isAdmin = true;
      }
    } catch {
      // Non-admin or offline; ignore silently
    }
  }

  const userDocRef = doc(db, 'users', uid);
  const publicDocRef = doc(db, 'publicProfiles', uid);

  let existingFriendCode = friendCode;
  let existingPolicy: FriendRequestPolicy = 'everyone';
  let moderationStrikes = 0;
  let chatSuspended = false;

  // Strict Data Minimization: store ONLY essential account fields on users/{uid}
  // Preserve existing custom/funny manager name if no explicit preferredManagerName was passed
  try {
    const snap = await getDoc(userDocRef);
    if (snap.exists()) {
      const data = snap.data();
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

    // Encrypt minimal private account vault using AES-256-GCM
    let encryptedVault = '';
    try {
      encryptedVault = await encryptUserPrivateData(
        uid,
        JSON.stringify({ displayName, language: safeLanguage, provider })
      );
    } catch {
      encryptedVault = '';
    }

    if (!snap.exists()) {
      await setDoc(userDocRef, {
        uid,
        email,
        displayName,
        friendCode,
        language: safeLanguage,
        provider,
        ...(encryptedVault ? { encryptedVault } : {}),
        moderationStrikes: 0,
        chatSuspended: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await updateDoc(userDocRef, {
        displayName,
        language: safeLanguage,
        email,
        provider,
        ...(encryptedVault ? { encryptedVault } : {}),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    console.warn(`Profile sync notice (users/${uid}):`, err);
  }

  try {
    const pubSnap = await getDoc(publicDocRef);
    if (!pubSnap.exists()) {
      await setDoc(publicDocRef, {
        uid,
        displayName,
        friendCode: existingFriendCode,
        clubName: safeClubName,
        clubOvr: Math.max(0, Math.min(120, Math.round(clubOvr))),
        providerTag: provider,
        friendRequestPolicy: 'everyone',
        updatedAt: serverTimestamp(),
      });
    } else {
      existingPolicy = normalizeFriendPolicy(pubSnap.data().friendRequestPolicy);
      await updateDoc(publicDocRef, {
        displayName,
        clubName: safeClubName,
        clubOvr: Math.max(0, Math.min(120, Math.round(clubOvr))),
        providerTag: provider,
        friendRequestPolicy: existingPolicy,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    console.warn(`Profile sync notice (publicProfiles/${uid}):`, err);
  }

  const finalCodeRef = doc(db, 'friendCodes', existingFriendCode);
  try {
    const codeSnap = await getDoc(finalCodeRef);
    if (!codeSnap.exists()) {
      await setDoc(finalCodeRef, {
        uid,
        displayName,
        clubName: safeClubName,
        createdAt: serverTimestamp(),
      });
    } else if (codeSnap.data().uid === uid) {
      await updateDoc(finalCodeRef, {
        displayName,
        clubName: safeClubName,
      });
    }
  } catch (err) {
    console.warn('Friend code sync notice:', err);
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

  return {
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
}

/**
 * Syncs a manager's updated custom display name across all public Firestore records
 * (users, publicProfiles, friendCodes) so other players see the new name immediately.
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

  let encryptedVault = '';
  try {
    encryptedVault = await encryptUserPrivateData(
      account.uid,
      JSON.stringify({ displayName, language: safeLanguage, provider: account.provider })
    );
  } catch {
    encryptedVault = '';
  }

  const tasks: Promise<unknown>[] = [
    updateDoc(doc(db, 'users', account.uid), {
      displayName,
      ...(encryptedVault ? { encryptedVault } : {}),
      updatedAt: serverTimestamp(),
    }).catch(() => undefined),
    updateDoc(doc(db, 'publicProfiles', account.uid), {
      displayName,
      updatedAt: serverTimestamp(),
    }).catch(() => undefined),
  ];

  if (account.friendCode) {
    tasks.push(
      updateDoc(doc(db, 'friendCodes', account.friendCode), {
        displayName,
        clubName: safeClubName,
      }).catch(() => undefined)
    );
  }

  tasks.push(
    authFetch('/api/sql/me', {
      method: 'POST',
      body: JSON.stringify({
        displayName,
        friendCode: account.friendCode,
        language: safeLanguage,
      }),
    }).catch(() => undefined)
  );

  await Promise.all(tasks);
}

/**
 * Helper that purges owner-owned social connections & blocks from Firestore.
 */
async function purgeUserSocialRecords(uid: string): Promise<void> {
  try {
    const [inSnap, outSnap, blockSnap] = await Promise.all([
      getDocs(query(collection(db, 'friendRequests'), where('toUid', '==', uid), limit(100))).catch(() => null),
      getDocs(query(collection(db, 'friendRequests'), where('fromUid', '==', uid), limit(100))).catch(() => null),
      getDocs(query(collection(db, 'userBlocks'), where('blockerUid', '==', uid), limit(100))).catch(() => null),
    ]);

    const removals: Promise<unknown>[] = [];
    inSnap?.docs.forEach((d) => removals.push(deleteDoc(d.ref).catch(() => undefined)));
    outSnap?.docs.forEach((d) => removals.push(deleteDoc(d.ref).catch(() => undefined)));
    blockSnap?.docs.forEach((d) => removals.push(deleteDoc(d.ref).catch(() => undefined)));
    await Promise.all(removals);
  } catch {
    // Best-effort cleanup
  }
}

/**
 * BUTTON 1: Delete My Data Only (keeps user login account intact so they can start fresh).
 * Erases all encrypted local device saves & preferences, friend connections, blocks,
 * resets public club stats, and wipes private encrypted vault data.
 */
export async function deleteCurrentUserDataOnly(
  account: SyncedUserAccount | null
): Promise<{ ok: true } | { ok: false; error: string }> {
  // Always wipe all encrypted local storage data first
  clearAllClubLegacyLocalStorage();

  if (!account || !auth.currentUser || auth.currentUser.uid !== account.uid) {
    return { ok: true };
  }

  try {
    await purgeUserSocialRecords(account.uid);

    const resetTasks: Promise<unknown>[] = [
      updateDoc(doc(db, 'publicProfiles', account.uid), {
        clubName: 'Free Agent',
        clubOvr: 70,
        friendRequestPolicy: 'everyone',
        updatedAt: serverTimestamp(),
      }).catch(() => undefined),
      updateDoc(doc(db, 'users', account.uid), {
        encryptedVault: '',
        updatedAt: serverTimestamp(),
      }).catch(() => undefined),
    ];

    if (account.friendCode) {
      resetTasks.push(
        updateDoc(doc(db, 'friendCodes', account.friendCode), {
          clubName: 'Free Agent',
        }).catch(() => undefined)
      );
    }

    resetTasks.push(
      authFetch('/api/sql/user-data', { method: 'DELETE' }).catch(() => undefined)
    );

    await Promise.all(resetTasks);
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

  // Wipe local encrypted storage & all social records
  clearAllClubLegacyLocalStorage();
  await purgeUserSocialRecords(account.uid);

  // Delete owner-scoped Firestore profile records
  const deletions: Promise<unknown>[] = [
    deleteDoc(doc(db, 'users', account.uid)).catch(() => undefined),
    deleteDoc(doc(db, 'publicProfiles', account.uid)).catch(() => undefined),
  ];
  if (account.friendCode) {
    deletions.push(deleteDoc(doc(db, 'friendCodes', account.friendCode)).catch(() => undefined));
  }
  deletions.push(authFetch('/api/sql/account', { method: 'DELETE' }).catch(() => undefined));
  await Promise.all(deletions);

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
