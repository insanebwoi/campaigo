import type { MetadataRoute } from 'next';
import { collection, getDocs, limit, query, where } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { absoluteUrl } from '@/lib/site';
import { campaignOgImage, campaignPath, isIndexable, toSeoData } from '@/lib/campaignSeo';

// Rebuild hourly so newly published public campaigns appear without a redeploy.
export const revalidate = 3600;

const STATIC_PAGES: { path: string; priority: number; changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] }[] = [
    { path: '/', priority: 1, changeFrequency: 'weekly' },
    { path: '/features', priority: 0.9, changeFrequency: 'monthly' },
    { path: '/subscription', priority: 0.9, changeFrequency: 'monthly' },
    { path: '/api-docs', priority: 0.7, changeFrequency: 'monthly' },
    { path: '/auth/signup', priority: 0.6, changeFrequency: 'yearly' },
    { path: '/contact', priority: 0.5, changeFrequency: 'yearly' },
    { path: '/privacy', priority: 0.3, changeFrequency: 'yearly' },
    { path: '/terms', priority: 0.3, changeFrequency: 'yearly' },
];

async function publicCampaignEntries(): Promise<MetadataRoute.Sitemap> {
    try {
        const snapshot = await getDocs(query(
            collection(db, 'campaigns'),
            where('visibility', '==', 'public'),
            limit(5000)
        ));
        return snapshot.docs
            .map((d) => toSeoData(d.id, d.data()))
            .filter(isIndexable)
            .map((c) => {
                const image = campaignOgImage(c);
                const modified = c.updatedAt || c.createdAt;
                return {
                    url: absoluteUrl(campaignPath(c)),
                    ...(modified && { lastModified: new Date(modified) }),
                    changeFrequency: 'monthly' as const,
                    priority: 0.6,
                    ...(image && { images: [image.url] }),
                };
            });
    } catch (error) {
        // Never fail the whole sitemap because campaigns couldn't be read
        console.error('Sitemap: could not load public campaigns', error);
        return [];
    }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const staticEntries = STATIC_PAGES.map((p) => ({
        url: absoluteUrl(p.path),
        changeFrequency: p.changeFrequency,
        priority: p.priority,
    }));
    return [...staticEntries, ...(await publicCampaignEntries())];
}
