import type { Metadata } from "next";
import CanvasFonts from "@/components/seo/CanvasFonts";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
    title: "Campaign Builder",
    description: "Design a personalised campaign image with editable text and photo fields.",
    path: "/builder",
    noindex: true,
});

export default function BuilderLayout({ children }: { children: React.ReactNode }) {
    return (
        <>
            <CanvasFonts />
            {children}
        </>
    );
}
