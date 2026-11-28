import type { Metadata } from "next";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
    title: "Contact Us",
    description: "Questions about Campaigo or enterprise pricing? Get in touch with the Campaigo team by phone, email or the contact form.",
    path: "/contact",
});

export default function ContactLayout({ children }: { children: React.ReactNode }) {
    return (
        <>
            <JsonLd
                data={breadcrumbJsonLd([
                    { name: "Home", path: "/" },
                    { name: "Contact", path: "/contact" },
                ])}
            />
            {children}
        </>
    );
}
