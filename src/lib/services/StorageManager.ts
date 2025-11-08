// /src/lib/services/StorageManager.ts
// High-level storage utility with compression (pako), encryption (AES-GCM), and IndexedDB fallback.
// This exists to persist projects, settings, and API keys privately and efficiently.
// RELEVANT FILES: src/app/settings/page.tsx, src/lib/state/ThemeProvider.tsx, src/app/page.tsx
import localforage from "localforage";
import pako from "pako";

type StoredValue<T> = {
  version: number;
  compressed: boolean;
  encrypted: boolean;
  payload: T | string; // string when compressed/encrypted
};

type SetOptions = {
  compress?: boolean;
  encrypt?: boolean;
  version?: number;
};

type GetOptions = {
  decrypt?: boolean;
};

type UsageStats = {
  quota: number | null;
  usage: number | null;
};

const DEFAULT_VERSION = 1;
const ENCRYPTION_ALGO = "AES-GCM";
const ENCRYPTION_TAG_BYTES = 16;
const IV_BYTES = 12;
const TEXT_ENCODER = new TextEncoder();
const TEXT_DECODER = new TextDecoder();

// localforage configuration (IndexedDB-backed)
localforage.config({
  name: "EasyGraphDB",
  storeName: "kv",
  description: "EasyGraph application storage",
});

function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) binary += String.fromCharCode(bytes[i]);
  return btoa(binary);
}

function fromBase64(b64: string): ArrayBuffer {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

async function importKey(rawKey: ArrayBuffer): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", rawKey, ENCRYPTION_ALGO, false, ["encrypt", "decrypt"]);
}

async function deriveDeviceKey(): Promise<CryptoKey> {
  // Simple device-bound key: hash of userAgent + platform + language.
  // Not bulletproof, but improves secrecy for at-rest API keys.
  const seed = `${navigator.userAgent}|${navigator.platform}|${navigator.language}`;
  const data = TEXT_ENCODER.encode(seed);
  const hash = await crypto.subtle.digest("SHA-256", data);
  return importKey(hash);
}

async function encryptString(plaintext: string): Promise<string> {
  const key = await deriveDeviceKey();
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const enc = await crypto.subtle.encrypt(
    { name: ENCRYPTION_ALGO, iv },
    key,
    TEXT_ENCODER.encode(plaintext)
  );
  // Store iv + ciphertext in base64
  const combined = new Uint8Array(iv.byteLength + enc.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(enc), iv.byteLength);
  return toBase64(combined.buffer);
}

async function decryptString(cipherB64: string): Promise<string> {
  const key = await deriveDeviceKey();
  const combined = new Uint8Array(fromBase64(cipherB64));
  const iv = combined.slice(0, IV_BYTES);
  const data = combined.slice(IV_BYTES);
  const dec = await crypto.subtle.decrypt({ name: ENCRYPTION_ALGO, iv }, key, data);
  return TEXT_DECODER.decode(dec);
}

export const StorageManager = {
  async set<T>(key: string, value: T, options: SetOptions = {}): Promise<void> {
    const version = options.version ?? DEFAULT_VERSION;
    const shouldCompress = options.compress ?? false;
    const shouldEncrypt = options.encrypt ?? false;

    let serialized = JSON.stringify(value);

    // Compression
    let compressed = false;
    if (shouldCompress) {
      const gz = pako.gzip(serialized, { level: 6 });
      // Only keep compressed if we save >=20%
      const gzB64 = toBase64(gz.buffer);
      if (gzB64.length < serialized.length * 0.8) {
        serialized = gzB64;
        compressed = true;
      }
    }

    // Encryption
    let encrypted = false;
    if (shouldEncrypt) {
      serialized = await encryptString(serialized);
      encrypted = true;
    }

    const bundle: StoredValue<string> = {
      version,
      compressed,
      encrypted,
      payload: serialized,
    };

    // Heuristic: small values to localStorage, larger via IndexedDB
    const json = JSON.stringify(bundle);
    if (json.length < 100_000) {
      localStorage.setItem(key, json);
      return;
    }
    await localforage.setItem(key, json);
  },

  async get<T>(key: string, _options: GetOptions = {}): Promise<T | null> {
    const raw =
      localStorage.getItem(key) ??
      (await localforage.getItem<string>(key)) ??
      null;
    if (!raw) return null;

    let bundle: StoredValue<string>;
    try {
      bundle = JSON.parse(raw);
    } catch {
      // legacy or plain JSON
      return JSON.parse(raw) as T;
    }

    let serialized = bundle.payload as string;

    if (bundle.encrypted) {
      try {
        serialized = await decryptString(serialized);
      } catch {
        // corrupted or wrong device: clean up and fail closed
        await this.remove(key);
        throw new Error("Decryption failed; the stored value was removed.");
      }
    }

    if (bundle.compressed) {
      const arr = fromBase64(serialized);
      const gunzipped = pako.ungzip(new Uint8Array(arr));
      serialized = TEXT_DECODER.decode(gunzipped);
    }

    return JSON.parse(serialized) as T;
  },

  async remove(key: string): Promise<void> {
    localStorage.removeItem(key);
    await localforage.removeItem(key);
  },

  async clear(): Promise<void> {
    // Only clear our own keys from localStorage
    const keys: string[] = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (!k) continue;
      if (k.startsWith("eg_") || k.startsWith("EG_") || k.startsWith("easygraph_")) {
        keys.push(k);
      }
    }
    keys.forEach((k) => localStorage.removeItem(k));
    await localforage.clear();
  },

  async getUsageStats(): Promise<UsageStats> {
    if ("storage" in navigator && "estimate" in navigator.storage) {
      try {
        const est = await navigator.storage.estimate();
        return {
          quota: est.quota ?? null,
          usage: est.usage ?? null,
        };
      } catch {
        // no-op
      }
    }
    return { quota: null, usage: null };
  },
};

export type { SetOptions as StorageSetOptions, GetOptions as StorageGetOptions, UsageStats };


