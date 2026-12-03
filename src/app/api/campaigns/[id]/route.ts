export const dynamic = 'force-dynamic';
import { NextRequest, NextResponse } from 'next/server';
import { authorizeApiRequest, createRateLimiter, errorResponse, loadCampaignForApi } from '@/lib/apiAuth';

// 60 reads per minute per API key
const ratelimit = createRateLimiter(60, '1 m');

// GET /api/campaigns/[id] - Get campaign details and fields
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;

        const auth = await authorizeApiRequest(request, ratelimit, 'campaign', { allowQueryParam: true });
        if ('response' in auth) return auth.response;

        const loaded = await loadCampaignForApi(id, auth.userId);
        if ('response' in loaded) return loaded.response;
        const { campaign } = loaded;

        // Extract fields from campaign elements, deduplicated by fieldName
        const fields = (campaign.elements as any[] | undefined)
            ?.filter((el) => el.fieldName && !el.hidden)
            .reduce((acc: any[], el) => {
                if (!acc.find((f) => f.fieldName === el.fieldName)) {
                    acc.push({
                        fieldName: el.fieldName,
                        type: el.type,
                        required: el.type !== 'image', // Images are optional
                        defaultValue: el.value || el.src || null,
                        ...(el.type === 'image' && {
                            width: el.width,
                            height: el.height,
                            cropShape: el.cropShape || 'rectangle',
                            borderRadius: el.borderRadius || 0,
                        }),
                    });
                }
                return acc;
            }, []) || [];

        return NextResponse.json({
            success: true,
            campaign: {
                id,
                name: campaign.name,
                description: campaign.description,
                visibility: campaign.visibility,
                baseImageUrl: campaign.baseImageUrl,
                canvasWidth: campaign.canvasWidth,
                canvasHeight: campaign.canvasHeight,
            },
            fields,
            apiEndpoint: {
                generate: `/api/campaigns/${id}/generate`,
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'x-api-key': 'YOUR_API_KEY',
                },
                body: {
                    fields: fields.reduce((acc: any, f: any) => {
                        acc[f.fieldName] = f.type === 'image' ? 'IMAGE_URL' : 'VALUE';
                        return acc;
                    }, {}),
                },
            },
        });
    } catch (error) {
        console.error('Error fetching campaign:', error);
        return errorResponse(500, 'INTERNAL_ERROR', 'Internal server error');
    }
}
