import { NextRequest, NextResponse } from 'next/server';
import { collection, addDoc, query, where, getDocs, doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import crypto from 'crypto';

// Generate a secure API key
function generateApiKey(): string {
    const prefix = 'cpg_'; // Campaigo prefix
    const randomBytes = crypto.randomBytes(24).toString('hex');
    return `${prefix}${randomBytes}`;
}

// POST /api/keys - Create a new API key
export async function POST(request: NextRequest) {
    try {
        const body = await request.json();
        const { userId, name } = body;

        if (!userId) {
            return NextResponse.json(
                { error: 'User ID is required', code: 'MISSING_USER_ID' },
                { status: 400 }
            );
        }

        // Generate new API key
        const apiKey = generateApiKey();
        const now = new Date().toISOString();

        // Store in Firebase
        const apiKeyDoc = await addDoc(collection(db, 'api_keys'), {
            key: apiKey,
            userId,
            name: name || 'Default API Key',
            active: true,
            createdAt: now,
            lastUsedAt: null,
            usageCount: 0,
        });

        return NextResponse.json({
            success: true,
            apiKey: {
                id: apiKeyDoc.id,
                key: apiKey,
                name: name || 'Default API Key',
                createdAt: now,
            },
            message: 'API key created successfully. Store this key securely - it will not be shown again.',
        });
    } catch (error) {
        console.error('Error creating API key:', error);
        return NextResponse.json(
            { error: 'Failed to create API key', code: 'INTERNAL_ERROR' },
            { status: 500 }
        );
    }
}

// GET /api/keys - List user's API keys
export async function GET(request: NextRequest) {
    try {
        const userId = request.nextUrl.searchParams.get('userId');

        if (!userId) {
            return NextResponse.json(
                { error: 'User ID is required', code: 'MISSING_USER_ID' },
                { status: 400 }
            );
        }

        // Query API keys for this user
        const apiKeysRef = collection(db, 'api_keys');
        const q = query(apiKeysRef, where('userId', '==', userId));
        const snapshot = await getDocs(q);

        const keys = snapshot.docs.map(doc => {
            const data = doc.data();
            return {
                id: doc.id,
                name: data.name,
                // Only show last 4 characters of key for security
                keyPreview: `${data.key.substring(0, 4)}...${data.key.slice(-4)}`,
                active: data.active,
                createdAt: data.createdAt,
                lastUsedAt: data.lastUsedAt,
                usageCount: data.usageCount,
            };
        });

        return NextResponse.json({
            success: true,
            keys,
        });
    } catch (error) {
        console.error('Error fetching API keys:', error);
        return NextResponse.json(
            { error: 'Failed to fetch API keys', code: 'INTERNAL_ERROR' },
            { status: 500 }
        );
    }
}

// DELETE /api/keys - Revoke an API key
export async function DELETE(request: NextRequest) {
    try {
        const body = await request.json();
        const { keyId, userId } = body;

        if (!keyId || !userId) {
            return NextResponse.json(
                { error: 'Key ID and User ID are required', code: 'MISSING_PARAMS' },
                { status: 400 }
            );
        }

        // Verify ownership before deleting
        const keyRef = doc(db, 'api_keys', keyId);
        const keyDoc = await getDocs(query(collection(db, 'api_keys'), where('userId', '==', userId)));

        const keyToDelete = keyDoc.docs.find(d => d.id === keyId);
        if (!keyToDelete) {
            return NextResponse.json(
                { error: 'API key not found or access denied', code: 'NOT_FOUND' },
                { status: 404 }
            );
        }

        // Delete the key
        await deleteDoc(keyRef);

        return NextResponse.json({
            success: true,
            message: 'API key revoked successfully',
        });
    } catch (error) {
        console.error('Error revoking API key:', error);
        return NextResponse.json(
            { error: 'Failed to revoke API key', code: 'INTERNAL_ERROR' },
            { status: 500 }
        );
    }
}

// PATCH /api/keys - Toggle API key status
export async function PATCH(request: NextRequest) {
    try {
        const body = await request.json();
        const { keyId, userId, active } = body;

        if (!keyId || !userId || active === undefined) {
            return NextResponse.json(
                { error: 'Key ID, User ID, and active status are required', code: 'MISSING_PARAMS' },
                { status: 400 }
            );
        }

        // Verify ownership before updating
        const keyDoc = await getDocs(query(collection(db, 'api_keys'), where('userId', '==', userId)));

        const keyToUpdate = keyDoc.docs.find(d => d.id === keyId);
        if (!keyToUpdate) {
            return NextResponse.json(
                { error: 'API key not found or access denied', code: 'NOT_FOUND' },
                { status: 404 }
            );
        }

        // Update the key status
        const keyRef = doc(db, 'api_keys', keyId);
        await updateDoc(keyRef, { active: Boolean(active) });

        return NextResponse.json({
            success: true,
            message: `API key ${active ? 'activated' : 'deactivated'} successfully`,
        });
    } catch (error) {
        console.error('Error updating API key:', error);
        return NextResponse.json(
            { error: 'Failed to update API key', code: 'INTERNAL_ERROR' },
            { status: 500 }
        );
    }
}
