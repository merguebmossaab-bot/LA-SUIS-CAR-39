import type {
  AdminAuthConfig,
  EncryptedVaultEnvelope,
} from '../types/vehicle';

/**
 * Precomputed salted SHA-256 auth record for initial Admin access (zero plaintext PIN stored).
 */
export const DEFAULT_ADMIN_AUTH_CONFIG: AdminAuthConfig = {
  saltHex: '9f4c2a7e81b03d55e6a4c189f02d73b8',
  pinHashHex:
    'e42106610f5e1d7543daf4fb8e61b1a4c04cdb291d0170dd0aaabff8140c5a1e',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

const PBKDF2_ITERATIONS = 120_000;

function ensureSubtleCrypto(): SubtleCrypto {
  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    throw new Error('Web Crypto API is unavailable in this context.');
  }
  return window.crypto.subtle;
}

function bytesToHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const chunk = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...chunk);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function toArrayBuffer(view: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(view.byteLength);
  copy.set(view);
  return copy.buffer;
}

export function generateRandomSaltHex(byteLength = 16): string {
  const buf = new Uint8Array(byteLength);
  window.crypto.getRandomValues(buf);
  return bytesToHex(buf);
}

export async function hashPinWithSalt(
  pin: string,
  saltHex: string
): Promise<string> {
  const subtle = ensureSubtleCrypto();
  const encoder = new TextEncoder();
  const data = encoder.encode(`${saltHex}:${pin}`);
  const digest = await subtle.digest('SHA-256', toArrayBuffer(data));
  return bytesToHex(new Uint8Array(digest));
}

export function timingSafeEqualHex(a: string, b: string): boolean {
  const normA = a.trim().toLowerCase();
  const normB = b.trim().toLowerCase();
  if (normA.length === 0 || normA.length !== normB.length) return false;
  let diff = 0;
  for (let i = 0; i < normA.length; i += 1) {
    diff |= normA.charCodeAt(i) ^ normB.charCodeAt(i);
  }
  return diff === 0;
}

export async function verifyPinAgainstConfig(
  pin: string,
  config: AdminAuthConfig
): Promise<boolean> {
  const candidateHash = await hashPinWithSalt(pin, config.saltHex);
  return timingSafeEqualHex(candidateHash, config.pinHashHex);
}

export async function createAdminAuthConfig(
  newPin: string
): Promise<AdminAuthConfig> {
  const saltHex = generateRandomSaltHex(16);
  const pinHashHex = await hashPinWithSalt(newPin, saltHex);
  return {
    saltHex,
    pinHashHex,
    updatedAt: new Date().toISOString(),
  };
}

async function deriveAesGcmKey(
  pin: string,
  saltBytes: Uint8Array,
  usages: KeyUsage[]
): Promise<CryptoKey> {
  const subtle = ensureSubtleCrypto();
  const encoder = new TextEncoder();
  const keyMaterial = await subtle.importKey(
    'raw',
    toArrayBuffer(encoder.encode(pin)),
    { name: 'PBKDF2' },
    false,
    ['deriveKey']
  );

  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: toArrayBuffer(saltBytes),
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    usages
  );
}

export async function encryptPrivateJson<T>(
  payload: T,
  pin: string
): Promise<EncryptedVaultEnvelope> {
  const subtle = ensureSubtleCrypto();
  const salt = new Uint8Array(16);
  const iv = new Uint8Array(12);
  window.crypto.getRandomValues(salt);
  window.crypto.getRandomValues(iv);

  const aesKey = await deriveAesGcmKey(pin, salt, ['encrypt']);
  const encoded = new TextEncoder().encode(JSON.stringify(payload));
  const encryptedBuffer = await subtle.encrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv) },
    aesKey,
    toArrayBuffer(encoded)
  );

  return {
    v: 1,
    salt: bytesToBase64(salt),
    iv: bytesToBase64(iv),
    ciphertext: bytesToBase64(new Uint8Array(encryptedBuffer)),
  };
}

export async function decryptPrivateJson<T>(
  envelope: EncryptedVaultEnvelope,
  pin: string
): Promise<T> {
  const subtle = ensureSubtleCrypto();
  if (
    !envelope ||
    envelope.v !== 1 ||
    typeof envelope.salt !== 'string' ||
    typeof envelope.iv !== 'string' ||
    typeof envelope.ciphertext !== 'string'
  ) {
    throw new Error('Invalid encrypted vault format.');
  }

  const salt = base64ToBytes(envelope.salt);
  const iv = base64ToBytes(envelope.iv);
  const ciphertext = base64ToBytes(envelope.ciphertext);

  const aesKey = await deriveAesGcmKey(pin, salt, ['decrypt']);
  const decryptedBuffer = await subtle.decrypt(
    { name: 'AES-GCM', iv: toArrayBuffer(iv) },
    aesKey,
    toArrayBuffer(ciphertext)
  );

  const jsonText = new TextDecoder().decode(decryptedBuffer);
  return JSON.parse(jsonText) as T;
}
