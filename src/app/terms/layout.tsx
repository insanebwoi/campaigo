import type { Metadata } from "next";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
    title: "Terms of Service",
    description: "The terms and conditions for using Campaigo, the personalised campaign image platform.",
    path: "/terms",
});

export default function TermsLayout({ children }: { children: React.ReactNode }) {
    return (
        <>
            <JsonLd
                data={breadcrumbJsonLd([
                    { name: "Home", path: "/" },
                    { name: "Terms of Service", path: "/terms" },
                ])}
            />
            {children}
        </>
    );
}
