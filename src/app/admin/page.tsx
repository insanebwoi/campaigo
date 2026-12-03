"use client";

import Link from "next/link";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { db } from "@/lib/firebase";
import { collection, getDocs, doc, updateDoc, deleteDoc, query, orderBy, limit, where } from "firebase/firestore";
import Header from "@/components/common/Header";
import {
    Users,
    LayoutTemplate,
    BarChart3,
    Shield,
    Search,
    MoreVertical,
    Crown,
    Zap,
    Gift,
    Edit,
    Trash2,
    Eye,
    Download,
    Image,
    TrendingUp,
    Activity,
    Calendar,
    ChevronRight
} from "lucide-react";

interface User {
    id: string;
    email: string;
    createdAt: number;
    plan?: string;
    role?: string;
    campaignsCount?: number;
}

interface AdminTemplate {
    id: string;
    name: string;
    imageUrl: string;
    category?: string;
    isActive?: boolean;
    createdAt: number;
}

interface AnalyticsData {
    totalUsers: number;
    totalCampaigns: number;
    totalDownloads: number;
    activeUsers: number;
    newUsersToday: number;
    campaignsToday: number;
}

export default function AdminPage() {
    const { user, loading } = useAuth();
    const { isDark, theme } = useTheme();
    const router = useRouter();

    const [activeTab, setActiveTab] = useState<'analytics' | 'users' | 'templates' | 'plans'>('analytics');
    const [users, setUsers] = useState<User[]>([]);
    const [templates, setTemplates] = useState<AdminTemplate[]>([]);
    const [analytics, setAnalytics] = useState<AnalyticsData>({
        totalUsers: 0,
        totalCampaigns: 0,
        totalDownloads: 0,
        activeUsers: 0,
        newUsersToday: 0,
        campaignsToday: 0
    });
    const [searchQuery, setSearchQuery] = useState("");
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        if (!loading && (!user || user.role !== 'admin')) {
            router.push('/dashboard');
        }
    }, [user, loading, router]);

    useEffect(() => {
        if (user?.role === 'admin') {
            fetchData();
        }
    }, [user]);

    const fetchData = async () => {
        setIsLoading(true);
        try {
            // Fetch users
            const usersSnapshot = await getDocs(collection(db, "users"));
            const usersData: User[] = [];
            usersSnapshot.forEach((doc) => {
                usersData.push({ id: doc.id, ...doc.data() } as User);
            });
            setUsers(usersData);

            // Fetch campaigns count
            const campaignsSnapshot = await getDocs(collection(db, "campaigns"));
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            const todayTimestamp = today.getTime();
            let totalDownloads = 0;
            let campaignsToday = 0;
            const activeUserIds = new Set<string>();
            const thirtyDaysAgo = Date.now() - 30 * 24 * 60 * 60 * 1000;
            campaignsSnapshot.forEach((doc) => {
                const data = doc.data();
                totalDownloads += data.downloads || 0;
                if (typeof data.createdAt === 'number' && data.createdAt >= todayTimestamp) campaignsToday++;
                // "Active" = created or edited a campaign in the last 30 days
                const touched = Math.max(Number(data.updatedAt) || 0, Number(data.createdAt) || 0);
                if (touched >= thirtyDaysAgo && data.userId) activeUserIds.add(data.userId);
            });

            // Fetch templates (the builder and Gallery manager use the "gallery" collection)
            const templatesSnapshot = await getDocs(collection(db, "gallery"));
            const templatesData: AdminTemplate[] = [];
            templatesSnapshot.forEach((doc) => {
                templatesData.push({ id: doc.id, ...doc.data() } as AdminTemplate);
            });
            setTemplates(templatesData);

            // Calculate analytics
            const newUsersToday = usersData.filter(u => u.createdAt >= todayTimestamp).length;

            setAnalytics({
                totalUsers: usersData.length,
                totalCampaigns: campaignsSnapshot.size,
                totalDownloads,
                activeUsers: activeUserIds.size,
                newUsersToday,
                campaignsToday
            });
        } catch (error) {
            console.error("Error fetching admin data:", error);
        }
        setIsLoading(false);
    };

    const updateUserPlan = async (userId: string, plan: string) => {
        try {
            await updateDoc(doc(db, "users", userId), { plan });
            setUsers(users.map(u => u.id === userId ? { ...u, plan } : u));
        } catch (error) {
            console.error("Error updating user plan:", error);
        }
    };

    const updateUserRole = async (userId: string, role: string) => {
        try {
            await updateDoc(doc(db, "users", userId), { role });
            setUsers(users.map(u => u.id === userId ? { ...u, role } : u));
        } catch (error) {
            console.error("Error updating user role:", error);
        }
    };

    const toggleTemplateActive = async (templateId: string, isActive: boolean) => {
        try {
            await updateDoc(doc(db, "gallery", templateId), { isActive: !isActive });
            setTemplates(templates.map(t => t.id === templateId ? { ...t, isActive: !isActive } : t));
        } catch (error) {
            console.error("Error toggling template:", error);
        }
    };

    const deleteTemplate = async (templateId: string) => {
        if (!confirm("Are you sure you want to delete this template?")) return;
        try {
            await deleteDoc(doc(db, "gallery", templateId));
            setTemplates(templates.filter(t => t.id !== templateId));
        } catch (error) {
            console.error("Error deleting template:", error);
        }
    };

    const filteredUsers = users.filter(u =>
        u.email?.toLowerCase().includes(searchQuery.toLowerCase())
    );

    if (loading || !user) {
        return (
            <div className={`min-h-screen ${theme.bg} flex items-center justify-center`}>
                <div className="animate-spin w-8 h-8 border-2 border-amber-500 border-t-transparent rounded-full"></div>
            </div>
        );
    }

    if (user.role !== 'admin') {
        return null;
    }

    const tabs = [
        { id: 'analytics', label: 'Analytics', icon: BarChart3 },
        { id: 'users', label: 'Users', icon: Users },
        { id: 'templates', label: 'Templates', icon: LayoutTemplate },
        { id: 'plans', label: 'Plans', icon: Crown },
    ];

    const statCards = [
        { label: 'Total Users', value: analytics.totalUsers, icon: Users, color: 'text-blue-500', bg: 'bg-blue-500/10' },
        { label: 'Total Campaigns', value: analytics.totalCampaigns, icon: Image, color: 'text-amber-500', bg: 'bg-amber-500/10' },
        { label: 'Total Downloads', value: analytics.totalDownloads, icon: Download, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
        { label: 'Active Users', value: analytics.activeUsers, icon: Activity, color: 'text-purple-500', bg: 'bg-purple-500/10' },
    ];

    return (
        <div className={`min-h-screen ${theme.bg} ${theme.text} transition-colors duration-300`}>
            <Header />

            <main className="pt-24 pb-12 px-6">
                <div className="max-w-7xl mx-auto">
                    {/* Admin Header */}
                    <div className="flex items-center gap-3 mb-8">
                        <div className={`p-3 rounded-xl ${isDark ? 'bg-amber-500/10' : 'bg-amber-50'}`}>
                            <Shield className="w-6 h-6 text-amber-500" />
                        </div>
                        <div>
                            <h1 className={`text-2xl font-bold ${theme.text}`}>Admin Panel</h1>
                            <p className={`text-sm ${theme.textSecondary}`}>Manage users, templates, and analytics</p>
                        </div>
                    </div>

                    {/* Tabs */}
                    <div className={`flex gap-1 p-1 ${theme.cardSolid} border ${theme.border} rounded-xl mb-8 w-fit`}>
                        {tabs.map((tab) => (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id as any)}
                                className={`flex items-center gap-2 px-4 py-2.5 rounded-lg font-medium text-sm transition-all ${activeTab === tab.id
                                    ? (isDark ? 'bg-white/10 text-white' : 'bg-gray-900 text-white')
                                    : `${theme.textSecondary} hover:${theme.text}`
                                    }`}
                            >
                                <tab.icon className="w-4 h-4" />
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    {/* Analytics Tab */}
                    {activeTab === 'analytics' && (
                        <div className="space-y-6">
                            {/* Stat Cards */}
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                                {statCards.map((stat, i) => (
                                    <div key={i} className={`${theme.cardSolid} border ${theme.border} rounded-xl p-5`}>
                                        <div className={`w-10 h-10 ${stat.bg} rounded-lg flex items-center justify-center mb-3`}>
                                            <stat.icon className={`w-5 h-5 ${stat.color}`} />
                                        </div>
                                        <div className={`text-2xl font-bold ${theme.text} mb-1`}>{stat.value.toLocaleString()}</div>
                                        <div className={`text-sm ${theme.textSecondary}`}>{stat.label}</div>
                                    </div>
                                ))}
                            </div>

                            {/* Quick Stats */}
                            <div className="grid md:grid-cols-2 gap-6">
                                <div className={`${theme.cardSolid} border ${theme.border} rounded-xl p-6`}>
                                    <h3 className={`font-semibold ${theme.text} mb-4 flex items-center gap-2`}>
                                        <TrendingUp className="w-5 h-5 text-emerald-500" />
                                        Today's Activity
                                    </h3>
                                    <div className="space-y-4">
                                        <div className="flex items-center justify-between">
                                            <span className={theme.textSecondary}>New Users</span>
                                            <span className={`font-semibold ${theme.text}`}>{analytics.newUsersToday}</span>
                                        </div>
                                        <div className="flex items-center justify-between">
                                            <span className={theme.textSecondary}>Campaigns Created</span>
                                            <span className={`font-semibold ${theme.text}`}>{analytics.campaignsToday}</span>
                                        </div>
                                    </div>
                                </div>

                                <div className={`${theme.cardSolid} border ${theme.border} rounded-xl p-6`}>
                                    <h3 className={`font-semibold ${theme.text} mb-4 flex items-center gap-2`}>
                                        <Crown className="w-5 h-5 text-amber-500" />
                                        Plan Distribution
                                    </h3>
                                    <div className="space-y-3">
                                        {['free', 'basic', 'pro', 'enterprise'].map((plan) => {
                                            const count = users.filter(u => (u.plan || 'free') === plan).length;
                                            const percentage = users.length > 0 ? Math.round((count / users.length) * 100) : 0;
                                            return (
                                                <div key={plan} className="space-y-1">
                                                    <div className="flex justify-between text-sm">
                                                        <span className={theme.textSecondary}>{plan.toUpperCase()}</span>
                                                        <span className={theme.text}>{count} ({percentage}%)</span>
                                                    </div>
                                                    <div className={`h-2 rounded-full ${isDark ? 'bg-white/10' : 'bg-gray-200'}`}>
                                                        <div
                                                            className={`h-full rounded-full ${plan === 'pro' ? 'bg-amber-500' : plan === 'enterprise' ? 'bg-purple-500' : 'bg-gray-500'}`}
                                                            style={{ width: `${percentage}%` }}
                                                        />
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>

                            {/* Quick Actions */}
                            <div className={`${theme.cardSolid} border ${theme.border} rounded-xl p-6`}>
                                <h3 className={`font-semibold ${theme.text} mb-4`}>Quick Actions</h3>
                                <div className="grid sm:grid-cols-2 md:grid-cols-5 gap-4">
                                    <a
                                        href="/admin/pro-approvals"
                                        className={`p-4 rounded-xl border ${theme.border} ${theme.cardHover} transition-all group flex items-center gap-4`}
                                    >
                                        <div className={`w-12 h-12 rounded-xl bg-amber-500/10 flex items-center justify-center`}>
                                            <Crown className="w-6 h-6 text-amber-500" />
                                        </div>
                                        <div>
                                            <p className={`font-semibold ${theme.text}`}>Pro Approvals</p>
                                            <p className={`text-xs ${theme.textMuted}`}>Review upgrade requests</p>
                                        </div>
                                        <ChevronRight className={`w-5 h-5 ${theme.textMuted} ml-auto group-hover:translate-x-1 transition-transform`} />
                                    </a>
                                    <a
                                        href="/admin/recharges"
                                        className={`p-4 rounded-xl border ${theme.border} ${theme.cardHover} transition-all group flex items-center gap-4`}
                                    >
                                        <div className={`w-12 h-12 rounded-xl bg-emerald-500/10 flex items-center justify-center`}>
                                            <Zap className="w-6 h-6 text-emerald-500" />
                                        </div>
                                        <div>
                                            <p className={`font-semibold ${theme.text}`}>Recharges</p>
                                            <p className={`text-xs ${theme.textMuted}`}>Download top-ups</p>
                                        </div>
                                        <ChevronRight className={`w-5 h-5 ${theme.textMuted} ml-auto group-hover:translate-x-1 transition-transform`} />
                                    </a>
                                    <a
                                        href="/admin/users"
                                        className={`p-4 rounded-xl border ${theme.border} ${theme.cardHover} transition-all group flex items-center gap-4`}
                                    >
                                        <div className={`w-12 h-12 rounded-xl bg-blue-500/10 flex items-center justify-center`}>
                                            <Users className="w-6 h-6 text-blue-500" />
                                        </div>
                                        <div>
                                            <p className={`font-semibold ${theme.text}`}>Manage Users</p>
                                            <p className={`text-xs ${theme.textMuted}`}>View all users</p>
                                        </div>
                                        <ChevronRight className={`w-5 h-5 ${theme.textMuted} ml-auto group-hover:translate-x-1 transition-transform`} />
                                    </a>
                                    <a
                                        href="/admin/campaigns"
                                        className={`p-4 rounded-xl border ${theme.border} ${theme.cardHover} transition-all group flex items-center gap-4`}
                                    >
                                        <div className={`w-12 h-12 rounded-xl bg-pink-500/10 flex items-center justify-center`}>
                                            <Image className="w-6 h-6 text-pink-500" />
                                        </div>
                                        <div>
                                            <p className={`font-semibold ${theme.text}`}>All Campaigns</p>
                                            <p className={`text-xs ${theme.textMuted}`}>Browse campaigns</p>
                                        </div>
                                        <ChevronRight className={`w-5 h-5 ${theme.textMuted} ml-auto group-hover:translate-x-1 transition-transform`} />
                                    </a>
                                    <a
                                        href="/admin/gallery"
                                        className={`p-4 rounded-xl border ${theme.border} ${theme.cardHover} transition-all group flex items-center gap-4`}
                                    >
                                        <div className={`w-12 h-12 rounded-xl bg-purple-500/10 flex items-center justify-center`}>
                                            <LayoutTemplate className="w-6 h-6 text-purple-500" />
                                        </div>
                                        <div>
                                            <p className={`font-semibold ${theme.text}`}>Gallery</p>
                                            <p className={`text-xs ${theme.textMuted}`}>Manage templates</p>
                                        </div>
                                        <ChevronRight className={`w-5 h-5 ${theme.textMuted} ml-auto group-hover:translate-x-1 transition-transform`} />
                                    </a>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Users Tab */}
                    {activeTab === 'users' && (
                        <div className="space-y-4">
                            {/* Search */}
                            <div className="relative max-w-md">
                                <Search className={`absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 ${theme.textMuted}`} />
                                <input
                                    type="text"
                                    placeholder="Search users by email..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className={`w-full pl-10 pr-4 py-3 ${theme.input} border ${theme.border} rounded-xl ${theme.inputFocus} outline-none`}
                                />
                            </div>

                            {/* Users Table */}
                            <div className={`${theme.cardSolid} border ${theme.border} rounded-xl overflow-hidden`}>
                                <div className="overflow-x-auto">
                                    <table className="w-full">
                                        <thead className={`${isDark ? 'bg-white/5' : 'bg-gray-50'} border-b ${theme.border}`}>
                                            <tr>
                                                <th className={`text-left px-6 py-4 text-sm font-semibold ${theme.text}`}>User</th>
                                                <th className={`text-left px-6 py-4 text-sm font-semibold ${theme.text}`}>Plan</th>
                                                <th className={`text-left px-6 py-4 text-sm font-semibold ${theme.text}`}>Role</th>
                                                <th className={`text-left px-6 py-4 text-sm font-semibold ${theme.text}`}>Joined</th>
                                                <th className={`text-right px-6 py-4 text-sm font-semibold ${theme.text}`}>Actions</th>
                                            </tr>
                                        </thead>
                                        <tbody>
                                            {filteredUsers.map((u) => (
                                                <tr key={u.id} className={`border-b ${theme.border} last:border-0`}>
                                                    <td className="px-6 py-4">
                                                        <div className={`font-medium ${theme.text}`}>{u.email}</div>
                                                        <div className={`text-xs ${theme.textMuted}`}>{u.id.slice(0, 8)}...</div>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <select
                                                            value={u.plan || 'free'}
                                                            onChange={(e) => updateUserPlan(u.id, e.target.value)}
                                                            className={`px-3 py-1.5 rounded-lg text-sm ${theme.input} border ${theme.border}`}
                                                        >
                                                            <option value="free">Free</option>
                                                            <option value="basic">Basic</option>
                                                            <option value="pro">Pro</option>
                                                            <option value="enterprise">Enterprise</option>
                                                        </select>
                                                    </td>
                                                    <td className="px-6 py-4">
                                                        <select
                                                            value={u.role || 'user'}
                                                            onChange={(e) => updateUserRole(u.id, e.target.value)}
                                                            className={`px-3 py-1.5 rounded-lg text-sm ${theme.input} border ${theme.border}`}
                                                        >
                                                            <option value="user">User</option>
                                                            <option value="admin">Admin</option>
                                                        </select>
                                                    </td>
                                                    <td className={`px-6 py-4 text-sm ${theme.textSecondary}`}>
                                                        {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'N/A'}
                                                    </td>
                                                    <td className="px-6 py-4 text-right">
                                                        <button className={`p-2 rounded-lg ${theme.cardHover}`}>
                                                            <Eye className={`w-4 h-4 ${theme.textSecondary}`} />
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Templates Tab */}
                    {activeTab === 'templates' && (
                        <div className="space-y-4">
                            <div className="flex items-center justify-between">
                                <p className={theme.textSecondary}>{templates.length} templates</p>
                                <Link href="/admin/gallery" className={`px-4 py-2 ${theme.button} ${theme.buttonHover} rounded-lg text-sm font-medium flex items-center gap-2`}>
                                    <LayoutTemplate className="w-4 h-4" />
                                    Add Template
                                </Link>
                            </div>

                            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                                {templates.map((template) => (
                                    <div key={template.id} className={`${theme.cardSolid} border ${theme.border} rounded-xl overflow-hidden`}>
                                        <div className="aspect-video bg-gray-100 dark:bg-gray-800 relative">
                                            {template.imageUrl && (
                                                <img src={template.imageUrl} alt={template.name} className="w-full h-full object-cover" />
                                            )}
                                            {!template.isActive && (
                                                <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                                                    <span className="px-3 py-1 bg-red-500/20 text-red-400 rounded-full text-xs font-medium">Inactive</span>
                                                </div>
                                            )}
                                        </div>
                                        <div className="p-4">
                                            <h3 className={`font-semibold ${theme.text} mb-1`}>{template.name}</h3>
                                            <p className={`text-xs ${theme.textMuted} mb-3`}>
                                                {template.category || 'Uncategorized'}
                                            </p>
                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={() => toggleTemplateActive(template.id, template.isActive || false)}
                                                    className={`flex-1 py-2 rounded-lg text-sm font-medium ${template.isActive
                                                        ? (isDark ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-700')
                                                        : (isDark ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-50 text-amber-700')
                                                        }`}
                                                >
                                                    {template.isActive ? 'Active' : 'Activate'}
                                                </button>
                                                <button
                                                    onClick={() => deleteTemplate(template.id)}
                                                    className={`p-2 rounded-lg ${isDark ? 'bg-red-500/10 text-red-400' : 'bg-red-50 text-red-600'}`}
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}

                    {/* Plans Tab */}
                    {activeTab === 'plans' && (
                        <div className="space-y-6">
                            <div className={`${theme.cardSolid} border ${theme.border} rounded-xl p-6`}>
                                <h3 className={`font-semibold ${theme.text} mb-6`}>Current Pricing Structure</h3>
                                <div className="grid md:grid-cols-3 gap-4">
                                    <div className={`p-5 rounded-xl border ${theme.border} ${theme.card}`}>
                                        <div className="flex items-center gap-2 mb-3">
                                            <Gift className="w-5 h-5 text-gray-500" />
                                            <span className={`font-semibold ${theme.text}`}>Free</span>
                                        </div>
                                        <p className={`text-2xl font-bold ${theme.text} mb-1`}>₹0</p>
                                        <p className={`text-xs ${theme.textMuted} mb-3`}>/ campaign</p>
                                        <div className={`space-y-1 text-xs ${theme.textSecondary}`}>
                                            <p>• Valid for 30 days</p>
                                            <p>• Up to 200 creations per campaign</p>
                                        </div>
                                    </div>
                                    <div className={`p-5 rounded-xl border border-amber-500/50 ${isDark ? 'bg-amber-500/5' : 'bg-amber-50'}`}>
                                        <div className="flex items-center gap-2 mb-3">
                                            <Zap className="w-5 h-5 text-amber-500" />
                                            <span className={`font-semibold ${theme.text}`}>Basic & Pro</span>
                                        </div>
                                        <p className={`text-2xl font-bold ${theme.text} mb-1`}>₹29 / ₹99</p>
                                        <p className={`text-xs ${theme.textMuted} mb-3`}>/ campaign (one-time)</p>
                                        <div className={`space-y-1 text-xs ${theme.textSecondary}`}>
                                            <p>• Basic: 400 creations, no expiry</p>
                                            <p>• Pro: 800 creations, no expiry, bulk CSV</p>
                                            <p>• Top-ups: 200/₹9 · 500/₹19 · 2000/₹49</p>
                                        </div>
                                    </div>
                                    <div className={`p-5 rounded-xl border ${theme.border} ${theme.card}`}>
                                        <div className="flex items-center gap-2 mb-3">
                                            <Crown className="w-5 h-5 text-purple-500" />
                                            <span className={`font-semibold ${theme.text}`}>Enterprise</span>
                                        </div>
                                        <p className={`text-2xl font-bold ${theme.text} mb-1`}>Custom</p>
                                        <p className={`text-xs ${theme.textMuted} mb-3`}>set per user in the Users tab</p>
                                        <div className={`space-y-1 text-xs ${theme.textSecondary}`}>
                                            <p>• Unlimited creations, no expiry</p>
                                            <p>• No credits needed to create campaigns</p>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
}
