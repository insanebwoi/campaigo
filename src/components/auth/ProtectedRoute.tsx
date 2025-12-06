"use client";

import { useAuth } from "@/context/AuthContext";
import { useRouter } from "next/navigation";
import { useEffect } from "react";

export default function ProtectedRoute({ children, requireAdmin = false }: { children: React.ReactNode, requireAdmin?: boolean }) {
    const { user, loading } = useAuth();
    const router = useRouter();

    useEffect(() => {
        if (!loading) {
            if (!user) {
                router.push("/auth/login");
            } else if (requireAdmin && user.role !== 'admin') {
                router.push("/dashboard"); // Or some unauthorized page
            }
        }
    }, [user, loading, router, requireAdmin]);

    if (loading) {
        return <div className="flex items-center justify-center min-h-screen">Loading...</div>;
    }

    if (!user) {
        return null;
    }

    if (requireAdmin && user.role !== 'admin') {
        return null;
    }

    return <>{children}</>;
}
