"use client";

import { useAuth } from "@/context/AuthContext";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, query, where, getDocs } from "firebase/firestore";

export default function SubscriptionGuard({ children }: { children: React.ReactNode }) {
    const { user, loading } = useAuth();
    const router = useRouter();
    const searchParams = useSearchParams();
    const [checkingCredits, setCheckingCredits] = useState(true);
    const [hasAccess, setHasAccess] = useState(false);

    useEffect(() => {
        const checkAccess = async () => {
            if (loading || !user) {
                setCheckingCredits(false);
                return;
            }

            // Check 1: Enterprise users always have access
            if (user.plan === 'enterprise') {
                setHasAccess(true);
                setCheckingCredits(false);
                return;
            }

            // Check 2: Active subscription (legacy model)
            const hasActiveSubscription = user.subscription?.status === 'active' && user.subscription.expiry > Date.now();
            if (hasActiveSubscription) {
                setHasAccess(true);
                setCheckingCredits(false);
                return;
            }

            // Check 3: Free plan in URL params - allow access for new free campaigns
            const planParam = searchParams.get('plan');
            if (planParam === 'free') {
                setHasAccess(true);
                setCheckingCredits(false);
                return;
            }

            // Check 4: Editing an existing campaign (campaignId in URL)
            const campaignId = searchParams.get('campaignId');
            if (campaignId) {
                // User is editing their existing campaign - allow access
                setHasAccess(true);
                setCheckingCredits(false);
                return;
            }

            // Check 5: Has unused approved credits (basic or pro)
            try {
                const proRequestsQuery = query(
                    collection(db, "proRequests"),
                    where("userId", "==", user.uid),
                    where("status", "==", "approved")
                );
                const snapshot = await getDocs(proRequestsQuery);

                let hasUnusedCredits = false;
                snapshot.forEach((doc) => {
                    if (!doc.data().usedAt) {
                        hasUnusedCredits = true;
                    }
                });

                if (hasUnusedCredits) {
                    setHasAccess(true);
                    setCheckingCredits(false);
                    return;
                }
            } catch (error) {
                console.error("Error checking credits:", error);
            }

            // No valid access - redirect to subscription
            setHasAccess(false);
            setCheckingCredits(false);
            router.push("/subscription");
        };

        checkAccess();
    }, [user, loading, router, searchParams]);

    if (loading || checkingCredits) {
        return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
    }

    if (!user) {
        return null; // ProtectedRoute should handle this, but just in case
    }

    if (!hasAccess) {
        return null;
    }

    return <>{children}</>;
}
