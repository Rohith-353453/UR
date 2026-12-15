/**
 * Web Crypto API utility for optional local AES-GCM (256-bit) encryption.
 * Key derivation uses PBKDF2-SHA256 with a random 16-byte salt and 150,000 iterations.
 * Keys remain strictly in memory while the vault is unlocked and are never stored on disk.
 */

const PBKDF2_ITERATIONS = 150_000;
const VERIFIER_PLAINTEXT = 'MYSPACE_VAULT_VERIFIED_V1';

function getSubtleCrypto(): SubtleCrypto {
  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    throw new Error(
      'Web Crypto API is unavailable. Ensure MySpace is served over HTTPS or localhost.'
    );
  }
  return window.crypto.subtle;
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

export function base64ToBytes(base64: string): Uint8Array<ArrayBuffer> {
  const binary = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(binary.length));
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function generateSaltBase64(): string {
  const salt = new Uint8Array(new ArrayBuffer(16));
  window.crypto.getRandomValues(salt);
  return bytesToBase64(salt);
}

export async function deriveVaultKey(
  passphrase: string,
  saltBase64: string
): Promise<CryptoKey> {
  const subtle = getSubtleCrypto();
  const encoder = new TextEncoder();
  const baseKey = await subtle.importKey(
    'raw',
    encoder.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey']
  );

  const saltBytes = base64ToBytes(saltBase64);

  return subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: saltBytes,
      iterations: PBKDF2_ITERATIONS,
      hash: 'SHA-256',
    },
    baseKey,
    {
      name: 'AES-GCM',
      length: 256,
    },
    false,
    ['encrypt', 'decrypt']
  );
}

export async function encryptJson<T>(
  data: T,
  key: CryptoKey
): Promise<{ cipher: string; iv: string }> {
  const subtle = getSubtleCrypto();
  const iv = new Uint8Array(new ArrayBuffer(12));
  window.crypto.getRandomValues(iv);
  const encoded = new TextEncoder().encode(JSON.stringify(data));

  const encrypted = await subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    encoded
  );

  return {
    cipher: bytesToBase64(new Uint8Array(encrypted)),
    iv: bytesToBase64(iv),
  };
}

export async function decryptJson<T>(
  cipherBase64: string,
  ivBase64: string,
  key: CryptoKey
): Promise<T> {
  const subtle = getSubtleCrypto();
  const iv = base64ToBytes(ivBase64);
  const cipherBytes = base64ToBytes(cipherBase64);

  const decrypted = await subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    cipherBytes
  );

  const json = new TextDecoder().decode(decrypted);
  return JSON.parse(json) as T;
}

export async function encryptArrayBuffer(
  buffer: ArrayBuffer,
  key: CryptoKey
): Promise<{ encryptedBytes: ArrayBuffer; iv: string }> {
  const subtle = getSubtleCrypto();
  const iv = new Uint8Array(new ArrayBuffer(12));
  window.crypto.getRandomValues(iv);

  const encryptedBytes = await subtle.encrypt(
    { name: 'AES-GCM', iv },
    key,
    buffer
  );

  return {
    encryptedBytes,
    iv: bytesToBase64(iv),
  };
}

export async function decryptArrayBuffer(
  encryptedBytes: ArrayBuffer,
  ivBase64: string,
  key: CryptoKey
): Promise<ArrayBuffer> {
  const subtle = getSubtleCrypto();
  const iv = base64ToBytes(ivBase64);

  return subtle.decrypt(
    { name: 'AES-GCM', iv },
    key,
    encryptedBytes
  );
}

export async function createVaultVerifier(
  key: CryptoKey
): Promise<{ verifierCipher: string; verifierIv: string }> {
  const { cipher, iv } = await encryptJson({ tag: VERIFIER_PLAINTEXT }, key);
  return { verifierCipher: cipher, verifierIv: iv };
}

export async function verifyVaultKey(
  key: CryptoKey,
  verifierCipher: string,
  verifierIv: string
): Promise<boolean> {
  try {
    const result = await decryptJson<{ tag: string }>(
      verifierCipher,
      verifierIv,
      key
    );
    return result.tag === VERIFIER_PLAINTEXT;
  } catch {
    return false;
  }
}
