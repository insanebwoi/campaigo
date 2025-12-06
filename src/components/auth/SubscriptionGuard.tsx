"use client";

import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function SubscriptionGuard({ children }: { children: React.ReactNode }) {
    const { user, loading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!loading && user) {
            const hasActiveSubscription = user.subscription?.status === 'active' && user.subscription.expiry > Date.now();
            if (!hasActiveSubscription) {
                router.push("/subscription");
            }
        }
    }, [user, loading, router]);

    if (loading) {
        return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
    }

    if (!user) {
        return null; // ProtectedRoute should handle this, but just in case
    }

    const hasActiveSubscription = user.subscription?.status === 'active' && user.subscription.expiry > Date.now();
    if (!hasActiveSubscription) {
        return null;
    }

    return <>{children}</>;
}
