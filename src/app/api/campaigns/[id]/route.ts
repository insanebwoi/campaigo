import { NextRequest, NextResponse } from 'next/server';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';

// Validate API key and get the associated user
async function validateApiKey(apiKey: string): Promise<{ valid: boolean; userId?: string; error?: string }> {
    if (!apiKey) {
        return { valid: false, error: 'API key is required' };
    }

    try {
        // Query api_keys collection to find the key
        const apiKeysRef = collection(db, 'api_keys');
        const q = query(apiKeysRef, where('key', '==', apiKey), where('active', '==', true));
        const snapshot = await getDocs(q);

        if (snapshot.empty) {
            return { valid: false, error: 'Invalid or inactive API key' };
        }

        const keyDoc = snapshot.docs[0];
        const keyData = keyDoc.data();

        return { valid: true, userId: keyData.userId };
    } catch (error) {
        console.error('Error validating API key:', error);
        return { valid: false, error: 'Failed to validate API key' };
    }
}

// GET /api/campaigns/[id] - Get campaign details and fields
export async function GET(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const apiKey = request.headers.get('x-api-key') || request.nextUrl.searchParams.get('api_key');

        if (!apiKey) {
            return NextResponse.json(
                { error: 'API key is required', code: 'MISSING_API_KEY' },
                { status: 401 }
            );
        }

        // Validate API key
        const validation = await validateApiKey(apiKey);
        if (!validation.valid) {
            return NextResponse.json(
                { error: validation.error, code: 'INVALID_API_KEY' },
                { status: 401 }
            );
        }

        // Fetch campaign
        const campaignRef = doc(db, 'campaigns', id);
        const campaignSnap = await getDoc(campaignRef);

        if (!campaignSnap.exists()) {
            return NextResponse.json(
                { error: 'Campaign not found', code: 'NOT_FOUND' },
                { status: 404 }
            );
        }

        const campaign = campaignSnap.data();

        // Check if campaign belongs to the API key owner or is public
        if (campaign.visibility === 'private' && campaign.userId !== validation.userId) {
            return NextResponse.json(
                { error: 'Access denied to this campaign', code: 'ACCESS_DENIED' },
                { status: 403 }
            );
        }

        // Extract fields from campaign elements
        const fields = campaign.elements
            ?.filter((el: any) => el.fieldName)
            .reduce((acc: any[], el: any) => {
                // Deduplicate by fieldName
                if (!acc.find((f: any) => f.fieldName === el.fieldName)) {
                    acc.push({
                        fieldName: el.fieldName,
                        type: el.type,
                        required: el.type !== 'image', // Images are optional
                        defaultValue: el.value || el.src || null,
                        // Image-specific properties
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
                        acc[f.fieldName] = f.type === 'image' ? 'IMAGE_URL_OR_BASE64' : 'VALUE';
                        return acc;
                    }, {}),
                },
            },
        });
    } catch (error) {
        console.error('Error fetching campaign:', error);
        return NextResponse.json(
            { error: 'Internal server error', code: 'INTERNAL_ERROR' },
            { status: 500 }
        );
    }
}
