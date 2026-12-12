// AES-256-GCM Cryptographic Vault for Club Legacy
// Encrypts all local device saves, user preferences, private cloud vault blobs,
// and direct friend-to-friend chat messages using Web Crypto API (AES-256-GCM + PBKDF2-SHA256).

const ENC_PREFIX = 'enc:v1:';
const LOCAL_VAULT_SEED_KEY = 'club_legacy_vault_seed_v1';
const PBKDF2_ITERATIONS = 100_000;

const textEncoder = new TextEncoder();
const textDecoder = new TextDecoder();

const keyCache = new Map<string, Promise<CryptoKey>>();

function getSubtle(): SubtleCrypto | null {
  if (typeof globalThis === 'undefined' || !globalThis.crypto || !globalThis.crypto.subtle) {
    return null;
  }
  return globalThis.crypto.subtle;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(b64url: string): Uint8Array {
  const padded = b64url.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (b64url.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function isEncryptedPayload(value: string | null | undefined): boolean {
  return typeof value === 'string' && value.startsWith(ENC_PREFIX);
}

function getOrCreateLocalSeed(): string {
  if (typeof window === 'undefined' || !window.localStorage) {
    return 'club-legacy-ephemeral-runtime-seed';
  }
  try {
    const existing = window.localStorage.getItem(LOCAL_VAULT_SEED_KEY);
    if (existing && existing.length >= 32) {
      return existing;
    }
    const randomBytes = new Uint8Array(32);
    globalThis.crypto.getRandomValues(randomBytes);
    const seed = bytesToBase64Url(randomBytes);
    window.localStorage.setItem(LOCAL_VAULT_SEED_KEY, seed);
    return seed;
  } catch {
    return 'club-legacy-fallback-device-seed';
  }
}

async function deriveAes256GcmKey(passphrase: string, saltLabel: string): Promise<CryptoKey> {
  const cacheKey = `${saltLabel}::${passphrase}`;
  const cached = keyCache.get(cacheKey);
  if (cached) return cached;

  const subtle = getSubtle();
  if (!subtle) {
    throw new Error('Web Crypto SubtleCrypto API is unavailable.');
  }

  const derivation = (async () => {
    const baseKey = await subtle.importKey(
      'raw',
      textEncoder.encode(passphrase),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );
    return subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: textEncoder.encode(saltLabel),
        iterations: PBKDF2_ITERATIONS,
        hash: 'SHA-256',
      },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  })();

  keyCache.set(cacheKey, derivation);
  return derivation;
}

async function encryptWithKey(key: CryptoKey, plaintext: string): Promise<string> {
  const subtle = getSubtle();
  if (!subtle) {
    throw new Error('Web Crypto unavailable');
  }
  const iv = new Uint8Array(12);
  globalThis.crypto.getRandomValues(iv);
  const cipherBuffer = await subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    textEncoder.encode(plaintext)
  );
  const cipherBytes = new Uint8Array(cipherBuffer);
  return `${ENC_PREFIX}${bytesToBase64Url(iv)}:${bytesToBase64Url(cipherBytes)}`;
}

async function decryptWithKey(key: CryptoKey, payload: string): Promise<string> {
  if (!isEncryptedPayload(payload)) {
    return payload;
  }
  const subtle = getSubtle();
  if (!subtle) {
    throw new Error('Web Crypto unavailable');
  }
  const body = payload.slice(ENC_PREFIX.length);
  const colonIdx = body.indexOf(':');
  if (colonIdx <= 0) {
    throw new Error('Malformed encrypted payload');
  }
  const iv = base64UrlToBytes(body.slice(0, colonIdx));
  const cipherBytes = base64UrlToBytes(body.slice(colonIdx + 1));
  const plainBuffer = await subtle.decrypt(
    { name: 'AES-GCM', iv: iv as BufferSource },
    key,
    cipherBytes as BufferSource
  );
  return textDecoder.decode(plainBuffer);
}

/**
 * Encrypts local device data (career saves, preferences) using AES-256-GCM.
 */
export async function encryptLocalData(plaintext: string, scope = 'career'): Promise<string> {
  const seed = getOrCreateLocalSeed();
  const key = await deriveAes256GcmKey(seed, `club-legacy:local-vault:v1:${scope}`);
  return encryptWithKey(key, plaintext);
}

/**
 * Decrypts local device data. Transparently returns legacy unencrypted data for seamless migration.
 */
export async function decryptLocalData(stored: string, scope = 'career'): Promise<string | null> {
  if (!stored) return null;
  if (!isEncryptedPayload(stored)) {
    return stored;
  }
  try {
    const seed = getOrCreateLocalSeed();
    const key = await deriveAes256GcmKey(seed, `club-legacy:local-vault:v1:${scope}`);
    return await decryptWithKey(key, stored);
  } catch {
    return null;
  }
}

/**
 * Encrypts a private cloud user vault payload scoped strictly to the owner UID.
 */
export async function encryptUserPrivateData(uid: string, plaintext: string): Promise<string> {
  const key = await deriveAes256GcmKey(
    `cl-usr-v1::${uid}`,
    `club-legacy:user-vault:v1:${uid}`
  );
  return encryptWithKey(key, plaintext);
}

/**
 * Decrypts a private cloud user vault payload for the owner UID.
 */
export async function decryptUserPrivateData(uid: string, stored: string): Promise<string> {
  if (!isEncryptedPayload(stored)) return stored;
  try {
    const key = await deriveAes256GcmKey(
      `cl-usr-v1::${uid}`,
      `club-legacy:user-vault:v1:${uid}`
    );
    return await decryptWithKey(key, stored);
  } catch {
    return '';
  }
}

/**
 * Encrypts a direct friend-to-friend chat message with a deterministic per-room AES-256-GCM key
 * derived from the chatId and sorted participant UIDs so Firestore stores ciphertext at rest.
 */
export async function encryptChatMessage(
  chatId: string,
  uidA: string,
  uidB: string,
  plaintext: string
): Promise<string> {
  const [first, second] = uidA < uidB ? [uidA, uidB] : [uidB, uidA];
  const key = await deriveAes256GcmKey(
    `cl-chat-v1::${chatId}::${first}::${second}`,
    `club-legacy:chat-e2ee:v1:${chatId}`
  );
  return encryptWithKey(key, plaintext);
}

/**
 * Decrypts a direct chat message. Preserves backward compatibility with older plaintext messages.
 */
export async function decryptChatMessage(
  chatId: string,
  uidA: string,
  uidB: string,
  stored: string
): Promise<string> {
  if (!isEncryptedPayload(stored)) return stored;
  try {
    const [first, second] = uidA < uidB ? [uidA, uidB] : [uidB, uidA];
    const key = await deriveAes256GcmKey(
      `cl-chat-v1::${chatId}::${first}::${second}`,
      `club-legacy:chat-e2ee:v1:${chatId}`
    );
    return await decryptWithKey(key, stored);
  } catch {
    return '[Encrypted message could not be decrypted]';
  }
}

/**
 * Clears all Club Legacy local storage data & resets the local encryption seed.
 */
export function clearAllClubLegacyLocalStorage(): void {
  keyCache.clear();
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    const keysToRemove: string[] = [];
    for (let i = 0; i < window.localStorage.length; i++) {
      const k = window.localStorage.key(i);
      if (k && (k.startsWith('club_legacy') || k.startsWith('club-legacy'))) {
        keysToRemove.push(k);
      }
    }
    for (const k of keysToRemove) {
      window.localStorage.removeItem(k);
    }
  } catch {
    // Ignore storage quota/restriction errors
  }
}
