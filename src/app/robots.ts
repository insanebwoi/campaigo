import type { MetadataRoute } from 'next';
import { absoluteUrl } from '@/lib/site';

export default function robots(): MetadataRoute.Robots {
    return {
        rules: [
            {
                // All crawlers, including AI search crawlers (GPTBot, ClaudeBot, PerplexityBot,
                // Google-Extended), may read the public marketing pages and public campaigns.
                userAgent: '*',
                allow: '/',
                // Signed-in app screens and the JSON API have nothing to index.
                disallow: ['/admin', '/dashboard', '/builder', '/api/'],
            },
        ],
        sitemap: absoluteUrl('/sitemap.xml'),
    };
}
