import type { Metadata } from "next";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
    title: "Features – Campaign Image Builder, Shareable Links & API",
    description: "Everything you need to create personalised campaign images: a drag-and-drop editor, editable text and photo fields, shape cropping, custom share links, bulk link generation and a REST API.",
    path: "/features",
});

export default function FeaturesLayout({ children }: { children: React.ReactNode }) {
    return (
        <>
            <JsonLd
                data={breadcrumbJsonLd([
                    { name: "Home", path: "/" },
                    { name: "Features", path: "/features" },
                ])}
            />
            {children}
        </>
    );
}
