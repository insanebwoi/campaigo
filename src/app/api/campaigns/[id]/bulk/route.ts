export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { authorizeApiRequest, buildPrefilledUrl, createRateLimiter, errorResponse, loadCampaignForApi } from '@/lib/apiAuth';

// 5 bulk requests per minute per API key
const ratelimit = createRateLimiter(5, '1 m');

const fieldValue = z.union([z.string(), z.number(), z.boolean(), z.null()]);

const bulkSchema = z.object({
    rows: z
        .array(z.record(z.string(), fieldValue))
        .min(1, 'At least one row is required')
        .max(1000, 'Maximum 1000 rows allowed per request'),
});

// POST /api/campaigns/[id]/bulk - Bulk generate prefilled links
export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;

        const auth = await authorizeApiRequest(request, ratelimit, 'bulk');
        if ('response' in auth) return auth.response;

        let body: unknown;
        try {
            body = await request.json();
        } catch {
            return errorResponse(400, 'INVALID_BODY', 'Invalid JSON body');
        }

        const parsed = bulkSchema.safeParse(body);
        if (!parsed.success) {
            return errorResponse(400, 'VALIDATION_ERROR', 'Invalid rows payload', { details: parsed.error.issues });
        }
        const { rows } = parsed.data;

        const loaded = await loadCampaignForApi(id, auth.userId);
        if ('response' in loaded) return loaded.response;

        const origin = request.nextUrl.origin;
        const results = rows.map((row) => ({
            prefilledUrl: buildPrefilledUrl(origin, id, row),
            fields: row,
        }));

        return NextResponse.json({
            success: true,
            campaignId: id,
            count: results.length,
            results,
        });
    } catch (error) {
        console.error('Error in bulk API:', error);
        return errorResponse(500, 'INTERNAL_ERROR', 'Internal server error');
    }
}
