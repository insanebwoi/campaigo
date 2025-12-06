"use client";

import { useState, useEffect } from "react";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { db } from "@/lib/firebase";
import { collection, getDocs, orderBy, query } from "firebase/firestore";
import { Campaign } from "@/types";
import Link from "next/link";

export default function CampaignsOverview() {
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const fetchCampaigns = async () => {
            try {
                const q = query(collection(db, "campaigns"), orderBy("createdAt", "desc"));
                const querySnapshot = await getDocs(q);
                const list: Campaign[] = [];
                querySnapshot.forEach((doc) => {
                    list.push({ id: doc.id, ...doc.data() } as Campaign);
                });
                setCampaigns(list);
            } catch (error) {
                console.error("Error fetching campaigns:", error);
            } finally {
                setLoading(false);
            }
        };

        fetchCampaigns();
    }, []);

    return (
        <ProtectedRoute requireAdmin={true}>
            <div className="min-h-screen bg-gray-100 p-8">
                <h1 className="text-3xl font-bold mb-8 text-gray-900">Campaigns Overview</h1>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    {loading ? (
                        <p>Loading...</p>
                    ) : campaigns.map((camp) => (
                        <div key={camp.id} className="bg-white rounded-lg shadow overflow-hidden">
                            <img src={camp.baseImageUrl} alt="Campaign" className="w-full h-48 object-cover opacity-50" />
                            <div className="p-4">
                                <p className="text-sm text-gray-500 mb-2">ID: {camp.id}</p>
                                <p className="text-sm text-gray-500 mb-2">User: {camp.userId}</p>
                                <p className="text-xs text-gray-400 mb-4">{new Date(camp.createdAt).toLocaleString()}</p>
                                <Link href={`/c/${camp.id}`} className="text-blue-600 hover:underline text-sm">
                                    View Campaign &rarr;
                                </Link>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </ProtectedRoute>
    );
}
