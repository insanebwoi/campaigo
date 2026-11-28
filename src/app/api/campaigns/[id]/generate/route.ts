export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { authorizeApiRequest, buildPrefilledUrl, createRateLimiter, errorResponse, loadCampaignForApi } from '@/lib/apiAuth';

// 20 generations per minute per API key
const ratelimit = createRateLimiter(20, '1 m');

const fieldValue = z.union([z.string(), z.number(), z.boolean()]);

const generateSchema = z.object({
    fields: z.record(z.string(), fieldValue).refine((data) => Object.keys(data).length > 0, {
        message: 'Fields object cannot be empty',
    }),
});

// POST /api/campaigns/[id]/generate - Prepare a campaign with provided field values
export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;

        const auth = await authorizeApiRequest(request, ratelimit, 'gen');
        if ('response' in auth) return auth.response;

        let body: unknown;
        try {
            body = await request.json();
        } catch {
            return errorResponse(400, 'INVALID_BODY', 'Invalid JSON body');
        }

        const parsed = generateSchema.safeParse(body);
        if (!parsed.success) {
            return errorResponse(400, 'VALIDATION_ERROR', 'Invalid payload structure', { details: parsed.error.issues });
        }
        const fieldValues = parsed.data.fields;

        const loaded = await loadCampaignForApi(id, auth.userId);
        if ('response' in loaded) return loaded.response;
        const { campaign } = loaded;

        // Apply provided field values to the campaign elements
        const updatedElements = (campaign.elements as any[] | undefined)?.map((el) => {
            if (el.fieldName && fieldValues[el.fieldName] !== undefined) {
                if (el.type === 'text' || el.type === 'number') {
                    return { ...el, value: String(fieldValues[el.fieldName]) };
                } else if (el.type === 'image') {
                    return { ...el, src: String(fieldValues[el.fieldName]) };
                }
            }
            return el;
        }) || [];

        const origin = request.nextUrl.origin;

        // Note: server-side image rendering would need a headless browser.
        // We return a prefilled viewer link plus the resolved elements for client-side rendering.
        return NextResponse.json({
            success: true,
            message: 'Campaign prepared with provided field values',
            publicUrl: buildPrefilledUrl(origin, id, {}),
            prefilledUrl: buildPrefilledUrl(origin, id, fieldValues),
            campaign: {
                id,
                name: campaign.name,
                baseImageUrl: campaign.baseImageUrl,
                canvasWidth: campaign.canvasWidth,
                canvasHeight: campaign.canvasHeight,
            },
            elements: updatedElements,
            instructions: {
                option1: 'Open prefilledUrl in a browser to see the campaign with the values filled in',
                option2: 'Use the elements array to render the campaign in your own canvas implementation',
                option3: 'For automated image generation, render prefilledUrl in a headless browser and capture it',
            },
        });
    } catch (error) {
        console.error('Error generating campaign:', error);
        return errorResponse(500, 'INTERNAL_ERROR', 'Internal server error');
    }
}
