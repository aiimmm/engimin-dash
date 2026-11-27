// ============================================================================
// LIB / API — Isomorphic AES-256-GCM Payload Encryption
// Purpose: Encrypts/decrypts JSON payloads between browser and Next.js /api/*
// Behavior: Active in production (NODE_ENV === "production") or when
//           NEXT_PUBLIC_API_ENCRYPTION === "true"; bypassed in development.
// ============================================================================

const DEFAULT_SECRET = "engimin-dash-api-payload-secret-v1";
const IV_BYTE_LENGTH = 12;

let cachedSecret = null;
let cachedKeyPromise = null;

export function isApiEncryptionEnabled() {
  return process.env.NODE_ENV === "production" || process.env.NEXT_PUBLIC_API_ENCRYPTION === "true";
}

function getSecret() {
  return process.env.NEXT_PUBLIC_API_CRYPTO_SECRET || DEFAULT_SECRET;
}

function bytesToBase64(bytes) {
  if (typeof Buffer !== "undefined") {
    return Buffer.from(bytes).toString("base64");
  }
  let binary = "";
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunkSize));
  }
  return btoa(binary);
}

function base64ToBytes(base64) {
  if (typeof Buffer !== "undefined") {
    return new Uint8Array(Buffer.from(base64, "base64"));
  }
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function getCryptoKey() {
  const secret = getSecret();
  if (cachedKeyPromise && cachedSecret === secret) {
    return cachedKeyPromise;
  }
  cachedSecret = secret;
  cachedKeyPromise = (async () => {
    const subtle = globalThis.crypto?.subtle;
    if (!subtle) {
      throw new Error("Web Crypto API is unavailable in this environment.");
    }
    const rawSecret = new TextEncoder().encode(secret);
    const hash = await subtle.digest("SHA-256", rawSecret);
    return subtle.importKey("raw", hash, { name: "AES-GCM" }, false, ["encrypt", "decrypt"]);
  })();
  return cachedKeyPromise;
}

export function isEncryptedEnvelope(value) {
  return Boolean(
    value &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    value.encrypted === true &&
    typeof value.payload === "string",
  );
}

export async function encryptApiPayload(data) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) return data;

  const key = await getCryptoKey();
  const iv = globalThis.crypto.getRandomValues(new Uint8Array(IV_BYTE_LENGTH));
  const plaintext = new TextEncoder().encode(JSON.stringify(data ?? null));
  const cipherBuffer = await subtle.encrypt({ name: "AES-GCM", iv }, key, plaintext);
  const cipherBytes = new Uint8Array(cipherBuffer);

  const combined = new Uint8Array(iv.length + cipherBytes.length);
  combined.set(iv, 0);
  combined.set(cipherBytes, iv.length);

  return {
    encrypted: true,
    payload: bytesToBase64(combined),
  };
}

export async function decryptApiPayload(payloadBase64) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error("Web Crypto API is unavailable in this environment.");
  }

  const combined = base64ToBytes(payloadBase64);
  const iv = combined.subarray(0, IV_BYTE_LENGTH);
  const cipherBytes = combined.subarray(IV_BYTE_LENGTH);

  const key = await getCryptoKey();
  const plainBuffer = await subtle.decrypt({ name: "AES-GCM", iv }, key, cipherBytes);
  const jsonText = new TextDecoder().decode(plainBuffer);
  return JSON.parse(jsonText);
}
