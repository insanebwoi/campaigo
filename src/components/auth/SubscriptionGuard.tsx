"use client";

import { useAuth } from "@/context/AuthContext";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { collection, query, where, getDocs } from "firebase/firestore";
import { creditPlan } from "@/lib/plans";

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

            // Check 3: Editing an existing campaign (ownership is checked by the builder and firestore.rules)
            const campaignId = searchParams.get('campaignId');
            if (campaignId) {
                setHasAccess(true);
                setCheckingCredits(false);
                return;
            }

            // Check 4: New free campaign (the builder defaults to free when no plan is given)
            const planParam = searchParams.get('plan') || 'free';
            if (planParam === 'free') {
                setHasAccess(true);
                setCheckingCredits(false);
                return;
            }

            // Check 5: New paid campaign — needs an unused approved credit for that exact plan
            try {
                const proRequestsQuery = query(
                    collection(db, "proRequests"),
                    where("userId", "==", user.uid),
                    where("status", "==", "approved")
                );
                const snapshot = await getDocs(proRequestsQuery);

                let hasUnusedCredits = false;
                snapshot.forEach((doc) => {
                    const data = doc.data();
                    if (!data.usedAt && creditPlan(data) === planParam) {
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
