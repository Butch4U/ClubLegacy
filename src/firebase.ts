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
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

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
  clubOvr = 74
): Promise<SyncedUserAccount> {
  const uid = user.uid;
  const rawName = (user.displayName || user.email?.split('@')[0] || 'Manager').trim();
  const displayName = (rawName || 'Manager').slice(0, 75);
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

  // Data Minimization: store ONLY essential account sign-in fields on users/{uid}
  // Never block sign-in if Firestore is temporarily offline or legacy doc differs
  try {
    const snap = await getDoc(userDocRef);
    if (!snap.exists()) {
      await setDoc(userDocRef, {
        uid,
        email,
        displayName,
        friendCode,
        language: safeLanguage,
        provider,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const data = snap.data();
      if (typeof data.friendCode === 'string' && data.friendCode.length >= 6) {
        existingFriendCode = data.friendCode;
      }
      await updateDoc(userDocRef, {
        displayName,
        language: safeLanguage,
        email,
        provider,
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

  return {
    uid,
    displayName,
    friendCode: existingFriendCode,
    provider,
    email,
    isAdmin,
    isPendingAdminVerification,
    friendRequestPolicy: existingPolicy,
  };
}

export async function deleteCurrentUserAccountAndData(
  account: SyncedUserAccount
): Promise<{ ok: true } | { ok: false; requiresRecentLogin?: boolean; error: string }> {
  const currentUser = auth.currentUser;
  if (!currentUser || currentUser.uid !== account.uid) {
    return { ok: false, error: 'You must be signed in to delete your account.' };
  }

  // Delete owner-scoped Firestore profile records (best-effort if a doc does not exist)
  const deletions: Promise<unknown>[] = [
    deleteDoc(doc(db, 'users', account.uid)).catch(() => undefined),
    deleteDoc(doc(db, 'publicProfiles', account.uid)).catch(() => undefined),
  ];
  if (account.friendCode) {
    deletions.push(deleteDoc(doc(db, 'friendCodes', account.friendCode)).catch(() => undefined));
  }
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
          'For security, Firebase requires a fresh sign-in before deleting your login credentials. Your profile data has been removed—please sign out, sign back in, and confirm deletion once more.',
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
