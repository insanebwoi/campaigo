import type { Metadata } from 'next';

/** Canonical origin. Set NEXT_PUBLIC_SITE_URL when the site moves to a custom domain. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || 'https://campaigoo.vercel.app').replace(/\/+$/, '');
export const SITE_NAME = 'Campaigo';
export const SITE_TAGLINE = 'Dynamic Image Generation Platform';
export const SITE_DESCRIPTION =
    'Create personalised campaign images in minutes. Design a template with editable text and photo fields, share one link, and let every visitor generate and download their own branded graphic.';

export const DEFAULT_OG_IMAGE = {
    url: '/og-image.png',
    width: 960,
    height: 540,
    alt: 'Campaigo – create personalised campaign images from one shareable link',
};

export const absoluteUrl = (path = '/') => `${SITE_URL}${path.startsWith('/') ? path : `/${path}`}`;

interface PageMetadataInput {
    title: string;
    description: string;
    path: string;
    /** Keep out of search results (app screens, auth, unlisted content). */
    noindex?: boolean;
    images?: { url: string; width?: number; height?: number; alt?: string }[];
}

/**
 * Per-page metadata with a self-referencing canonical, Open Graph and Twitter cards.
 * Child openGraph/twitter objects replace the parent's, so images are always included here.
 */
export function pageMetadata({ title, description, path, noindex, images }: PageMetadataInput): Metadata {
    const ogImages = images ?? [DEFAULT_OG_IMAGE];
    return {
        title,
        description,
        // Noindexed pages get no canonical (child routes would otherwise inherit the parent's)
        alternates: noindex ? undefined : { canonical: path },
        openGraph: {
            type: 'website',
            siteName: SITE_NAME,
            locale: 'en_US',
            url: path,
            title,
            description,
            images: ogImages,
        },
        twitter: {
            card: 'summary_large_image',
            title,
            description,
            images: ogImages.map((i) => i.url),
        },
        robots: noindex
            ? { index: false, follow: false, googleBot: { index: false, follow: false } }
            : undefined,
    };
}

/** Breadcrumb trail for BreadcrumbList structured data. */
export const breadcrumbJsonLd = (trail: { name: string; path: string }[]) => ({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: trail.map((item, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: item.name,
        item: absoluteUrl(item.path),
    })),
});
