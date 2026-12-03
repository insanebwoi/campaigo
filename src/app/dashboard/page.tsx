"use client";

import { useState, useEffect } from "react";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { auth, db } from "@/lib/firebase";
import { collection, getDocs, query, where, orderBy, deleteDoc, doc } from "firebase/firestore";
import { Campaign } from "@/types";
import Link from "next/link";
import Image from "next/image";
import toast from "react-hot-toast";
import AnalyticsCharts from "@/components/analytics/AnalyticsCharts";
import {
    Trash2, Edit, X, ChevronLeft, ChevronRight, Eye, Plus, LogOut, Settings,
    Grid, List, Search, Sun, Moon, BarChart3, Clock, Image as ImageIcon,
    ExternalLink, Copy, MoreVertical, Filter, Calendar, TrendingUp, Layers,
    Activity, Zap, Target, Award, Download, Table, FileSpreadsheet, Sparkles, Check
} from "lucide-react";
import BulkCreateModal from "@/components/dashboard/BulkCreateModal";
import PlanSelectionModal from "@/components/dashboard/PlanSelectionModal";
import CampaignSetupModal from "@/components/dashboard/CampaignSetupModal";
import RechargeModal from "@/components/dashboard/RechargeModal";
import { useRouter } from "next/navigation";

export default function Dashboard() {
    const { user, logout } = useAuth();
    const { isDark, theme, toggleTheme } = useTheme();
    const [campaigns, setCampaigns] = useState<Campaign[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedImage, setSelectedImage] = useState<number | null>(null);
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [searchQuery, setSearchQuery] = useState("");
    const [activeDropdown, setActiveDropdown] = useState<string | null>(null);
    const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
    const [isBulkModalOpen, setIsBulkModalOpen] = useState(false);
    const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);
    const [selectedCampaignForBulk, setSelectedCampaignForBulk] = useState<Campaign | null>(null);
    const [unusedProCredits, setUnusedProCredits] = useState<number>(0);
    const [isSetupModalOpen, setIsSetupModalOpen] = useState(false);
    const [selectedSetupPlan, setSelectedSetupPlan] = useState<'free' | 'basic' | 'pro'>('free');
    const [isRechargeModalOpen, setIsRechargeModalOpen] = useState(false);
    const [selectedCampaignForRecharge, setSelectedCampaignForRecharge] = useState<Campaign | null>(null);
    const router = useRouter();

    // Check if user is enterprise
    const isEnterprise = user?.plan === 'enterprise';

    const fetchCampaigns = async () => {
        if (!user) return;
        try {
            const q = query(
                collection(db, "campaigns"),
                where("userId", "==", user.uid),
                orderBy("createdAt", "desc")
            );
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

    // State for tracking unused credits by plan type
    const [unusedBasicCredits, setUnusedBasicCredits] = useState<number>(0);

    // Fetch unused credits (approved but not used)
    const fetchProCredits = async () => {
        if (!user) return;
        try {
            // Get all approved requests for this user
            const q = query(
                collection(db, "proRequests"),
                where("userId", "==", user.uid),
                where("status", "==", "approved")
            );
            const querySnapshot = await getDocs(q);

            // Count unused credits by plan type
            let proCount = 0;
            let basicCount = 0;
            querySnapshot.forEach((doc) => {
                const data = doc.data();
                if (!data.usedAt) {
                    if (data.plan === 'basic') {
                        basicCount++;
                    } else {
                        // Default to pro for backwards compatibility
                        proCount++;
                    }
                }
            });

            setUnusedProCredits(proCount);
            setUnusedBasicCredits(basicCount);
        } catch (error) {
            console.error("Error fetching credits:", error);
        }
    };

    useEffect(() => {
        fetchCampaigns();
        fetchProCredits();
        // Pick up credits/limits an admin approved while this tab was open
        const onFocus = () => {
            // This listener outlives a logout; don't query as a signed-out user
            if (!auth.currentUser) return;
            fetchCampaigns();
            fetchProCredits();
        };
        window.addEventListener('focus', onFocus);
        return () => window.removeEventListener('focus', onFocus);
    }, [user]);

    // Handle opening setup modal with plan
    const handleDesignCampaign = (plan: 'free' | 'basic' | 'pro') => {
        setSelectedSetupPlan(plan);
        setIsSetupModalOpen(true);
    };

    // Handle campaign setup submission
    const handleCampaignSetup = (data: { name: string; description: string; tags: string[] }) => {
        const params = new URLSearchParams({
            plan: selectedSetupPlan,
            name: data.name,
            description: data.description || '',
            tags: data.tags.join(',')
        });
        router.push(`/builder?${params.toString()}`);
        setIsSetupModalOpen(false);
    };

    // Close dropdown when clicking outside (but not deleteConfirm - that has its own timeout)
    useEffect(() => {
        const handleClickOutside = (e: MouseEvent) => {
            // Check if clicking on a delete button
            const target = e.target as HTMLElement;
            const isDeleteButton = target.closest('[data-delete-button]');
            if (!isDeleteButton) {
                setActiveDropdown(null);
            }
        };
        document.addEventListener('click', handleClickOutside);
        return () => document.removeEventListener('click', handleClickOutside);
    }, []);

    const handleDelete = async (campaignId: string) => {
        try {
            await deleteDoc(doc(db, "campaigns", campaignId));
            toast.success("Campaign deleted successfully");
            setDeleteConfirm(null);
            setActiveDropdown(null);
            fetchCampaigns();
            if (selectedImage !== null) closeLightbox();
        } catch (error) {
            console.error("Error deleting campaign:", error);
            toast.error("Failed to delete campaign");
        }
    };

    const handleCopyLink = (campaignId: string) => {
        const url = `${window.location.origin}/c/${campaignId}`;
        navigator.clipboard.writeText(url);
        toast.success("Link copied to clipboard!");
        setActiveDropdown(null);
    };

    const openLightbox = (index: number) => setSelectedImage(index);
    const closeLightbox = () => setSelectedImage(null);

    const navigateLightbox = (direction: 'prev' | 'next') => {
        if (selectedImage === null) return;
        const currentIndex = selectedImage;
        const maxIndex = filteredCampaigns.length - 1;

        if (direction === 'prev') {
            setSelectedImage(currentIndex === 0 ? maxIndex : currentIndex - 1);
        } else {
            setSelectedImage(currentIndex === maxIndex ? 0 : currentIndex + 1);
        }
    };

    const handleKeyPress = (e: React.KeyboardEvent) => {
        if (e.key === 'Escape') closeLightbox();
        if (e.key === 'ArrowLeft') navigateLightbox('prev');
        if (e.key === 'ArrowRight') navigateLightbox('next');
    };

    const filteredCampaigns = campaigns.filter(camp =>
        camp.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        camp.description?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    // Enhanced Analytics
    const totalElements = campaigns.reduce((acc, camp) => acc + (camp.elements?.length || 0), 0);
    const totalViews = campaigns.reduce((acc, camp) => acc + (camp.views || 0), 0);
    const totalDownloads = campaigns.reduce((acc, camp) => acc + (camp.downloads || 0), 0);
    const recentCampaigns = campaigns.filter(camp => {
        const date = new Date(camp.createdAt);
        const weekAgo = new Date();
        weekAgo.setDate(weekAgo.getDate() - 7);
        return date > weekAgo;
    }).length;

    // Top performing campaigns
    const topCampaigns = [...campaigns]
        .filter(c => (c.views || 0) > 0)
        .sort((a, b) => (b.views || 0) - (a.views || 0))
        .slice(0, 5);

    // Average views per campaign
    const avgViews = campaigns.length > 0 ? Math.round(totalViews / campaigns.length) : 0;

    // Engagement rate (campaigns with > 0 views)
    const engagedCampaigns = campaigns.filter(c => (c.views || 0) > 0).length;
    const engagementRate = campaigns.length > 0 ? Math.round((engagedCampaigns / campaigns.length) * 100) : 0;

    // Recent Activity (last 7 days)
    const recentActivity = campaigns
        .filter(camp => {
            const date = new Date(camp.createdAt);
            const weekAgo = new Date();
            weekAgo.setDate(weekAgo.getDate() - 7);
            return date > weekAgo;
        })
        .sort((a, b) => b.createdAt - a.createdAt)
        .slice(0, 5);

    return (
        <ProtectedRoute>
            <div className={`min-h-screen ${theme.bg} transition-colors duration-300`}>
                {/* Premium Navbar */}
                <nav className={`sticky top-0 z-40 ${theme.nav} backdrop-blur-xl border-b ${theme.border}`}>
                    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-4">
                        <div className="flex items-center justify-between">
                            {/* Logo */}
                            <Link href="/" className="flex items-center gap-2">
                                <Image
                                    src={isDark ? "/logo-dark.png" : "/logo-light.png"}
                                    alt="Campaigo"
                                    width={120}
                                    height={35}
                                    className="h-7 w-auto"
                                    priority
                                />
                            </Link>

                            {/* User Info */}
                            <div className="flex items-center gap-2 sm:gap-4">
                                <button
                                    onClick={toggleTheme}
                                    className={`p-2.5 ${theme.buttonSecondary} border ${theme.border} rounded-xl transition-all hover:scale-105`}
                                    title="Toggle theme"
                                >
                                    {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-gray-600" />}
                                </button>

                                {user?.role === 'admin' && (
                                    <Link href="/admin" className={`hidden sm:flex items-center gap-2 px-4 py-2.5 ${theme.buttonSecondary} border ${theme.border} rounded-xl ${theme.textSecondary} hover:${theme.text} transition-all hover:scale-105`}>
                                        <Settings className="w-4 h-4" />
                                        Admin
                                    </Link>
                                )}

                                <div className={`flex items-center gap-3 pl-2 sm:pl-4 border-l ${theme.border}`}>
                                    <div className="w-9 h-9 bg-gradient-to-br from-amber-400 to-orange-500 rounded-full flex items-center justify-center text-white font-semibold text-sm shadow-lg">
                                        {user?.displayName?.charAt(0) || user?.email?.charAt(0)?.toUpperCase() || 'U'}
                                    </div>
                                    <div className="hidden md:block">
                                        <p className={`text-sm font-semibold ${theme.text}`}>{user?.displayName || 'User'}</p>
                                        <p className={`text-xs ${theme.textMuted}`}>{user?.email}</p>
                                    </div>
                                    <button
                                        onClick={logout}
                                        className={`p-2 ${theme.textSecondary} hover:${theme.text} ${theme.cardHover} rounded-lg transition-all hover:scale-105`}
                                        title="Logout"
                                    >
                                        <LogOut className="w-4 h-4" />
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>
                </nav>

                <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
                    {/* Header Section */}
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-6 mb-8">
                        <div>
                            <h1 className={`text-2xl sm:text-3xl md:text-4xl font-bold ${theme.text} mb-2`}>
                                Dashboard
                            </h1>
                            <p className={theme.textSecondary}>
                                Welcome back! Here's your campaign performance overview
                            </p>
                        </div>
                        <div className="flex flex-col sm:flex-row gap-3">
                            <button
                                onClick={() => {
                                    if (isEnterprise) {
                                        router.push('/builder');
                                    } else {
                                        setIsPlanModalOpen(true);
                                    }
                                }}
                                className={`inline-flex items-center justify-center gap-2 ${theme.button} ${theme.buttonHover} px-6 py-3 rounded-xl font-semibold transition-all shadow-lg hover:shadow-xl hover:scale-105`}
                            >
                                <Plus className="w-5 h-5" />
                                <span>Create Campaign</span>
                            </button>
                        </div>
                    </div>

                    {/* Basic Campaign Banner - Show if user has unused Basic credits */}
                    {unusedBasicCredits > 0 && (
                        <div className={`mb-8 rounded-2xl border-2 overflow-hidden ${isDark ? 'border-blue-500/30 bg-gradient-to-br from-blue-500/5 to-blue-600/5' : 'border-blue-400 bg-gradient-to-br from-blue-50 to-indigo-50'}`}>
                            {/* Header */}
                            <div className={`px-6 py-4 flex items-center justify-between ${isDark ? 'bg-blue-500/10 border-b border-blue-500/20' : 'bg-blue-100/50 border-b border-blue-200'}`}>
                                <div className="flex items-center gap-3">
                                    <span className={`text-sm font-semibold ${theme.textSecondary}`}>Current Plan:</span>
                                    <span className="px-3 py-1 bg-gradient-to-r from-blue-500 to-blue-600 text-white text-sm font-bold rounded-full shadow-sm">
                                        BASIC
                                    </span>
                                </div>
                                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${isDark ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-700'}`}>
                                    Active
                                </span>
                            </div>

                            {/* Body */}
                            <div className="p-6">
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                                    <div className={`flex items-center gap-3 p-3 rounded-xl ${isDark ? 'bg-white/5' : 'bg-white/80'}`}>
                                        <div className={`w-10 h-10 rounded-lg ${isDark ? 'bg-green-500/10' : 'bg-green-50'} flex items-center justify-center`}>
                                            <Clock className={`w-5 h-5 ${isDark ? 'text-green-400' : 'text-green-600'}`} />
                                        </div>
                                        <div>
                                            <p className={`text-xs ${theme.textMuted}`}>Campaign Validity</p>
                                            <p className={`font-bold ${theme.text}`}>Unlimited</p>
                                        </div>
                                    </div>

                                    <div className={`flex items-center gap-3 p-3 rounded-xl ${isDark ? 'bg-white/5' : 'bg-white/80'}`}>
                                        <div className={`w-10 h-10 rounded-lg ${isDark ? 'bg-blue-500/10' : 'bg-blue-50'} flex items-center justify-center`}>
                                            <Download className={`w-5 h-5 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
                                        </div>
                                        <div>
                                            <p className={`text-xs ${theme.textMuted}`}>Downloads / Campaign</p>
                                            <p className={`font-bold ${theme.text}`}>400</p>
                                        </div>
                                    </div>

                                    <div className={`flex items-center gap-3 p-3 rounded-xl ${isDark ? 'bg-white/5' : 'bg-white/80'}`}>
                                        <div className={`w-10 h-10 rounded-lg ${isDark ? 'bg-blue-500/10' : 'bg-blue-50'} flex items-center justify-center`}>
                                            <Check className={`w-5 h-5 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
                                        </div>
                                        <div>
                                            <p className={`text-xs ${theme.textMuted}`}>High Quality</p>
                                            <p className={`font-bold ${theme.text}`}>Enabled</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Credits info */}
                                {unusedBasicCredits > 1 && (
                                    <p className={`text-sm ${theme.textMuted} mb-4 text-center`}>
                                        You have <span className="font-bold text-blue-500">{unusedBasicCredits}</span> Basic campaign credits available
                                    </p>
                                )}

                                {/* CTA Button */}
                                <button
                                    onClick={() => handleDesignCampaign('basic')}
                                    className="w-full py-4 bg-gradient-to-r from-blue-500 to-blue-600 text-white font-bold text-lg rounded-xl shadow-lg hover:shadow-xl transition-all hover:scale-[1.02] flex items-center justify-center gap-2"
                                >
                                    <Sparkles className="w-5 h-5" />
                                    Design Campaign Now!
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Pro Campaign Banner - Show if user has unused Pro credits */}
                    {unusedProCredits > 0 && (
                        <div className={`mb-8 rounded-2xl border-2 overflow-hidden ${isDark ? 'border-amber-500/30 bg-gradient-to-br from-amber-500/5 to-orange-500/5' : 'border-amber-400 bg-gradient-to-br from-amber-50 to-orange-50'}`}>
                            {/* Header */}
                            <div className={`px-6 py-4 flex items-center justify-between ${isDark ? 'bg-amber-500/10 border-b border-amber-500/20' : 'bg-amber-100/50 border-b border-amber-200'}`}>
                                <div className="flex items-center gap-3">
                                    <span className={`text-sm font-semibold ${theme.textSecondary}`}>Current Plan:</span>
                                    <span className="px-3 py-1 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-sm font-bold rounded-full shadow-sm">
                                        PRO
                                    </span>
                                </div>
                                <span className={`px-3 py-1 rounded-full text-xs font-semibold ${isDark ? 'bg-green-500/20 text-green-400' : 'bg-green-100 text-green-700'}`}>
                                    Active
                                </span>
                            </div>

                            {/* Body */}
                            <div className="p-6">
                                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                                    <div className={`flex items-center gap-3 p-3 rounded-xl ${isDark ? 'bg-white/5' : 'bg-white/80'}`}>
                                        <div className={`w-10 h-10 rounded-lg ${isDark ? 'bg-green-500/10' : 'bg-green-50'} flex items-center justify-center`}>
                                            <Clock className={`w-5 h-5 ${isDark ? 'text-green-400' : 'text-green-600'}`} />
                                        </div>
                                        <div>
                                            <p className={`text-xs ${theme.textMuted}`}>Campaign Validity</p>
                                            <p className={`font-bold ${theme.text}`}>Unlimited</p>
                                        </div>
                                    </div>

                                    <div className={`flex items-center gap-3 p-3 rounded-xl ${isDark ? 'bg-white/5' : 'bg-white/80'}`}>
                                        <div className={`w-10 h-10 rounded-lg ${isDark ? 'bg-blue-500/10' : 'bg-blue-50'} flex items-center justify-center`}>
                                            <Download className={`w-5 h-5 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
                                        </div>
                                        <div>
                                            <p className={`text-xs ${theme.textMuted}`}>Downloads / Campaign</p>
                                            <p className={`font-bold ${theme.text}`}>800</p>
                                        </div>
                                    </div>

                                    <div className={`flex items-center gap-3 p-3 rounded-xl ${isDark ? 'bg-white/5' : 'bg-white/80'}`}>
                                        <div className={`w-10 h-10 rounded-lg ${isDark ? 'bg-amber-500/10' : 'bg-amber-50'} flex items-center justify-center`}>
                                            <Table className={`w-5 h-5 ${isDark ? 'text-amber-400' : 'text-amber-600'}`} />
                                        </div>
                                        <div>
                                            <p className={`text-xs ${theme.textMuted}`}>Bulk Creation</p>
                                            <p className={`font-bold ${theme.text}`}>Enabled</p>
                                        </div>
                                    </div>
                                </div>

                                {/* Credits info */}
                                {unusedProCredits > 1 && (
                                    <p className={`text-sm ${theme.textMuted} mb-4 text-center`}>
                                        You have <span className="font-bold text-amber-500">{unusedProCredits}</span> Pro campaign credits available
                                    </p>
                                )}

                                {/* CTA Button */}
                                <button
                                    onClick={() => handleDesignCampaign('pro')}
                                    className="w-full py-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-bold text-lg rounded-xl shadow-lg hover:shadow-xl transition-all hover:scale-[1.02] flex items-center justify-center gap-2"
                                >
                                    <Sparkles className="w-5 h-5" />
                                    Design Campaign Now!
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Enhanced Stats Cards */}
                    <div className="grid grid-cols-2 lg:grid-cols-5 gap-4 mb-8">
                        <div className={`${theme.card} border ${theme.border} rounded-2xl p-4 sm:p-6 hover:shadow-lg transition-all group`}>
                            <div className="flex items-center justify-between mb-3">
                                <div className={`w-12 h-12 ${isDark ? 'bg-blue-500/10' : 'bg-blue-50'} rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform`}>
                                    <Layers className={`w-6 h-6 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
                                </div>
                                <div className={`px-2 py-1 ${isDark ? 'bg-blue-500/10' : 'bg-blue-50'} rounded-lg`}>
                                    <p className={`text-xs font-medium ${isDark ? 'text-blue-400' : 'text-blue-600'}`}>Total</p>
                                </div>
                            </div>
                            <p className={`text-2xl sm:text-3xl font-bold ${theme.text} mb-1`}>{campaigns.length}</p>
                            <p className={`text-sm ${theme.textMuted}`}>Campaigns</p>
                        </div>

                        <div className={`${theme.card} border ${theme.border} rounded-2xl p-4 sm:p-6 hover:shadow-lg transition-all group`}>
                            <div className="flex items-center justify-between mb-3">
                                <div className={`w-12 h-12 ${isDark ? 'bg-purple-500/10' : 'bg-purple-50'} rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform`}>
                                    <Eye className={`w-6 h-6 ${isDark ? 'text-purple-400' : 'text-purple-600'}`} />
                                </div>
                                <div className={`px-2 py-1 ${isDark ? 'bg-purple-500/10' : 'bg-purple-50'} rounded-lg`}>
                                    <p className={`text-xs font-medium ${isDark ? 'text-purple-400' : 'text-purple-600'}`}>Total</p>
                                </div>
                            </div>
                            <p className={`text-2xl sm:text-3xl font-bold ${theme.text} mb-1`}>{totalViews}</p>
                            <p className={`text-sm ${theme.textMuted}`}>Link Views</p>
                        </div>

                        <div className={`${theme.card} border ${theme.border} rounded-2xl p-4 sm:p-6 hover:shadow-lg transition-all group`}>
                            <div className="flex items-center justify-between mb-3">
                                <div className={`w-12 h-12 ${isDark ? 'bg-emerald-500/10' : 'bg-emerald-50'} rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform`}>
                                    <Download className={`w-6 h-6 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`} />
                                </div>
                                <div className={`px-2 py-1 ${isDark ? 'bg-emerald-500/10' : 'bg-emerald-50'} rounded-lg`}>
                                    <p className={`text-xs font-medium ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>Total</p>
                                </div>
                            </div>
                            <p className={`text-2xl sm:text-3xl font-bold ${theme.text} mb-1`}>{totalDownloads}</p>
                            <p className={`text-sm ${theme.textMuted}`}>Downloads</p>
                        </div>

                        <div className={`${theme.card} border ${theme.border} rounded-2xl p-4 sm:p-6 hover:shadow-lg transition-all group`}>
                            <div className="flex items-center justify-between mb-3">
                                <div className={`w-12 h-12 ${isDark ? 'bg-amber-500/10' : 'bg-amber-50'} rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform`}>
                                    <TrendingUp className={`w-6 h-6 ${isDark ? 'text-amber-400' : 'text-amber-600'}`} />
                                </div>
                                <div className={`px-2 py-1 ${isDark ? 'bg-amber-500/10' : 'bg-amber-50'} rounded-lg`}>
                                    <p className={`text-xs font-medium ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>Avg</p>
                                </div>
                            </div>
                            <p className={`text-2xl sm:text-3xl font-bold ${theme.text} mb-1`}>{avgViews}</p>
                            <p className={`text-sm ${theme.textMuted}`}>Avg Views</p>
                        </div>

                        <div className={`${theme.card} border ${theme.border} rounded-2xl p-4 sm:p-6 hover:shadow-lg transition-all group`}>
                            <div className="flex items-center justify-between mb-3">
                                <div className={`w-12 h-12 ${isDark ? 'bg-rose-500/10' : 'bg-rose-50'} rounded-xl flex items-center justify-center group-hover:scale-110 transition-transform`}>
                                    <Target className={`w-6 h-6 ${isDark ? 'text-rose-400' : 'text-rose-600'}`} />
                                </div>
                                <div className={`px-2 py-1 ${isDark ? 'bg-rose-500/10' : 'bg-rose-50'} rounded-lg`}>
                                    <p className={`text-xs font-medium ${isDark ? 'text-rose-400' : 'text-rose-600'}`}>Rate</p>
                                </div>
                            </div>
                            <p className={`text-2xl sm:text-3xl font-bold ${theme.text} mb-1`}>{engagementRate}%</p>
                            <p className={`text-sm ${theme.textMuted}`}>Engagement</p>
                        </div>
                    </div>

                    {/* Analytics Charts */}
                    <AnalyticsCharts campaigns={campaigns} />

                    {/* Analytics Row */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
                        {/* Top Performers */}
                        <div className={`lg:col-span-2 ${theme.card} border ${theme.border} rounded-2xl p-6`}>
                            <div className="flex items-center justify-between mb-6">
                                <div className="flex items-center gap-3">
                                    <div className={`w-10 h-10 ${isDark ? 'bg-amber-500/10' : 'bg-amber-50'} rounded-xl flex items-center justify-center`}>
                                        <Award className={`w-5 h-5 ${isDark ? 'text-amber-400' : 'text-amber-600'}`} />
                                    </div>
                                    <div>
                                        <h3 className={`font-semibold ${theme.text}`}>Top Performers</h3>
                                        <p className={`text-xs ${theme.textMuted}`}>Most viewed campaigns</p>
                                    </div>
                                </div>
                            </div>

                            {topCampaigns.length > 0 ? (
                                <div className="space-y-3">
                                    {topCampaigns.map((camp, index) => (
                                        <div key={camp.id} className={`flex items-center gap-4 p-3 rounded-xl ${theme.bgSecondary} hover:${theme.bgTertiary} transition-all group`}>
                                            <div className={`flex-shrink-0 w-8 h-8 rounded-lg ${isDark ? 'bg-amber-500/10' : 'bg-amber-50'} flex items-center justify-center font-bold ${isDark ? 'text-amber-400' : 'text-amber-600'}`}>
                                                #{index + 1}
                                            </div>
                                            <div className="flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden">
                                                <img src={camp.baseImageUrl} alt={camp.name || 'Campaign'} className="w-full h-full object-cover group-hover:scale-110 transition-transform" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <p className={`font-semibold ${theme.text} truncate`}>{camp.name || 'Untitled'}</p>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <Eye className={`w-3 h-3 ${theme.textMuted}`} />
                                                    <span className={`text-sm ${theme.textMuted}`}>{camp.views} views</span>
                                                </div>
                                            </div>
                                            <Link
                                                href={`/c/${camp.id}`}
                                                target="_blank"
                                                className={`p-2 ${theme.buttonSecondary} rounded-lg opacity-0 group-hover:opacity-100 transition-all`}
                                            >
                                                <ExternalLink className="w-4 h-4" />
                                            </Link>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <div className="text-center py-8">
                                    <div className={`w-16 h-16 ${theme.bgTertiary} rounded-2xl flex items-center justify-center mx-auto mb-4`}>
                                        <Award className={`w-8 h-8 ${theme.textMuted}`} />
                                    </div>
                                    <p className={`${theme.textMuted}`}>No campaign views yet</p>
                                    <p className={`text-sm ${theme.textMuted} mt-1`}>Share your campaigns to see performance data</p>
                                </div>
                            )}
                        </div>

                        {/* Recent Activity */}
                        <div className={`${theme.card} border ${theme.border} rounded-2xl p-6`}>
                            <div className="flex items-center gap-3 mb-6">
                                <div className={`w-10 h-10 ${isDark ? 'bg-blue-500/10' : 'bg-blue-50'} rounded-xl flex items-center justify-center`}>
                                    <Activity className={`w-5 h-5 ${isDark ? 'text-blue-400' : 'text-blue-600'}`} />
                                </div>
                                <div>
                                    <h3 className={`font-semibold ${theme.text}`}>Recent Activity</h3>
                                    <p className={`text-xs ${theme.textMuted}`}>Last 7 days</p>
                                </div>
                            </div>

                            {recentActivity.length > 0 ? (
                                <div className="space-y-4">
                                    {recentActivity.map((camp) => {
                                        const daysAgo = Math.floor((Date.now() - camp.createdAt) / (1000 * 60 * 60 * 24));
                                        const timeAgo = daysAgo === 0 ? 'Today' : daysAgo === 1 ? 'Yesterday' : `${daysAgo}d ago`;

                                        return (
                                            <div key={camp.id} className="flex items-start gap-3">
                                                <div className={`flex-shrink-0 w-2 h-2 rounded-full ${isDark ? 'bg-blue-400' : 'bg-blue-600'} mt-2`}></div>
                                                <div className="flex-1 min-w-0">
                                                    <p className={`text-sm font-medium ${theme.text} truncate`}>{camp.name || 'Untitled'}</p>
                                                    <p className={`text-xs ${theme.textMuted} mt-0.5`}>Created {timeAgo}</p>
                                                </div>
                                            </div>
                                        );
                                    })}
                                </div>
                            ) : (
                                <div className="text-center py-8">
                                    <div className={`w-12 h-12 ${theme.bgTertiary} rounded-xl flex items-center justify-center mx-auto mb-3`}>
                                        <Activity className={`w-6 h-6 ${theme.textMuted}`} />
                                    </div>
                                    <p className={`text-sm ${theme.textMuted}`}>No recent activity</p>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Campaigns Section Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                        <h2 className={`text-xl font-bold ${theme.text} flex items-center gap-2`}>
                            <Layers className="w-5 h-5" />
                            My Campaigns
                        </h2>

                        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
                            {/* Search */}
                            <div className="relative flex-1 sm:w-64">
                                <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 ${theme.textMuted}`} />
                                <input
                                    type="text"
                                    placeholder="Search campaigns..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className={`w-full pl-10 pr-4 py-2.5 border ${theme.border} ${theme.input} rounded-xl ${theme.inputFocus} outline-none transition-all text-sm`}
                                />
                            </div>

                            {/* View Toggle */}
                            <div className={`flex items-center gap-1 ${theme.bgSecondary} border ${theme.border} rounded-xl p-1`}>
                                <button
                                    onClick={() => setViewMode('grid')}
                                    className={`p-2 rounded-lg transition-all ${viewMode === 'grid'
                                        ? `${theme.button}`
                                        : `${theme.textSecondary}`}`}
                                >
                                    <Grid className="w-4 h-4" />
                                </button>
                                <button
                                    onClick={() => setViewMode('list')}
                                    className={`p-2 rounded-lg transition-all ${viewMode === 'list'
                                        ? `${theme.button}`
                                        : `${theme.textSecondary}`}`}
                                >
                                    <List className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    </div>

                    {/* Content */}
                    {loading ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                            {[1, 2, 3, 4, 5, 6].map(i => (
                                <div key={i} className={`${theme.card} rounded-2xl overflow-hidden border ${theme.border}`}>
                                    <div className="aspect-[4/5] animate-pulse bg-gradient-to-br from-gray-200 to-gray-300 dark:from-gray-800 dark:to-gray-700"></div>
                                    <div className="p-4">
                                        <div className="h-4 w-3/4 animate-pulse bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-800 dark:to-gray-700 rounded mb-2"></div>
                                        <div className="h-3 w-1/2 animate-pulse bg-gradient-to-r from-gray-200 to-gray-300 dark:from-gray-800 dark:to-gray-700 rounded"></div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : filteredCampaigns.length === 0 ? (
                        <div className={`text-center py-16 sm:py-20 ${theme.card} rounded-2xl border ${theme.border}`}>
                            <div className={`w-20 h-20 ${theme.bgTertiary} rounded-2xl flex items-center justify-center mx-auto mb-6`}>
                                <ImageIcon className={`w-10 h-10 ${theme.textMuted}`} />
                            </div>
                            <h3 className={`text-xl font-semibold ${theme.text} mb-2`}>
                                {searchQuery ? 'No campaigns found' : 'No campaigns yet'}
                            </h3>
                            <p className={`${theme.textSecondary} mb-6 max-w-md mx-auto px-4`}>
                                {searchQuery ? 'Try a different search term' : 'Create your first campaign and start designing amazing visuals'}
                            </p>
                            {!searchQuery && (
                                <Link
                                    href="/builder"
                                    className={`inline-flex items-center gap-2 ${theme.button} ${theme.buttonHover} px-6 py-3 rounded-xl font-semibold transition-all hover:scale-105`}
                                >
                                    <Plus className="w-5 h-5" />
                                    Create Your First Campaign
                                </Link>
                            )}
                        </div>
                    ) : viewMode === 'grid' ? (
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-6">
                            {filteredCampaigns.map((camp, index) => (
                                <div
                                    key={camp.id}
                                    className={`group ${theme.card} rounded-2xl overflow-hidden border ${theme.border} hover:shadow-xl transition-all duration-300 hover:scale-[1.02]`}
                                >
                                    {/* Image */}
                                    <div
                                        className="relative aspect-[4/5] overflow-hidden cursor-pointer bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700"
                                        onClick={() => openLightbox(index)}
                                    >
                                        <img
                                            src={camp.baseImageUrl}
                                            alt={camp.name || "Campaign"}
                                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500"
                                        />

                                        {/* Overlay */}
                                        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                            <div className="absolute inset-0 flex items-center justify-center">
                                                <div className={`w-14 h-14 rounded-full ${isDark ? 'bg-white' : 'bg-white'} flex items-center justify-center shadow-xl transform scale-0 group-hover:scale-100 transition-transform duration-300`}>
                                                    <Eye className="w-6 h-6 text-gray-900" />
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Info */}
                                    <div className="p-4">
                                        <div className="flex items-start justify-between gap-2 mb-2">
                                            <div className="flex-1 min-w-0">
                                                <h3 className={`font-semibold ${theme.text} truncate`}>
                                                    {camp.name || "Untitled Campaign"}
                                                </h3>
                                                <div className="flex items-center gap-2 mt-1">
                                                    <p className={`text-xs ${theme.textMuted}`}>
                                                        {new Date(camp.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                                                    </p>
                                                    {camp.plan === 'free' && camp.expiresAt && (
                                                        <span className={`text-[10px] px-1.5 py-0.5 rounded ${Date.now() > camp.expiresAt ? 'bg-red-500/10 text-red-500' : isDark ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-50 text-amber-600'}`}>
                                                            {Date.now() > camp.expiresAt ? 'Expired' : `Exp: ${new Date(camp.expiresAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`}
                                                        </span>
                                                    )}
                                                </div>
                                            </div>
                                        </div>

                                        {/* Stats Row */}
                                        <div className="flex items-center gap-3 mb-3">
                                            {camp.views !== undefined && camp.views > 0 && (
                                                <div className={`flex items-center gap-1 ${theme.textMuted}`}>
                                                    <Eye className="w-3 h-3" />
                                                    <span className="text-xs">{camp.views}</span>
                                                </div>
                                            )}
                                            {camp.downloads !== undefined && (
                                                <div className={`flex items-center gap-1 ${camp.plan === 'free' && camp.downloadLimit && camp.downloads >= camp.downloadLimit ? 'text-red-500' : theme.textMuted}`}>
                                                    <Download className="w-3 h-3" />
                                                    <span className="text-xs">
                                                        {camp.downloads}{camp.plan === 'free' && camp.downloadLimit ? `/${camp.downloadLimit}` : ''}
                                                    </span>
                                                </div>
                                            )}
                                            {camp.plan && (
                                                <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${camp.plan === 'pro' ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white' : isDark ? 'bg-white/10 text-white/60' : 'bg-gray-100 text-gray-500'}`}>
                                                    {camp.plan.toUpperCase()}
                                                </span>
                                            )}
                                        </div>

                                        {/* Action Buttons - Contained */}
                                        <div className="flex flex-col gap-2 pt-2 border-t border-gray-100 dark:border-white/5">
                                            <div className="flex items-center gap-1">
                                                <Link
                                                    href={`/builder?campaignId=${camp.id}`}
                                                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg ${theme.bgTertiary} ${theme.textSecondary} hover:${theme.text} transition-all text-xs font-medium`}
                                                >
                                                    <Edit className="w-3.5 h-3.5" />
                                                    Edit
                                                </Link>
                                                <Link
                                                    href={`/c/${camp.id}`}
                                                    target="_blank"
                                                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg ${theme.bgTertiary} ${theme.textSecondary} hover:${theme.text} transition-all text-xs font-medium`}
                                                >
                                                    <ExternalLink className="w-3.5 h-3.5" />
                                                    View
                                                </Link>
                                                <button
                                                    onClick={(e) => { e.stopPropagation(); handleCopyLink(camp.id); }}
                                                    className={`flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg ${theme.bgTertiary} ${theme.textSecondary} hover:${theme.text} transition-all text-xs font-medium`}
                                                >
                                                    <Copy className="w-3.5 h-3.5" />
                                                    Copy
                                                </button>
                                                <button
                                                    data-delete-button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        if (deleteConfirm === camp.id) {
                                                            handleDelete(camp.id);
                                                        } else {
                                                            setDeleteConfirm(camp.id);
                                                            setTimeout(() => setDeleteConfirm(null), 3000);
                                                        }
                                                    }}
                                                    className={`p-2 rounded-lg transition-all ${deleteConfirm === camp.id ? 'bg-red-500 text-white' : `${theme.bgTertiary} text-red-500 hover:bg-red-500/10`}`}
                                                    title={deleteConfirm === camp.id ? 'Click to confirm' : 'Delete'}
                                                >
                                                    <Trash2 className="w-3.5 h-3.5" />
                                                </button>
                                            </div>

                                            {/* Bulk Create - Only for Pro campaigns or Enterprise users */}
                                            {(camp.plan === 'pro' || isEnterprise) && (
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setSelectedCampaignForBulk(camp);
                                                        setIsBulkModalOpen(true);
                                                    }}
                                                    className={`w-full flex items-center justify-center gap-2 py-2 rounded-lg ${isDark ? 'bg-amber-500/10 text-amber-400 hover:bg-amber-500/20' : 'bg-amber-50 text-amber-700 hover:bg-amber-100'} transition-all text-xs font-medium`}
                                                >
                                                    <Table className="w-3.5 h-3.5" />
                                                    Bulk Create
                                                </button>
                                            )}

                                            {/* Recharge Downloads - Show when at or near limit */}
                                            {!!camp.downloadLimit && !(camp.plan === 'free' && camp.expiresAt && Date.now() > camp.expiresAt) && (camp.downloads || 0) >= (camp.downloadLimit * 0.8) && (
                                                <button
                                                    onClick={(e) => {
                                                        e.stopPropagation();
                                                        setSelectedCampaignForRecharge(camp);
                                                        setIsRechargeModalOpen(true);
                                                    }}
                                                    className={`w-full flex items-center justify-center gap-2 py-2 rounded-lg ${(camp.downloads || 0) >= camp.downloadLimit
                                                        ? 'bg-gradient-to-r from-red-500 to-orange-500 text-white'
                                                        : isDark ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                                        } transition-all text-xs font-semibold`}
                                                >
                                                    <Zap className="w-3.5 h-3.5" />
                                                    🔄 Recharge Downloads
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        /* List View */
                        <div className="space-y-3">
                            {filteredCampaigns.map((camp, index) => (
                                <div
                                    key={camp.id}
                                    className={`group ${theme.card} rounded-2xl border ${theme.border} hover:shadow-lg transition-all duration-300 p-4 flex items-center gap-4 hover:scale-[1.01]`}
                                >
                                    <div
                                        className="w-20 h-20 sm:w-24 sm:h-24 rounded-xl overflow-hidden flex-shrink-0 cursor-pointer bg-gradient-to-br from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-700"
                                        onClick={() => openLightbox(index)}
                                    >
                                        <img
                                            src={camp.baseImageUrl}
                                            alt={camp.name || "Campaign"}
                                            className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300"
                                        />
                                    </div>

                                    <div className="flex-1 min-w-0">
                                        <h3 className={`font-semibold ${theme.text} truncate`}>
                                            {camp.name || "Untitled Campaign"}
                                        </h3>
                                        <div className="flex items-center gap-3 mb-2">
                                            <p className={`text-sm ${theme.textMuted}`}>
                                                Created {new Date(camp.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                                            </p>
                                            {camp.views !== undefined && camp.views > 0 && (
                                                <>
                                                    <span className={theme.textMuted}>•</span>
                                                    <div className={`flex items-center gap-1 ${theme.textMuted}`}>
                                                        <Eye className="w-3 h-3" />
                                                        <span className="text-sm font-medium">{camp.views} {camp.views === 1 ? 'view' : 'views'}</span>
                                                    </div>
                                                </>
                                            )}
                                        </div>
                                        {camp.elements && camp.elements.filter(e => e.fieldName).length > 0 && (
                                            <div className="flex flex-wrap gap-1">
                                                {camp.elements.filter(e => e.fieldName).slice(0, 3).map((e, i) => (
                                                    <span
                                                        key={i}
                                                        className={`px-2 py-0.5 text-[10px] font-medium rounded-full ${isDark ? 'bg-amber-500/10 text-amber-400 border border-amber-500/20' : 'bg-amber-50 text-amber-700 border border-amber-200'}`}
                                                    >
                                                        {e.fieldName}
                                                    </span>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    {/* Actions */}
                                    <div className="flex items-center gap-2">
                                        <Link
                                            href={`/builder?campaignId=${camp.id}`}
                                            className={`p-2.5 ${theme.bgTertiary} rounded-xl ${theme.textSecondary} hover:${theme.text} transition-all hover:scale-105`}
                                            title="Edit"
                                        >
                                            <Edit className="w-4 h-4" />
                                        </Link>
                                        <Link
                                            href={`/c/${camp.id}`}
                                            target="_blank"
                                            className={`p-2.5 ${theme.bgTertiary} rounded-xl ${theme.textSecondary} hover:${theme.text} transition-all hover:scale-105`}
                                            title="View"
                                        >
                                            <ExternalLink className="w-4 h-4" />
                                        </Link>
                                        <button
                                            onClick={() => handleCopyLink(camp.id)}
                                            className={`p-2.5 ${theme.bgTertiary} rounded-xl ${theme.textSecondary} hover:${theme.text} transition-all hover:scale-105`}
                                            title="Copy Link"
                                        >
                                            <Copy className="w-4 h-4" />
                                        </button>
                                        {/* Recharge button for list view */}
                                        {!!camp.downloadLimit && !(camp.plan === 'free' && camp.expiresAt && Date.now() > camp.expiresAt) && (camp.downloads || 0) >= (camp.downloadLimit * 0.8) && (
                                            <button
                                                onClick={() => {
                                                    setSelectedCampaignForRecharge(camp);
                                                    setIsRechargeModalOpen(true);
                                                }}
                                                className={`p-2.5 rounded-xl transition-all hover:scale-105 ${(camp.downloads || 0) >= camp.downloadLimit
                                                        ? 'bg-gradient-to-r from-red-500 to-orange-500 text-white'
                                                        : isDark ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-700'
                                                    }`}
                                                title="Recharge Downloads"
                                            >
                                                <Zap className="w-4 h-4" />
                                            </button>
                                        )}
                                        <button
                                            onClick={() => {
                                                if (deleteConfirm === camp.id) {
                                                    handleDelete(camp.id);
                                                } else {
                                                    setDeleteConfirm(camp.id);
                                                }
                                            }}
                                            className={`p-2.5 rounded-xl transition-all hover:scale-105 ${deleteConfirm === camp.id ? 'bg-red-500 text-white' : `${theme.bgTertiary} text-red-500 hover:bg-red-500/10`}`}
                                            title={deleteConfirm === camp.id ? "Click again to confirm" : "Delete"}
                                        >
                                            <Trash2 className="w-4 h-4" />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </main>

                {/* Lightbox Modal */}
                {selectedImage !== null && filteredCampaigns[selectedImage] && (
                    <div
                        className="fixed inset-0 z-50 bg-black/90 flex items-center justify-center p-4 backdrop-blur-md animate-in fade-in duration-300"
                        onClick={closeLightbox}
                        onKeyDown={handleKeyPress}
                        tabIndex={0}
                    >
                        <div className="relative max-w-6xl w-full h-full flex items-center justify-center">
                            {/* Close Button */}
                            <button
                                onClick={closeLightbox}
                                className="absolute top-4 right-4 z-20 w-12 h-12 bg-white/10 hover:bg-white text-white hover:text-gray-900 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-110"
                            >
                                <X className="w-6 h-6" />
                            </button>

                            {/* Navigation Buttons */}
                            <button
                                onClick={(e) => { e.stopPropagation(); navigateLightbox('prev'); }}
                                className="absolute left-4 top-1/2 -translate-y-1/2 z-20 w-12 h-12 bg-white/10 hover:bg-white text-white hover:text-gray-900 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-110"
                            >
                                <ChevronLeft className="w-6 h-6" />
                            </button>
                            <button
                                onClick={(e) => { e.stopPropagation(); navigateLightbox('next'); }}
                                className="absolute right-4 top-1/2 -translate-y-1/2 z-20 w-12 h-12 bg-white/10 hover:bg-white text-white hover:text-gray-900 rounded-full flex items-center justify-center transition-all duration-200 hover:scale-110"
                            >
                                <ChevronRight className="w-6 h-6" />
                            </button>

                            {/* Image Container */}
                            <div className="relative max-h-[85vh] max-w-[90vw] flex flex-col items-center" onClick={(e) => e.stopPropagation()}>
                                <img
                                    src={filteredCampaigns[selectedImage].baseImageUrl}
                                    alt={filteredCampaigns[selectedImage].name || "Campaign"}
                                    className="max-h-[75vh] max-w-full object-contain rounded-2xl shadow-2xl"
                                />

                                {/* Info Bar */}
                                <div className="mt-6 flex flex-wrap items-center justify-center gap-4 bg-white/10 backdrop-blur-md px-6 py-4 rounded-2xl border border-white/10">
                                    <span className="text-white font-semibold">{filteredCampaigns[selectedImage].name || "Untitled"}</span>
                                    <div className="h-5 w-px bg-white/20"></div>
                                    <Link
                                        href={`/builder?campaignId=${filteredCampaigns[selectedImage].id}`}
                                        className="text-amber-400 hover:text-amber-300 transition-colors text-sm font-semibold flex items-center gap-1"
                                    >
                                        <Edit className="w-4 h-4" />
                                        Edit
                                    </Link>
                                    <Link
                                        href={`/c/${filteredCampaigns[selectedImage].id}`}
                                        className="text-amber-400 hover:text-amber-300 transition-colors text-sm font-semibold flex items-center gap-1"
                                        target="_blank"
                                    >
                                        <ExternalLink className="w-4 h-4" />
                                        View Public
                                    </Link>
                                    <div className="h-5 w-px bg-white/20"></div>
                                    <span className="text-gray-400 text-sm">
                                        {selectedImage + 1} / {filteredCampaigns.length}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>
                )}
                {/* Bulk Create Modal */}
                <BulkCreateModal
                    isOpen={isBulkModalOpen}
                    onClose={() => {
                        setIsBulkModalOpen(false);
                        setSelectedCampaignForBulk(null);
                    }}
                    campaigns={selectedCampaignForBulk ? [selectedCampaignForBulk] : campaigns}
                    preSelectedCampaign={selectedCampaignForBulk}
                />
                {/* Plan Selection Modal */}
                <PlanSelectionModal
                    isOpen={isPlanModalOpen}
                    onClose={() => setIsPlanModalOpen(false)}
                />
                {/* Campaign Setup Modal - for Design Campaign Now buttons */}
                <CampaignSetupModal
                    isOpen={isSetupModalOpen}
                    onClose={() => setIsSetupModalOpen(false)}
                    onSubmit={handleCampaignSetup}
                    plan={selectedSetupPlan}
                />
                {/* Recharge Modal - for download limit recharge */}
                {selectedCampaignForRecharge && (
                    <RechargeModal
                        isOpen={isRechargeModalOpen}
                        onClose={() => {
                            setIsRechargeModalOpen(false);
                            setSelectedCampaignForRecharge(null);
                        }}
                        campaignId={selectedCampaignForRecharge.id}
                        campaignName={selectedCampaignForRecharge.name || 'Campaign'}
                        currentDownloads={selectedCampaignForRecharge.downloads || 0}
                        downloadLimit={selectedCampaignForRecharge.downloadLimit || 0}
                    />
                )}
            </div>
        </ProtectedRoute>
    );
}
