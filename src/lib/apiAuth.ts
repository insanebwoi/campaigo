import { NextRequest, NextResponse } from 'next/server';
import { doc, getDoc } from 'firebase/firestore';
import { Ratelimit } from '@upstash/ratelimit';
import { Redis } from '@upstash/redis';
import { db } from '@/lib/firebase';
import { hashApiKey } from '@/lib/apiKeys';

type Duration = Parameters<typeof Ratelimit.slidingWindow>[1];

/** Sliding-window limiter, or null when Upstash isn't configured (e.g. local dev). */
export const createRateLimiter = (requests: number, window: Duration): Ratelimit | null => {
    if (!process.env.UPSTASH_REDIS_REST_URL || !process.env.UPSTASH_REDIS_REST_TOKEN) return null;
    try {
        return new Ratelimit({
            redis: Redis.fromEnv(),
            limiter: Ratelimit.slidingWindow(requests, window),
            analytics: true,
        });
    } catch (error) {
        console.warn('Upstash rate limiter could not be created:', error);
        return null;
    }
};

export const errorResponse = (status: number, code: string, error: string, extra?: Record<string, unknown>) =>
    NextResponse.json({ error, code, ...extra }, { status });

/**
 * Rate-limits the request, then validates its API key.
 * Returns the key owner's userId, or a ready-to-return error response.
 */
export async function authorizeApiRequest(
    request: NextRequest,
    limiter: Ratelimit | null,
    bucket: string,
    { allowQueryParam = false }: { allowQueryParam?: boolean } = {}
): Promise<{ userId: string } | { response: NextResponse }> {
    const apiKey =
        request.headers.get('x-api-key') ||
        (allowQueryParam ? request.nextUrl.searchParams.get('api_key') : null);
    const keyHash = apiKey ? await hashApiKey(apiKey) : null;

    if (limiter) {
        const ip = request.headers.get('x-forwarded-for')?.split(',')[0]?.trim() || 'anon';
        const { success } = await limiter.limit(`${bucket}_${keyHash ?? ip}`);
        if (!success) return { response: errorResponse(429, 'RATE_LIMITED', 'Too Many Requests') };
    }

    if (!keyHash) {
        return { response: errorResponse(401, 'MISSING_API_KEY', 'API key is required in the x-api-key header') };
    }

    try {
        const keySnap = await getDoc(doc(db, 'api_keys', keyHash));
        if (!keySnap.exists() || keySnap.data().active !== true) {
            return { response: errorResponse(401, 'INVALID_API_KEY', 'Invalid or inactive API key') };
        }
        return { userId: keySnap.data().userId };
    } catch (error) {
        console.error('Error validating API key:', error);
        return { response: errorResponse(500, 'INTERNAL_ERROR', 'Failed to validate API key') };
    }
}

/**
 * Loads a campaign the API key owner may use. Private campaigns are hidden by
 * firestore.rules (this server reads Firestore without a user session), so they come back as 403.
 */
export async function loadCampaignForApi(id: string, userId: string) {
    try {
        const snap = await getDoc(doc(db, 'campaigns', id));
        if (!snap.exists()) return { response: errorResponse(404, 'NOT_FOUND', 'Campaign not found') };
        const campaign = snap.data();
        if (campaign.visibility === 'private' && campaign.userId !== userId) {
            return { response: errorResponse(403, 'ACCESS_DENIED', 'Access denied to this campaign') };
        }
        return { campaign };
    } catch (error) {
        if ((error as { code?: string })?.code === 'permission-denied') {
            return {
                response: errorResponse(403, 'ACCESS_DENIED', 'This campaign is private. Set its visibility to "link" or "public" to use it through the API.'),
            };
        }
        throw error;
    }
}

/** Builds the public viewer link with values prefilled as ?field_<name>=value. */
export const buildPrefilledUrl = (origin: string, id: string, fields: Record<string, unknown>) => {
    const params = new URLSearchParams();
    Object.entries(fields).forEach(([key, value]) => {
        if (value !== null && value !== undefined && typeof value !== 'object') {
            params.set(`field_${key}`, String(value));
        }
    });
    const qs = params.toString();
    return `${origin}/c/${encodeURIComponent(id)}${qs ? `?${qs}` : ''}`;
};
