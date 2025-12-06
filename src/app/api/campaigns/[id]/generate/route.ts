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

// POST /api/campaigns/[id]/generate - Generate image with provided field values
export async function POST(
    request: NextRequest,
    { params }: { params: Promise<{ id: string }> }
) {
    try {
        const { id } = await params;
        const apiKey = request.headers.get('x-api-key');

        if (!apiKey) {
            return NextResponse.json(
                { error: 'API key is required in x-api-key header', code: 'MISSING_API_KEY' },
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

        // Parse request body
        let body;
        try {
            body = await request.json();
        } catch {
            return NextResponse.json(
                { error: 'Invalid JSON body', code: 'INVALID_BODY' },
                { status: 400 }
            );
        }

        const { fields: fieldValues } = body;

        if (!fieldValues || typeof fieldValues !== 'object') {
            return NextResponse.json(
                { error: 'Fields object is required', code: 'MISSING_FIELDS' },
                { status: 400 }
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

        // Update elements with provided field values
        const updatedElements = campaign.elements?.map((el: any) => {
            if (el.fieldName && fieldValues[el.fieldName] !== undefined) {
                if (el.type === 'text' || el.type === 'number') {
                    return { ...el, value: String(fieldValues[el.fieldName]) };
                } else if (el.type === 'image') {
                    return { ...el, src: fieldValues[el.fieldName] };
                }
            }
            return el;
        }) || [];

        // Generate public URL with pre-filled values
        const baseUrl = request.nextUrl.origin;
        const publicUrl = `${baseUrl}/c?id=${id}`;

        // Create a data URL for the generate page with pre-filled values
        const prefilledParams = new URLSearchParams();
        prefilledParams.set('id', id);

        // Encode field values for URL
        Object.entries(fieldValues).forEach(([key, value]) => {
            if (typeof value === 'string') {
                prefilledParams.set(`field_${key}`, value);
            }
        });

        const prefilledUrl = `${baseUrl}/c?${prefilledParams.toString()}`;

        // Return the response with generation info
        // Note: Server-side image generation would require a headless browser like Puppeteer
        // For now, we return the pre-filled URL and campaign data for client-side rendering
        return NextResponse.json({
            success: true,
            message: 'Campaign prepared with provided field values',
            publicUrl,
            prefilledUrl,
            campaign: {
                id,
                name: campaign.name,
                baseImageUrl: campaign.baseImageUrl,
                canvasWidth: campaign.canvasWidth,
                canvasHeight: campaign.canvasHeight,
            },
            elements: updatedElements,
            // Instructions for client-side generation
            instructions: {
                option1: 'Use the prefilledUrl to open the campaign with pre-filled values in a browser',
                option2: 'Use the elements array to render the campaign in your own canvas implementation',
                option3: 'For automated image generation, consider using a headless browser to render the publicUrl and capture the result',
            },
        });
    } catch (error) {
        console.error('Error generating campaign:', error);
        return NextResponse.json(
            { error: 'Internal server error', code: 'INTERNAL_ERROR' },
            { status: 500 }
        );
    }
}
