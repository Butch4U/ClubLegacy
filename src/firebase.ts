import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  User,
} from 'firebase/auth';
import {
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

export interface SyncedUserAccount {
  uid: string;
  displayName: string;
  friendCode: string;
  provider: LoginProviderTag;
  email: string;
  isAdmin: boolean;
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
  const displayName = (user.displayName || user.email?.split('@')[0] || 'Manager').slice(0, 75);
  const safeClubName = (clubName || 'Free Agent').slice(0, 75);
  const email = (user.email || '').slice(0, 190);
  const friendCode = deriveFriendCode(uid);
  const isAdmin = Boolean(user.email === 'devilz4thewin@gmail.com' && user.emailVerified);

  const userDocRef = doc(db, 'users', uid);
  const publicDocRef = doc(db, 'publicProfiles', uid);

  let existingFriendCode = friendCode;
  let existingPolicy: FriendRequestPolicy = 'everyone';

  // Data Minimization: store ONLY essential account sign-in fields on users/{uid}
  try {
    const snap = await getDoc(userDocRef);
    if (!snap.exists()) {
      await setDoc(userDocRef, {
        uid,
        email,
        displayName,
        friendCode,
        language,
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
        language,
        email,
        provider,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `users/${uid}`);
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
    handleFirestoreError(err, OperationType.WRITE, `publicProfiles/${uid}`);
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
    // Ignore friendCode update if doc belongs to another colliding code; fallback safely
    console.warn('Friend code sync notice:', err);
  }

  return {
    uid,
    displayName,
    friendCode: existingFriendCode,
    provider,
    email,
    isAdmin,
    friendRequestPolicy: existingPolicy,
  };
}
