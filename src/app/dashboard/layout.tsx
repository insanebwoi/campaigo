import type { Metadata } from "next";
import CanvasFonts from "@/components/seo/CanvasFonts";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
    title: "Dashboard",
    description: "Manage your Campaigo campaigns, downloads and API keys.",
    path: "/dashboard",
    noindex: true,
});

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
    return (
        <>
            {/* The bulk-create tool renders the campaign canvas */}
            <CanvasFonts />
            {children}
        </>
    );
}
