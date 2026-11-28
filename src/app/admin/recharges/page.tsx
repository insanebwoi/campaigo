"use client";

import { useState, useEffect } from "react";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { db } from "@/lib/firebase";
import { collection, getDocs, query, orderBy, updateDoc, doc, increment, runTransaction } from "firebase/firestore";
import Link from "next/link";
import toast from "react-hot-toast";
import {
    ArrowLeft, Check, X, Clock, RefreshCw, Search, Download, Zap,
    ChevronDown, ExternalLink
} from "lucide-react";

interface RechargeRequest {
    id: string;
    userId: string;
    userEmail: string;
    userName: string;
    campaignId: string;
    campaignName: string;
    plan: string;
    downloads: number;
    amount: number;
    transactionId: string;
    status: 'pending' | 'approved' | 'rejected';
    createdAt: any;
    approvedAt?: any;
    approvedBy?: string;
}

export default function AdminRecharges() {
    const { user } = useAuth();
    const { isDark, theme } = useTheme();
    const [requests, setRequests] = useState<RechargeRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [processing, setProcessing] = useState<string | null>(null);
    const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
    const [searchQuery, setSearchQuery] = useState("");

    const fetchRequests = async () => {
        try {
            const q = query(
                collection(db, "rechargeRequests"),
                orderBy("createdAt", "desc")
            );
            const querySnapshot = await getDocs(q);
            const list: RechargeRequest[] = [];
            querySnapshot.forEach((doc) => {
                list.push({ id: doc.id, ...doc.data() } as RechargeRequest);
            });
            setRequests(list);
        } catch (error) {
            console.error("Error fetching recharge requests:", error);
            toast.error("Failed to load requests");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRequests();
    }, []);

    const handleApprove = async (request: RechargeRequest) => {
        if (!user) return;
        setProcessing(request.id);

        try {
            // Approve atomically and only once, so a double click can't add the downloads twice.
            await runTransaction(db, async (tx) => {
                const requestRef = doc(db, "rechargeRequests", request.id);
                const campaignRef = doc(db, "campaigns", request.campaignId);
                const [requestSnap, campaignSnap] = await Promise.all([tx.get(requestRef), tx.get(campaignRef)]);

                if (!requestSnap.exists()) throw new Error("Request no longer exists");
                if (requestSnap.data().status === 'approved') throw new Error("Request is already approved");
                if (!campaignSnap.exists()) throw new Error("Campaign not found");

                tx.update(campaignRef, { downloadLimit: increment(requestSnap.data().downloads) });
                tx.update(requestRef, {
                    status: 'approved',
                    approvedAt: new Date(),
                    approvedBy: user.email
                });
            });

            toast.success(`Added ${request.downloads} downloads to campaign!`);
            fetchRequests();
        } catch (error) {
            console.error("Error approving request:", error);
            toast.error(error instanceof Error ? error.message : "Failed to approve request");
        } finally {
            setProcessing(null);
        }
    };

    const handleReject = async (request: RechargeRequest) => {
        if (!user) return;
        setProcessing(request.id);

        try {
            await updateDoc(doc(db, "rechargeRequests", request.id), {
                status: 'rejected',
                rejectedAt: new Date(),
                rejectedBy: user.email
            });

            toast.success("Request rejected");
            fetchRequests();
        } catch (error) {
            console.error("Error rejecting request:", error);
            toast.error("Failed to reject request");
        } finally {
            setProcessing(null);
        }
    };

    const formatDate = (timestamp: any) => {
        if (!timestamp) return 'N/A';
        const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
        return date.toLocaleDateString('en-IN', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    };

    const filteredRequests = requests.filter(r => {
        const matchesFilter = filter === 'all' || r.status === filter;
        const matchesSearch = searchQuery === '' ||
            r.userEmail?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            r.campaignName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
            r.transactionId?.toLowerCase().includes(searchQuery.toLowerCase());
        return matchesFilter && matchesSearch;
    });

    const stats = {
        pending: requests.filter(r => r.status === 'pending').length,
        approved: requests.filter(r => r.status === 'approved').length,
        rejected: requests.filter(r => r.status === 'rejected').length,
        totalRevenue: requests.filter(r => r.status === 'approved').reduce((sum, r) => sum + r.amount, 0)
    };

    return (
        <ProtectedRoute requireAdmin>
            <div className={`min-h-screen ${theme.bg}`}>
                {/* Header */}
                <div className={`border-b ${theme.border} ${theme.bgSecondary}`}>
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <Link href="/admin" className={`p-2 rounded-lg ${theme.buttonSecondary} ${theme.buttonSecondaryHover}`}>
                                    <ArrowLeft className={`w-5 h-5 ${theme.text}`} />
                                </Link>
                                <div>
                                    <h1 className={`text-2xl font-bold ${theme.text}`}>Recharge Requests</h1>
                                    <p className={theme.textMuted}>Manage download recharge payments</p>
                                </div>
                            </div>
                            <button
                                onClick={fetchRequests}
                                className={`p-2 rounded-lg ${theme.buttonSecondary} ${theme.buttonSecondaryHover}`}
                            >
                                <RefreshCw className={`w-5 h-5 ${theme.text}`} />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Content */}
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
                    {/* Stats */}
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                        <div className={`${theme.card} border ${theme.border} rounded-xl p-4`}>
                            <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-lg ${isDark ? 'bg-amber-500/10' : 'bg-amber-50'} flex items-center justify-center`}>
                                    <Clock className={`w-5 h-5 ${isDark ? 'text-amber-400' : 'text-amber-600'}`} />
                                </div>
                                <div>
                                    <p className={`text-2xl font-bold ${theme.text}`}>{stats.pending}</p>
                                    <p className={`text-xs ${theme.textMuted}`}>Pending</p>
                                </div>
                            </div>
                        </div>
                        <div className={`${theme.card} border ${theme.border} rounded-xl p-4`}>
                            <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-lg ${isDark ? 'bg-green-500/10' : 'bg-green-50'} flex items-center justify-center`}>
                                    <Check className={`w-5 h-5 ${isDark ? 'text-green-400' : 'text-green-600'}`} />
                                </div>
                                <div>
                                    <p className={`text-2xl font-bold ${theme.text}`}>{stats.approved}</p>
                                    <p className={`text-xs ${theme.textMuted}`}>Approved</p>
                                </div>
                            </div>
                        </div>
                        <div className={`${theme.card} border ${theme.border} rounded-xl p-4`}>
                            <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-lg ${isDark ? 'bg-red-500/10' : 'bg-red-50'} flex items-center justify-center`}>
                                    <X className={`w-5 h-5 ${isDark ? 'text-red-400' : 'text-red-600'}`} />
                                </div>
                                <div>
                                    <p className={`text-2xl font-bold ${theme.text}`}>{stats.rejected}</p>
                                    <p className={`text-xs ${theme.textMuted}`}>Rejected</p>
                                </div>
                            </div>
                        </div>
                        <div className={`${theme.card} border ${theme.border} rounded-xl p-4`}>
                            <div className="flex items-center gap-3">
                                <div className={`w-10 h-10 rounded-lg ${isDark ? 'bg-emerald-500/10' : 'bg-emerald-50'} flex items-center justify-center`}>
                                    <Zap className={`w-5 h-5 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`} />
                                </div>
                                <div>
                                    <p className={`text-2xl font-bold ${theme.text}`}>₹{stats.totalRevenue}</p>
                                    <p className={`text-xs ${theme.textMuted}`}>Revenue</p>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Filters */}
                    <div className="flex flex-col sm:flex-row gap-4 mb-6">
                        <div className="relative flex-1">
                            <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 ${theme.textMuted}`} />
                            <input
                                type="text"
                                placeholder="Search by email, campaign, or transaction ID..."
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                className={`w-full pl-10 pr-4 py-2.5 rounded-xl border ${theme.border} ${theme.bgSecondary} ${theme.text} focus:ring-2 focus:ring-amber-500 focus:border-transparent`}
                            />
                        </div>
                        <div className="flex gap-2">
                            {(['all', 'pending', 'approved', 'rejected'] as const).map((status) => (
                                <button
                                    key={status}
                                    onClick={() => setFilter(status)}
                                    className={`px-4 py-2 rounded-lg text-sm font-medium capitalize transition-colors ${filter === status
                                        ? 'bg-amber-500 text-white'
                                        : `${theme.buttonSecondary} ${theme.text} ${theme.buttonSecondaryHover}`
                                        }`}
                                >
                                    {status}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Table */}
                    {loading ? (
                        <div className="flex items-center justify-center py-20">
                            <div className="w-10 h-10 border-4 border-gray-200 border-t-amber-500 rounded-full animate-spin"></div>
                        </div>
                    ) : filteredRequests.length === 0 ? (
                        <div className={`text-center py-20 ${theme.card} border ${theme.border} rounded-2xl`}>
                            <Download className={`w-12 h-12 mx-auto mb-4 ${theme.textMuted}`} />
                            <p className={`font-medium ${theme.text}`}>No recharge requests found</p>
                            <p className={theme.textMuted}>Requests will appear here when users request download recharges</p>
                        </div>
                    ) : (
                        <div className={`${theme.card} border ${theme.border} rounded-2xl overflow-hidden`}>
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead className={isDark ? 'bg-white/5' : 'bg-gray-50'}>
                                        <tr>
                                            <th className={`px-6 py-4 text-left text-xs font-semibold ${theme.textMuted} uppercase tracking-wider`}>User</th>
                                            <th className={`px-6 py-4 text-left text-xs font-semibold ${theme.textMuted} uppercase tracking-wider`}>Campaign</th>
                                            <th className={`px-6 py-4 text-left text-xs font-semibold ${theme.textMuted} uppercase tracking-wider`}>Plan</th>
                                            <th className={`px-6 py-4 text-left text-xs font-semibold ${theme.textMuted} uppercase tracking-wider`}>Transaction ID</th>
                                            <th className={`px-6 py-4 text-left text-xs font-semibold ${theme.textMuted} uppercase tracking-wider`}>Date</th>
                                            <th className={`px-6 py-4 text-left text-xs font-semibold ${theme.textMuted} uppercase tracking-wider`}>Status</th>
                                            <th className={`px-6 py-4 text-right text-xs font-semibold ${theme.textMuted} uppercase tracking-wider`}>Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-200 dark:divide-gray-700">
                                        {filteredRequests.map((request) => (
                                            <tr key={request.id} className={isDark ? 'hover:bg-white/5' : 'hover:bg-gray-50'}>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div>
                                                        <p className={`font-medium ${theme.text}`}>{request.userName || 'Unknown'}</p>
                                                        <p className={`text-xs ${theme.textMuted}`}>{request.userEmail}</p>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div className="flex items-center gap-2">
                                                        <span className={`font-medium ${theme.text}`}>{request.campaignName}</span>
                                                        <Link
                                                            href={`/c/${request.campaignId}`}
                                                            target="_blank"
                                                            className={`p-1 rounded ${theme.buttonSecondary} ${theme.buttonSecondaryHover}`}
                                                        >
                                                            <ExternalLink className="w-3 h-3" />
                                                        </Link>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <div>
                                                        <p className={`font-bold text-amber-500`}>₹{request.amount}</p>
                                                        <p className={`text-xs ${theme.textMuted}`}>{request.downloads} downloads</p>
                                                    </div>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <code className={`text-sm px-2 py-1 rounded ${isDark ? 'bg-white/10' : 'bg-gray-100'} ${theme.text}`}>
                                                        {request.transactionId}
                                                    </code>
                                                </td>
                                                <td className={`px-6 py-4 whitespace-nowrap text-sm ${theme.textMuted}`}>
                                                    {formatDate(request.createdAt)}
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap">
                                                    <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${request.status === 'approved'
                                                        ? 'bg-green-100 text-green-700 dark:bg-green-500/20 dark:text-green-400'
                                                        : request.status === 'rejected'
                                                            ? 'bg-red-100 text-red-700 dark:bg-red-500/20 dark:text-red-400'
                                                            : 'bg-amber-100 text-amber-700 dark:bg-amber-500/20 dark:text-amber-400'
                                                        }`}>
                                                        {request.status.charAt(0).toUpperCase() + request.status.slice(1)}
                                                    </span>
                                                </td>
                                                <td className="px-6 py-4 whitespace-nowrap text-right">
                                                    {request.status === 'pending' && (
                                                        <div className="flex items-center justify-end gap-2">
                                                            <button
                                                                onClick={() => handleApprove(request)}
                                                                disabled={!!processing}
                                                                className="px-3 py-1.5 bg-green-500 text-white rounded-lg text-sm font-medium hover:bg-green-600 transition-colors disabled:opacity-50"
                                                            >
                                                                {processing === request.id ? (
                                                                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                                                ) : (
                                                                    <Check className="w-4 h-4" />
                                                                )}
                                                            </button>
                                                            <button
                                                                onClick={() => handleReject(request)}
                                                                disabled={!!processing}
                                                                className="px-3 py-1.5 bg-red-500 text-white rounded-lg text-sm font-medium hover:bg-red-600 transition-colors disabled:opacity-50"
                                                            >
                                                                <X className="w-4 h-4" />
                                                            </button>
                                                        </div>
                                                    )}
                                                    {request.status !== 'pending' && (
                                                        <span className={`text-xs ${theme.textMuted}`}>
                                                            {request.approvedBy || '-'}
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            </div>
        </ProtectedRoute>
    );
}
