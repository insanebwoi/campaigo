import type { Metadata } from "next";
import CanvasFonts from "@/components/seo/CanvasFonts";
import JsonLd from "@/components/seo/JsonLd";
import { absoluteUrl, pageMetadata, SITE_NAME, SITE_URL } from "@/lib/site";
import { campaignOgImage, campaignPath, getCampaignForSeo, isIndexable } from "@/lib/campaignSeo";

// Out-of-range timestamps would make toISOString() throw and crash the page
const isoDate = (ms?: number) => {
    if (typeof ms !== "number") return undefined;
    const d = new Date(ms);
    return Number.isNaN(d.getTime()) ? undefined : d.toISOString();
};

type Props = { params: Promise<{ id: string }>; children: React.ReactNode };

const describe = (name: string, description: string, fieldNames: string[]) => {
    if (description) return description.slice(0, 160);
    const fields = fieldNames.length ? ` Add your ${fieldNames.slice(0, 3).join(", ")} and` : " Personalise it and";
    return `${name}:${fields} download your own image in seconds with ${SITE_NAME}.`.slice(0, 160);
};

export async function generateMetadata({ params }: Omit<Props, "children">): Promise<Metadata> {
    const { id } = await params;
    const lookup = await getCampaignForSeo(id);

    if (lookup.status !== "found") {
        return pageMetadata({
            title: lookup.status === "private" ? "Private campaign" : "Campaign not found",
            description: `This ${SITE_NAME} campaign isn't available.`,
            path: `/c/${encodeURIComponent(id)}`,
            noindex: true,
        });
    }

    const campaign = lookup.campaign;
    const image = campaignOgImage(campaign);
    const meta = pageMetadata({
        title: `${campaign.name} – Create Your Personalised Image`,
        description: describe(campaign.name, campaign.description, campaign.fieldNames),
        path: campaignPath(campaign),
        noindex: !isIndexable(campaign),
        images: image ? [image] : undefined,
    });

    // Unlisted ("link") campaigns are still shared socially, so keep a canonical for previews.
    return { ...meta, alternates: { canonical: campaignPath(campaign) } };
}

export default async function CampaignLayout({ params, children }: Props) {
    const { id } = await params;
    const lookup = await getCampaignForSeo(id);
    const campaign = lookup.status === "found" && isIndexable(lookup.campaign) ? lookup.campaign : null;
    const image = campaign ? campaignOgImage(campaign) : null;

    return (
        <>
            <CanvasFonts />
            {campaign && (
                <JsonLd
                    data={{
                        "@context": "https://schema.org",
                        "@type": "WebPage",
                        "@id": `${absoluteUrl(campaignPath(campaign))}#webpage`,
                        url: absoluteUrl(campaignPath(campaign)),
                        name: campaign.name,
                        description: describe(campaign.name, campaign.description, campaign.fieldNames),
                        inLanguage: "en",
                        isPartOf: { "@id": `${SITE_URL}/#website` },
                        ...(isoDate(campaign.createdAt) && { datePublished: isoDate(campaign.createdAt) }),
                        ...(isoDate(campaign.updatedAt || campaign.createdAt) && {
                            dateModified: isoDate(campaign.updatedAt || campaign.createdAt),
                        }),
                        ...(image && {
                            primaryImageOfPage: { "@type": "ImageObject", url: image.url, ...(image.width && { width: image.width, height: image.height }) },
                        }),
                        potentialAction: {
                            "@type": "CreateAction",
                            name: `Create your ${campaign.name} image`,
                            target: absoluteUrl(campaignPath(campaign)),
                        },
                    }}
                />
            )}
            {children}
        </>
    );
}
