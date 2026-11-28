/**
 * API key helpers shared by the browser (key management page) and the server (API routes).
 *
 * Keys are stored in Firestore at `api_keys/{sha256(key)}`. The plaintext key is shown to the
 * user exactly once and never stored, and firestore.rules only allows reading a key document
 * by its ID — so you can look a key up only if you already hold it.
 */

export const API_KEY_PREFIX = 'cpg_';

export interface ApiKeyRecord {
    userId: string;
    name: string;
    preview: string;
    active: boolean;
    createdAt: number;
    usageCount?: number;
    lastUsedAt?: number | null;
}

/** 24 random bytes from the platform CSPRNG, hex encoded. */
export const generateApiKey = (): string => {
    const bytes = new Uint8Array(24);
    globalThis.crypto.getRandomValues(bytes);
    return API_KEY_PREFIX + Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
};

/** SHA-256 hex digest; works in browsers and in Node 18+. */
export const hashApiKey = async (key: string): Promise<string> => {
    const digest = await globalThis.crypto.subtle.digest('SHA-256', new TextEncoder().encode(key));
    return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
};

export const apiKeyPreview = (key: string): string => `${key.slice(0, 8)}…${key.slice(-4)}`;
