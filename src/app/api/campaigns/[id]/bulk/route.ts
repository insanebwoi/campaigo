import { NextRequest, NextResponse } from 'next/server';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';

// Validate API key and get the associated user
async function validateApiKey(apiKey: string): Promise<{ valid: boolean; userId?: string; error?: string }> {
    if (!apiKey) {
        return { valid: false, error: 'API key is required' };
    }

    try {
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

// POST /api/campaigns/[id]/bulk - Bulk generate pre-filled links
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

        const validation = await validateApiKey(apiKey);
        if (!validation.valid) {
            return NextResponse.json(
                { error: validation.error, code: 'INVALID_API_KEY' },
                { status: 401 }
            );
        }

        const body = await request.json();
        const { rows } = body;

        if (!rows || !Array.isArray(rows)) {
            return NextResponse.json(
                { error: 'Rows array is required', code: 'MISSING_ROWS' },
                { status: 400 }
            );
        }

        const campaignRef = doc(db, 'campaigns', id);
        const campaignSnap = await getDoc(campaignRef);

        if (!campaignSnap.exists()) {
            return NextResponse.json(
                { error: 'Campaign not found', code: 'NOT_FOUND' },
                { status: 404 }
            );
        }

        const baseUrl = request.nextUrl.origin;

        const results = rows.map(row => {
            const prefilledParams = new URLSearchParams();
            prefilledParams.set('id', id);

            Object.entries(row).forEach(([key, value]) => {
                if (value !== null && value !== undefined) {
                    prefilledParams.set(`field_${key}`, String(value));
                }
            });

            return {
                prefilledUrl: `${baseUrl}/c?${prefilledParams.toString()}`,
                fields: row
            };
        });

        return NextResponse.json({
            success: true,
            campaignId: id,
            count: results.length,
            results
        });
    } catch (error) {
        console.error('Error in bulk API:', error);
        return NextResponse.json(
            { error: 'Internal server error', code: 'INTERNAL_ERROR' },
            { status: 500 }
        );
    }
}
