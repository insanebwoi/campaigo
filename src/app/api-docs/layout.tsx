import type { Metadata } from "next";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
    title: "API Documentation – Generate Campaign Images Programmatically",
    description: "Use the Campaigo REST API to read campaign fields, prefill values and generate personalised campaign links in bulk. Authentication, endpoints and code examples.",
    path: "/api-docs",
});

export default function ApiDocsLayout({ children }: { children: React.ReactNode }) {
    return (
        <>
            <JsonLd
                data={breadcrumbJsonLd([
                    { name: "Home", path: "/" },
                    { name: "API Documentation", path: "/api-docs" },
                ])}
            />
            {children}
        </>
    );
}
