import type { Metadata } from "next";
import { pageMetadata } from "@/lib/site";

export const metadata: Metadata = pageMetadata({
    title: "Sign Up Free – Create Your First Campaign",
    description: "Create a free Campaigo account and design your first personalised campaign image in minutes. No design experience required.",
    path: "/auth/signup",
});

export default function AuthSignupLayout({ children }: { children: React.ReactNode }) {
    return children;
}
