import type { Metadata } from "next";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
    title: "Privacy Policy",
    description: "How Campaigo collects, uses and protects your data, including uploaded images and account information.",
    path: "/privacy",
});

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
    return (
        <>
            <JsonLd
                data={breadcrumbJsonLd([
                    { name: "Home", path: "/" },
                    { name: "Privacy Policy", path: "/privacy" },
                ])}
            />
            {children}
        </>
    );
}
