"use client";

import ProtectedRoute from "@/components/auth/ProtectedRoute";
import Link from "next/link";
import { Image, Users, BarChart3, Settings, ArrowLeft, Shield } from "lucide-react";

export default function AdminDashboard() {
    return (
        <ProtectedRoute requireAdmin={true}>
            <div className="min-h-screen bg-[#FAFBFC]">
                {/* Header */}
                <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-gray-100">
                    <div className="max-w-7xl mx-auto px-6 py-4">
                        <div className="flex items-center justify-between">
                            <div className="flex items-center gap-4">
                                <Link href="/dashboard" className="p-2.5 hover:bg-gray-100 rounded-xl transition-colors text-[#6B7280] hover:text-[#1A1D26]">
                                    <ArrowLeft className="w-5 h-5" />
                                </Link>
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-[#1A1D26] rounded-xl flex items-center justify-center">
                                        <Shield className="w-5 h-5 text-amber-400" />
                                    </div>
                                    <div>
                                        <h1 className="text-lg font-bold text-[#1A1D26]">Admin Dashboard</h1>
                                        <p className="text-sm text-[#6B7280]">Manage your platform</p>
                                    </div>
                                </div>
                            </div>
                            <Link href="/dashboard" className="text-sm text-[#6B7280] hover:text-[#1A1D26] font-medium transition-colors">
                                Back to Dashboard
                            </Link>
                        </div>
                    </div>
                </header>

                <main className="max-w-7xl mx-auto px-6 py-10">
                    {/* Stats Overview */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-10">
                        {[
                            { label: "Total Users", value: "1,250", change: "+12%", color: "bg-blue-100 text-blue-600" },
                            { label: "Campaigns", value: "3,420", change: "+8%", color: "bg-purple-100 text-purple-600" },
                            { label: "Templates", value: "128", change: "+3%", color: "bg-amber-100 text-amber-600" },
                            { label: "Active Today", value: "89", change: "+25%", color: "bg-emerald-100 text-emerald-600" },
                        ].map((stat, index) => (
                            <div key={index} className="bg-white rounded-2xl border border-gray-100 p-6 hover:shadow-lg transition-shadow">
                                <div className="flex items-center justify-between mb-4">
                                    <span className="text-sm text-[#6B7280] font-medium">{stat.label}</span>
                                    <span className="text-xs font-semibold text-emerald-600 bg-emerald-50 px-2 py-1 rounded-full">{stat.change}</span>
                                </div>
                                <p className="text-3xl font-bold text-[#1A1D26]">{stat.value}</p>
                            </div>
                        ))}
                    </div>

                    {/* Quick Actions */}
                    <h2 className="text-xl font-bold text-[#1A1D26] mb-6">Quick Actions</h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                        <Link href="/admin/gallery" className="group bg-white rounded-2xl border border-gray-100 p-8 hover:shadow-xl hover:border-gray-200 transition-all">
                            <div className="w-14 h-14 bg-blue-100 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                                <Image className="w-7 h-7 text-blue-600" />
                            </div>
                            <h3 className="text-xl font-bold text-[#1A1D26] mb-2">Gallery Manager</h3>
                            <p className="text-[#6B7280] mb-4">Upload and manage campaign templates</p>
                            <span className="text-sm font-semibold text-blue-600">Manage Templates →</span>
                        </Link>

                        <Link href="/admin/users" className="group bg-white rounded-2xl border border-gray-100 p-8 hover:shadow-xl hover:border-gray-200 transition-all">
                            <div className="w-14 h-14 bg-emerald-100 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                                <Users className="w-7 h-7 text-emerald-600" />
                            </div>
                            <h3 className="text-xl font-bold text-[#1A1D26] mb-2">Users Overview</h3>
                            <p className="text-[#6B7280] mb-4">View registered users and subscriptions</p>
                            <span className="text-sm font-semibold text-emerald-600">View Users →</span>
                        </Link>

                        <Link href="/admin/campaigns" className="group bg-white rounded-2xl border border-gray-100 p-8 hover:shadow-xl hover:border-gray-200 transition-all">
                            <div className="w-14 h-14 bg-purple-100 rounded-2xl flex items-center justify-center mb-6 group-hover:scale-110 transition-transform">
                                <BarChart3 className="w-7 h-7 text-purple-600" />
                            </div>
                            <h3 className="text-xl font-bold text-[#1A1D26] mb-2">Campaigns Overview</h3>
                            <p className="text-[#6B7280] mb-4">Monitor all created campaigns</p>
                            <span className="text-sm font-semibold text-purple-600">View Campaigns →</span>
                        </Link>
                    </div>

                    {/* Recent Activity Placeholder */}
                    <div className="mt-10">
                        <h2 className="text-xl font-bold text-[#1A1D26] mb-6">Recent Activity</h2>
                        <div className="bg-white rounded-2xl border border-gray-100 p-8">
                            <div className="space-y-4">
                                {[
                                    { action: "New user registered", time: "2 minutes ago", icon: "👤" },
                                    { action: "Campaign created", time: "15 minutes ago", icon: "🎨" },
                                    { action: "Template uploaded", time: "1 hour ago", icon: "📤" },
                                    { action: "User upgraded to Pro", time: "3 hours ago", icon: "⭐" },
                                ].map((activity, index) => (
                                    <div key={index} className="flex items-center gap-4 py-3 border-b border-gray-50 last:border-0">
                                        <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center text-lg">
                                            {activity.icon}
                                        </div>
                                        <div className="flex-1">
                                            <p className="text-[#1A1D26] font-medium">{activity.action}</p>
                                            <p className="text-sm text-[#6B7280]">{activity.time}</p>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </main>
            </div>
        </ProtectedRoute>
    );
}
