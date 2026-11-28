import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
    title: "Log In",
    description: "Log in to your Campaigo account to manage your campaigns.",
    path: "/auth/login",
    noindex: true,
});

export default function AuthLoginLayout({ children }: { children: React.ReactNode }) {
    return children;
}
