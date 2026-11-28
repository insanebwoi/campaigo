import type { Metadata } from "next";
import HomePage from "@/components/home/HomePage";
import JsonLd from "@/components/seo/JsonLd";
import { pageMetadata, SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";

const base = pageMetadata({
    title: `${SITE_NAME} – ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    path: "/",
});

export const metadata: Metadata = {
    ...base,
    // Homepage uses the full title without the "| Campaigo" suffix
    title: { absolute: `${SITE_NAME} – ${SITE_TAGLINE}` },
};

const softwareJsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    "@id": `${SITE_URL}/#software`,
    name: SITE_NAME,
    url: SITE_URL,
    description: SITE_DESCRIPTION,
    applicationCategory: "DesignApplication",
    operatingSystem: "Web browser",
    publisher: { "@id": `${SITE_URL}/#organization` },
    offers: {
        "@type": "Offer",
        name: "Free plan",
        price: "0",
        priceCurrency: "INR",
        url: `${SITE_URL}/subscription`,
    },
    featureList: [
        "Drag-and-drop campaign image editor",
        "Editable text, number and photo fields",
        "Shareable campaign links with custom slugs",
        "Visitor photo upload with shape cropping",
        "Bulk link generation",
        "REST API for prefilled campaigns",
    ],
};

export default function Page() {
    return (
        <>
            <JsonLd data={softwareJsonLd} />
            <HomePage />
        </>
    );
}
