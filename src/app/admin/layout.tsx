import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
    title: "Admin",
    description: "Campaigo administration.",
    path: "/admin",
    noindex: true,
});

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    return children;
}
