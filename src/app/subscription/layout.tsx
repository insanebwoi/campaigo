import type { Metadata } from "next";
import JsonLd from "@/components/seo/JsonLd";
import { breadcrumbJsonLd, pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
    title: "Pricing & Plans – Start Free",
    description: "Compare Campaigo plans and start free. Pay only for what you use, with no hidden fees. See what each plan includes for campaigns, downloads and API access.",
    path: "/subscription",
});

export default function SubscriptionLayout({ children }: { children: React.ReactNode }) {
    return (
        <>
            <JsonLd
                data={breadcrumbJsonLd([
                    { name: "Home", path: "/" },
                    { name: "Pricing", path: "/subscription" },
                ])}
            />
            {children}
        </>
    );
}
