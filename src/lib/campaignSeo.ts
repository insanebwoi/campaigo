import { cache } from 'react';
import { collection, doc, getDoc, getDocs, limit, query, where, type DocumentData } from 'firebase/firestore';
import { db } from '@/lib/firebase';

export interface CampaignSeoData {
    id: string;
    name: string;
    description: string;
    baseImageUrl: string | null;
    canvasWidth?: number;
    canvasHeight?: number;
    visibility: 'public' | 'link' | 'private';
    customSlug?: string;
    createdAt?: number;
    updatedAt?: number;
    expired: boolean;
    fieldNames: string[];
}

export type CampaignLookup =
    | { status: 'found'; campaign: CampaignSeoData }
    | { status: 'private' }
    | { status: 'missing' };

export const toSeoData = (id: string, data: DocumentData): CampaignSeoData => ({
    id,
    name: (data.name || '').trim() || 'Personalised campaign',
    description: (data.description || '').trim(),
    baseImageUrl: typeof data.baseImageUrl === 'string' && /^https?:\/\//.test(data.baseImageUrl) ? data.baseImageUrl : null,
    canvasWidth: data.canvasWidth,
    canvasHeight: data.canvasHeight,
    visibility: data.visibility === 'public' || data.visibility === 'private' ? data.visibility : 'link',
    customSlug: data.customSlug || undefined,
    createdAt: typeof data.createdAt === 'number' ? data.createdAt : undefined,
    updatedAt: typeof data.updatedAt === 'number' ? data.updatedAt : undefined,
    expired: data.plan === 'free' && typeof data.expiresAt === 'number' && Date.now() > data.expiresAt,
    fieldNames: Array.isArray(data.elements)
        ? [...new Set(data.elements.map((el: { fieldName?: unknown }) => el?.fieldName).filter((n: unknown): n is string => typeof n === 'string' && n !== ''))]
        : [],
});

/**
 * Server-side lookup mirroring the viewer: by document ID first, then by custom slug.
 * Cached per request so generateMetadata and the layout share one read.
 */
export const getCampaignForSeo = cache(async (idOrSlug: string): Promise<CampaignLookup> => {
    try {
        const snap = await getDoc(doc(db, 'campaigns', idOrSlug));
        if (snap.exists()) {
            const campaign = toSeoData(snap.id, snap.data());
            return campaign.visibility === 'private' ? { status: 'private' } : { status: 'found', campaign };
        }

        const bySlug = await getDocs(query(
            collection(db, 'campaigns'),
            where('customSlug', '==', idOrSlug),
            where('visibility', 'in', ['public', 'link']),
            limit(1)
        ));
        if (!bySlug.empty) {
            return { status: 'found', campaign: toSeoData(bySlug.docs[0].id, bySlug.docs[0].data()) };
        }
        return { status: 'missing' };
    } catch (error) {
        // firestore.rules hide private campaigns from unauthenticated reads
        if ((error as { code?: string })?.code === 'permission-denied') return { status: 'private' };
        console.error('Campaign SEO lookup failed:', error);
        return { status: 'missing' };
    }
});

/** Canonical path: the custom slug when set, otherwise the document ID. */
export const campaignPath = (c: Pick<CampaignSeoData, 'id' | 'customSlug'>) =>
    `/c/${encodeURIComponent(c.customSlug || c.id)}`;

/** Only public, unexpired campaigns belong in search results; "link" campaigns are unlisted. */
export const isIndexable = (c: CampaignSeoData) => c.visibility === 'public' && !c.expired;

/**
 * 1200×630 social preview from the campaign's base image. Cloudinary URLs are cropped
 * server-side; other hosts are used as-is.
 */
export const campaignOgImage = (c: CampaignSeoData) => {
    if (!c.baseImageUrl) return null;
    const match = c.baseImageUrl.match(/^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(.+)$/);
    if (match) {
        return {
            url: `${match[1]}c_fill,g_auto,w_1200,h_630,f_jpg,q_auto/${match[2]}`,
            width: 1200,
            height: 630,
            alt: c.name,
        };
    }
    return {
        url: c.baseImageUrl,
        ...(c.canvasWidth && c.canvasHeight ? { width: c.canvasWidth, height: c.canvasHeight } : {}),
        alt: c.name,
    };
};
