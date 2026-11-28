"use client";

import { useState, useEffect } from "react";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { db } from "@/lib/firebase";
import { collection, getDocs, query, orderBy, updateDoc, doc, deleteDoc, runTransaction } from "firebase/firestore";
import { creditPlan, higherPlan } from "@/lib/plans";
import Link from "next/link";
import toast from "react-hot-toast";
import {
    ArrowLeft, CheckCircle, XCircle, Clock, User, Mail, CreditCard,
    Calendar, Loader2, RefreshCw, Search, Filter
} from "lucide-react";

interface ProRequest {
    id: string;
    userId: string;
    userEmail: string;
    userName: string;
    transactionLast4: string;
    amount: number;
    plan?: 'basic' | 'pro';
    status: 'pending' | 'approved' | 'rejected';
    createdAt: number;
    approvedAt?: number;
    approvedBy?: string;
}

export default function ProApprovalsPage() {
    const { user } = useAuth();
    const { isDark, theme } = useTheme();
    const [requests, setRequests] = useState<ProRequest[]>([]);
    const [loading, setLoading] = useState(true);
    const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
    const [searchQuery, setSearchQuery] = useState('');
    const [processingId, setProcessingId] = useState<string | null>(null);

    const fetchRequests = async () => {
        setLoading(true);
        try {
            const q = query(collection(db, "proRequests"), orderBy("createdAt", "desc"));
            const snapshot = await getDocs(q);
            const data: ProRequest[] = [];
            snapshot.forEach((doc) => {
                data.push({ id: doc.id, ...doc.data() } as ProRequest);
            });
            setRequests(data);
        } catch (error) {
            console.error("Error fetching requests:", error);
            toast.error("Failed to load requests");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchRequests();
    }, []);

    const handleApprove = async (request: ProRequest) => {
        if (!user) return;
        setProcessingId(request.id);

        try {
            // Approve atomically and only once; never downgrade the user's plan
            // (approving a Basic credit used to overwrite everyone to 'pro').
            await runTransaction(db, async (tx) => {
                const requestRef = doc(db, "proRequests", request.id);
                const userRef = doc(db, "users", request.userId);
                const [requestSnap, userSnap] = await Promise.all([tx.get(requestRef), tx.get(userRef)]);

                if (!requestSnap.exists()) throw new Error("Request no longer exists");
                if (requestSnap.data().status === 'approved') throw new Error("Request is already approved");

                tx.update(requestRef, {
                    status: 'approved',
                    approvedAt: Date.now(),
                    approvedBy: user.email
                });

                const nextPlan = higherPlan(userSnap.exists() ? userSnap.data().plan : undefined, creditPlan(requestSnap.data()));
                tx.set(userRef, { plan: nextPlan }, { merge: true });
            });

            toast.success(`Approved request for ${request.userEmail}`);
            fetchRequests();
        } catch (error) {
            console.error("Error approving request:", error);
            toast.error(error instanceof Error ? error.message : "Failed to approve request");
        } finally {
            setProcessingId(null);
        }
    };

    const handleReject = async (request: ProRequest) => {
        setProcessingId(request.id);

        try {
            await updateDoc(doc(db, "proRequests", request.id), {
                status: 'rejected',
                rejectedAt: Date.now(),
                rejectedBy: user?.email
            });

            toast.success(`Rejected request for ${request.userEmail}`);
            fetchRequests();
        } catch (error) {
            console.error("Error rejecting request:", error);
            toast.error("Failed to reject request");
        } finally {
            setProcessingId(null);
        }
    };

    const handleDelete = async (requestId: string) => {
        if (!confirm('Are you sure you want to delete this request?')) return;

        try {
            await deleteDoc(doc(db, "proRequests", requestId));
            toast.success('Request deleted');
            fetchRequests();
        } catch (error) {
            console.error("Error deleting request:", error);
            toast.error("Failed to delete request");
        }
    };

    const filteredRequests = requests
        .filter(r => filter === 'all' || r.status === filter)
        .filter(r =>
            r.userEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
            r.userName.toLowerCase().includes(searchQuery.toLowerCase()) ||
            r.transactionLast4.includes(searchQuery)
        );

    const pendingCount = requests.filter(r => r.status === 'pending').length;

    const getStatusBadge = (status: string) => {
        switch (status) {
            case 'approved':
                return <span className="px-2 py-1 text-xs font-medium bg-green-500/10 text-green-500 rounded-full flex items-center gap-1"><CheckCircle className="w-3 h-3" /> Approved</span>;
            case 'rejected':
                return <span className="px-2 py-1 text-xs font-medium bg-red-500/10 text-red-500 rounded-full flex items-center gap-1"><XCircle className="w-3 h-3" /> Rejected</span>;
            default:
                return <span className="px-2 py-1 text-xs font-medium bg-amber-500/10 text-amber-500 rounded-full flex items-center gap-1"><Clock className="w-3 h-3" /> Pending</span>;
        }
    };

    return (
        <ProtectedRoute requireAdmin>
            <div className={`min-h-screen ${theme.bg}`}>
                {/* Header */}
                <nav className={`sticky top-0 z-50 ${theme.card} border-b ${theme.border} backdrop-blur-xl`}>
                    <div className="max-w-7xl mx-auto px-4 sm:px-6">
                        <div className="flex items-center justify-between h-16">
                            <div className="flex items-center gap-4">
                                <Link
                                    href="/admin"
                                    className={`p-2 rounded-lg ${theme.bgSecondary} ${theme.textSecondary} hover:${theme.text} transition-colors`}
                                >
                                    <ArrowLeft className="w-5 h-5" />
                                </Link>
                                <div>
                                    <h1 className={`text-xl font-bold ${theme.text}`}>Pro Approvals</h1>
                                    <p className={`text-xs ${theme.textMuted}`}>Manage campaign upgrade requests</p>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                {pendingCount > 0 && (
                                    <span className="px-3 py-1 bg-amber-500 text-white text-sm font-bold rounded-full">
                                        {pendingCount} Pending
                                    </span>
                                )}
                                <button
                                    onClick={fetchRequests}
                                    disabled={loading}
                                    className={`p-2 rounded-lg ${theme.bgSecondary} ${theme.textSecondary} hover:${theme.text} transition-colors`}
                                >
                                    <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
                                </button>
                            </div>
                        </div>
                    </div>
                </nav>

                <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
                    {/* Filters */}
                    <div className="flex flex-col sm:flex-row gap-4 mb-6">
                        <div className="flex-1 relative">
                            <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 ${theme.textMuted}`} />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search by email, name, or transaction ID..."
                                className={`w-full pl-10 pr-4 py-3 rounded-xl border ${theme.border} ${theme.bgSecondary} ${theme.text} focus:border-amber-500 outline-none transition-all`}
                            />
                        </div>
                        <div className="flex gap-2">
                            {(['all', 'pending', 'approved', 'rejected'] as const).map((status) => (
                                <button
                                    key={status}
                                    onClick={() => setFilter(status)}
                                    className={`px-4 py-2 rounded-xl font-medium text-sm transition-all ${filter === status
                                        ? 'bg-amber-500 text-white'
                                        : `${theme.bgSecondary} ${theme.textSecondary} hover:${theme.text}`
                                        }`}
                                >
                                    {status.charAt(0).toUpperCase() + status.slice(1)}
                                    {status === 'pending' && pendingCount > 0 && (
                                        <span className="ml-1 px-1.5 py-0.5 text-xs bg-white/20 rounded-full">{pendingCount}</span>
                                    )}
                                </button>
                            ))}
                        </div>
                    </div>

                    {/* Stats Cards */}
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
                        <div className={`${theme.card} border ${theme.border} rounded-2xl p-4`}>
                            <p className={`text-xs ${theme.textMuted} mb-1`}>Total Requests</p>
                            <p className={`text-2xl font-bold ${theme.text}`}>{requests.length}</p>
                        </div>
                        <div className={`${theme.card} border ${theme.border} rounded-2xl p-4`}>
                            <p className={`text-xs text-amber-500 mb-1`}>Pending</p>
                            <p className={`text-2xl font-bold text-amber-500`}>{requests.filter(r => r.status === 'pending').length}</p>
                        </div>
                        <div className={`${theme.card} border ${theme.border} rounded-2xl p-4`}>
                            <p className={`text-xs text-green-500 mb-1`}>Approved</p>
                            <p className={`text-2xl font-bold text-green-500`}>{requests.filter(r => r.status === 'approved').length}</p>
                        </div>
                        <div className={`${theme.card} border ${theme.border} rounded-2xl p-4`}>
                            <p className={`text-xs text-red-500 mb-1`}>Rejected</p>
                            <p className={`text-2xl font-bold text-red-500`}>{requests.filter(r => r.status === 'rejected').length}</p>
                        </div>
                    </div>

                    {/* Requests List */}
                    {loading ? (
                        <div className="flex items-center justify-center py-20">
                            <Loader2 className={`w-8 h-8 animate-spin ${theme.textMuted}`} />
                        </div>
                    ) : filteredRequests.length === 0 ? (
                        <div className={`text-center py-20 ${theme.card} border ${theme.border} rounded-2xl`}>
                            <Clock className={`w-12 h-12 ${theme.textMuted} mx-auto mb-4`} />
                            <p className={`${theme.text} font-semibold mb-2`}>No requests found</p>
                            <p className={theme.textMuted}>
                                {filter !== 'all' ? `No ${filter} requests at the moment` : 'No pro upgrade requests yet'}
                            </p>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            {filteredRequests.map((request) => (
                                <div
                                    key={request.id}
                                    className={`${theme.card} border ${theme.border} rounded-2xl p-5 transition-all hover:shadow-lg`}
                                >
                                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                                        {/* User Info */}
                                        <div className="flex items-start gap-4">
                                            <div className={`w-12 h-12 rounded-xl ${isDark ? 'bg-amber-500/10' : 'bg-amber-50'} flex items-center justify-center flex-shrink-0`}>
                                                <User className="w-6 h-6 text-amber-500" />
                                            </div>
                                            <div>
                                                <div className="flex items-center gap-2 mb-1">
                                                    <h3 className={`font-bold ${theme.text}`}>{request.userName}</h3>
                                                    {getStatusBadge(request.status)}
                                                </div>
                                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                                                    <span className={`flex items-center gap-1 text-sm ${theme.textMuted}`}>
                                                        <Mail className="w-3.5 h-3.5" />
                                                        {request.userEmail}
                                                    </span>
                                                    <span className={`flex items-center gap-1 text-sm ${theme.textMuted}`}>
                                                        <CreditCard className="w-3.5 h-3.5" />
                                                        ****{request.transactionLast4}
                                                    </span>
                                                    <span className={`flex items-center gap-1 text-sm ${theme.textMuted}`}>
                                                        <Calendar className="w-3.5 h-3.5" />
                                                        {new Date(request.createdAt).toLocaleString('en-IN', {
                                                            day: 'numeric',
                                                            month: 'short',
                                                            hour: '2-digit',
                                                            minute: '2-digit'
                                                        })}
                                                    </span>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Amount & Actions */}
                                        <div className="flex items-center gap-4 ml-16 md:ml-0">
                                            <div className="text-right">
                                                <p className={`text-2xl font-bold ${theme.text}`}>₹{request.amount}</p>
                                            </div>

                                            {request.status === 'pending' ? (
                                                <div className="flex gap-2">
                                                    <button
                                                        onClick={() => handleApprove(request)}
                                                        disabled={processingId === request.id}
                                                        className="px-4 py-2 bg-green-500 text-white rounded-xl font-semibold hover:bg-green-600 transition-all disabled:opacity-50 flex items-center gap-2"
                                                    >
                                                        {processingId === request.id ? (
                                                            <Loader2 className="w-4 h-4 animate-spin" />
                                                        ) : (
                                                            <CheckCircle className="w-4 h-4" />
                                                        )}
                                                        Approve
                                                    </button>
                                                    <button
                                                        onClick={() => handleReject(request)}
                                                        disabled={processingId === request.id}
                                                        className="px-4 py-2 bg-red-500 text-white rounded-xl font-semibold hover:bg-red-600 transition-all disabled:opacity-50 flex items-center gap-2"
                                                    >
                                                        <XCircle className="w-4 h-4" />
                                                        Reject
                                                    </button>
                                                </div>
                                            ) : (
                                                <button
                                                    onClick={() => handleDelete(request.id)}
                                                    className={`px-3 py-2 rounded-xl ${theme.bgSecondary} ${theme.textMuted} hover:text-red-500 transition-colors text-sm`}
                                                >
                                                    Delete
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </main>
            </div>
        </ProtectedRoute>
    );
}
