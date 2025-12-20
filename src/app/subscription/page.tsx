"use client";

import { useState } from "react";
import Link from "next/link";
import { useTheme } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";
import Header from "@/components/common/Header";
import {
    Check,
    Zap,
    Download,
    Layers,
    Sparkles,
    ArrowRight,
    Crown,
    Gift,
    Building2,
    Clock,
    BarChart3,
    Users,
    Code2,
    Palette,
    X
} from "lucide-react";

export default function PricingPage() {
    const { isDark, theme } = useTheme();
    const { user } = useAuth();

    const plans = [
        {
            id: "free",
            name: "Free",
            icon: Gift,
            price: "0",
            period: "/ month",
            description: "Perfect for trying out Campaigo",
            gradient: "from-gray-500 to-gray-600",
            popular: false,
            features: [
                { text: "Campaign creation (Free)", included: true },
                { text: "Campaign validity: 1 month (auto-terminated)", included: true },
                { text: "Up to 200 creations per campaign", included: true },
                { text: "Standard export quality", included: true },
                { text: "Templates (Coming Soon)", included: true, comingSoon: true },
            ],
            cta: "Start Free",
        },
        {
            id: "pro",
            name: "Pro",
            icon: Zap,
            price: "29",
            period: "/ Campaign (one-time)",
            description: "Template-based monthly pricing",
            gradient: "from-amber-500 to-orange-500",
            popular: true,
            features: [
                { text: "No campaign expiry", included: true },
                { text: "500 creations FREE / month", included: true },
                { text: "High-quality exports", included: true },
                { text: "No watermark", included: true },
                { text: "Campaign analytics", included: true },
                { text: "Templates (Coming Soon)", included: true, comingSoon: true },
            ],
            extras: [
                { label: "Extra Creations", value: "₹0.01 per creation (pay-as-you-go)" },
                { label: "API integration", value: "Available" },
                { label: "Templates Pricing", value: "Per template → Monthly billing (Coming Soon)" },
            ],
            cta: "Go Pro",
        },
        {
            id: "enterprise",
            name: "Enterprise",
            icon: Building2,
            price: "999",
            period: "/ month",
            pricePrefix: "Starting at",
            description: "For large teams and businesses",
            gradient: "from-purple-500 to-indigo-600",
            popular: false,
            features: [
                { text: "Unlimited campaign creation", included: true },
                { text: "No campaign expiry", included: true },
                { text: "Unlimited teams", included: true },
                { text: "10,000+ free creations / month", included: true },
                { text: "₹0.01 per extra creation", included: true },
                { text: "API & integrations", included: true },
                { text: "White-label options", included: true },
                { text: "Templates (Coming Soon – per template pricing)", included: true, comingSoon: true },
            ],
            cta: "Contact Sales",
        },
    ];

    const comparisonFeatures = [
        { name: "Campaign Creation", free: "Free", pro: "₹29/campaign", enterprise: "Unlimited" },
        { name: "Campaign Validity", free: "1 month", pro: "No expiry", enterprise: "No expiry" },
        { name: "Creations per Campaign", free: "200", pro: "500 free + pay-as-you-go", enterprise: "10,000+ free" },
        { name: "Export Quality", free: "Standard", pro: "High-quality", enterprise: "High-quality" },
        { name: "Watermark", free: true, pro: false, enterprise: false },
        { name: "Analytics", free: false, pro: true, enterprise: true },
        { name: "API Access", free: false, pro: true, enterprise: true },
        { name: "Teams", free: false, pro: false, enterprise: true },
        { name: "White-label", free: false, pro: false, enterprise: true },
    ];

    return (
        <div className={`min-h-screen ${theme.bg} ${theme.text} transition-colors duration-300`}>
            {/* Background */}
            <div className="fixed inset-0 pointer-events-none">
                <div className={`absolute inset-0 ${isDark ? "bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)]" : "bg-[linear-gradient(to_right,#00000008_1px,transparent_1px),linear-gradient(to_bottom,#00000008_1px,transparent_1px)]"} bg-[size:60px_60px]`}></div>
                <div className={`absolute top-0 left-1/4 w-[600px] h-[600px] ${isDark ? "bg-purple-500/10" : "bg-purple-500/5"} rounded-full blur-[150px]`}></div>
                <div className={`absolute bottom-0 right-1/4 w-[500px] h-[500px] ${isDark ? "bg-amber-500/10" : "bg-amber-500/5"} rounded-full blur-[120px]`}></div>
            </div>

            <Header />

            <main className="relative pt-32 pb-24 px-6">
                <div className="max-w-7xl mx-auto">
                    {/* Header */}
                    <div className="text-center mb-16">
                        <div className={`inline-flex items-center gap-2 px-4 py-2 ${theme.card} border ${theme.border} rounded-full text-sm mb-6`}>
                            <Sparkles className="w-4 h-4 text-amber-500" />
                            <span className={theme.textSecondary}>Simple, transparent pricing</span>
                        </div>
                        <h1 className={`text-4xl md:text-5xl font-bold ${theme.text} mb-4`}>
                            Choose Your Plan
                        </h1>
                        <p className={`text-lg ${theme.textSecondary} max-w-2xl mx-auto`}>
                            Start free, pay only for what you use. No hidden fees, cancel anytime.
                        </p>
                    </div>

                    {/* Pricing Cards */}
                    <div className="grid md:grid-cols-3 gap-6 max-w-6xl mx-auto mb-20">
                        {plans.map((plan) => (
                            <div
                                key={plan.id}
                                className={`relative ${theme.cardSolid} rounded-2xl border ${plan.popular ? (isDark ? 'border-amber-500/50' : 'border-amber-500') : theme.border} p-6 transition-all hover:scale-[1.02] ${plan.popular ? 'shadow-xl shadow-amber-500/10' : ''}`}
                            >
                                {plan.popular && (
                                    <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                                        <span className="px-3 py-1 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-bold rounded-full flex items-center gap-1">
                                            <Crown className="w-3 h-3" />
                                            Most Popular
                                        </span>
                                    </div>
                                )}

                                <div className={`w-12 h-12 bg-gradient-to-br ${plan.gradient} rounded-xl flex items-center justify-center mb-4`}>
                                    <plan.icon className="w-6 h-6 text-white" />
                                </div>

                                <h3 className={`text-xl font-bold ${theme.text} mb-1`}>{plan.name}</h3>
                                <p className={`text-sm ${theme.textSecondary} mb-4`}>{plan.description}</p>

                                <div className="mb-6">
                                    {plan.pricePrefix && (
                                        <span className={`text-sm ${theme.textMuted}`}>{plan.pricePrefix} </span>
                                    )}
                                    <span className={`text-4xl font-bold ${theme.text}`}>
                                        ₹{plan.price}
                                    </span>
                                    <span className={`text-sm ${theme.textMuted} ml-1`}>
                                        {plan.period}
                                    </span>
                                </div>

                                <div className="mb-6">
                                    <p className={`text-xs font-semibold ${theme.textSecondary} uppercase tracking-wider mb-3`}>Includes:</p>
                                    <ul className="space-y-2.5">
                                        {plan.features.map((feature, i) => (
                                            <li key={i} className={`flex items-start gap-2 text-sm ${feature.comingSoon ? theme.textMuted : theme.textSecondary}`}>
                                                <Check className={`w-4 h-4 flex-shrink-0 mt-0.5 ${feature.comingSoon ? 'text-gray-400' : 'text-emerald-500'}`} />
                                                <span>
                                                    {feature.text}
                                                </span>
                                            </li>
                                        ))}
                                    </ul>
                                </div>

                                {plan.extras && (
                                    <div className={`mb-6 p-4 rounded-xl ${isDark ? 'bg-white/5' : 'bg-gray-50'} border ${theme.border}`}>
                                        {plan.extras.map((extra, i) => (
                                            <div key={i} className={`text-xs ${i > 0 ? 'mt-2 pt-2 border-t ' + theme.border : ''}`}>
                                                <span className={`font-semibold ${theme.text}`}>{extra.label}:</span>
                                                <span className={` ${theme.textSecondary} ml-1`}>{extra.value}</span>
                                            </div>
                                        ))}
                                    </div>
                                )}

                                <Link
                                    href={plan.id === 'enterprise' ? 'mailto:support@campaigo.com' : (user ? "/dashboard" : "/auth/signup")}
                                    className={`w-full flex items-center justify-center gap-2 py-3.5 rounded-xl font-semibold transition-all ${plan.popular
                                        ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:opacity-90'
                                        : `${theme.buttonSecondary} border ${theme.border} ${theme.text} hover:${theme.bgSecondary}`
                                        }`}
                                >
                                    {plan.cta}
                                    <ArrowRight className="w-4 h-4" />
                                </Link>
                            </div>
                        ))}
                    </div>

                    {/* Comparison Table */}
                    <div className="max-w-5xl mx-auto mb-20">
                        <h2 className={`text-2xl font-bold ${theme.text} text-center mb-8`}>
                            Compare Plans
                        </h2>
                        <div className={`${theme.cardSolid} border ${theme.border} rounded-2xl overflow-hidden`}>
                            <div className="overflow-x-auto">
                                <table className="w-full">
                                    <thead className={`${isDark ? 'bg-white/5' : 'bg-gray-50'} border-b ${theme.border}`}>
                                        <tr>
                                            <th className={`text-left px-6 py-4 text-sm font-semibold ${theme.text}`}>Feature</th>
                                            <th className={`text-center px-6 py-4 text-sm font-semibold ${theme.text}`}>
                                                <Gift className="w-4 h-4 mx-auto mb-1 text-gray-500" />
                                                Free
                                            </th>
                                            <th className={`text-center px-6 py-4 text-sm font-semibold ${theme.text}`}>
                                                <Zap className="w-4 h-4 mx-auto mb-1 text-amber-500" />
                                                Pro
                                            </th>
                                            <th className={`text-center px-6 py-4 text-sm font-semibold ${theme.text}`}>
                                                <Building2 className="w-4 h-4 mx-auto mb-1 text-purple-500" />
                                                Enterprise
                                            </th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {comparisonFeatures.map((feature, i) => (
                                            <tr key={i} className={`border-b ${theme.border} last:border-0`}>
                                                <td className={`px-6 py-4 text-sm ${theme.text}`}>{feature.name}</td>
                                                <td className="px-6 py-4 text-center">
                                                    {typeof feature.free === 'boolean' ? (
                                                        feature.free ? (
                                                            <X className="w-4 h-4 mx-auto text-red-400" />
                                                        ) : (
                                                            <X className="w-4 h-4 mx-auto text-red-400" />
                                                        )
                                                    ) : (
                                                        <span className={`text-sm ${theme.textSecondary}`}>{feature.free}</span>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    {typeof feature.pro === 'boolean' ? (
                                                        feature.pro ? (
                                                            <Check className="w-4 h-4 mx-auto text-emerald-500" />
                                                        ) : (
                                                            <X className="w-4 h-4 mx-auto text-red-400" />
                                                        )
                                                    ) : (
                                                        <span className={`text-sm ${theme.textSecondary}`}>{feature.pro}</span>
                                                    )}
                                                </td>
                                                <td className="px-6 py-4 text-center">
                                                    {typeof feature.enterprise === 'boolean' ? (
                                                        feature.enterprise ? (
                                                            <Check className="w-4 h-4 mx-auto text-emerald-500" />
                                                        ) : (
                                                            <X className="w-4 h-4 mx-auto text-red-400" />
                                                        )
                                                    ) : (
                                                        <span className={`text-sm ${theme.textSecondary}`}>{feature.enterprise}</span>
                                                    )}
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>

                    {/* FAQ Section */}
                    <div className="max-w-3xl mx-auto">
                        <h2 className={`text-2xl font-bold ${theme.text} text-center mb-8`}>
                            Frequently Asked Questions
                        </h2>
                        <div className="space-y-4">
                            {[
                                {
                                    q: "What happens after my free campaign expires?",
                                    a: "Free campaigns are auto-terminated after 1 month. You can upgrade to Pro before expiry to keep your campaign permanently active."
                                },
                                {
                                    q: "What counts as a 'creation'?",
                                    a: "A creation is counted each time an end-user generates and downloads a personalized image from your campaign link."
                                },
                                {
                                    q: "How does pay-as-you-go work?",
                                    a: "With Pro, you get 500 free creations per month. After that, you're charged ₹0.01 per additional creation. Enterprise users get 10,000+ free creations."
                                },
                                {
                                    q: "What are Templates?",
                                    a: "Templates are pre-designed campaign layouts coming soon. They will have separate per-template monthly pricing."
                                },
                                {
                                    q: "Can I upgrade anytime?",
                                    a: "Yes! You can upgrade from Free to Pro or Enterprise at any time. Your data and campaigns will be preserved."
                                },
                            ].map((faq, i) => (
                                <div key={i} className={`${theme.cardSolid} border ${theme.border} rounded-xl p-5`}>
                                    <h3 className={`font-semibold ${theme.text} mb-2`}>{faq.q}</h3>
                                    <p className={`text-sm ${theme.textSecondary}`}>{faq.a}</p>
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            </main>

            {/* Footer */}
            <footer className={`py-12 px-6 border-t ${theme.border}`}>
                <div className="max-w-7xl mx-auto">
                    <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                        <div className="flex items-center gap-3">
                            <div className={`w-8 h-8 ${isDark ? 'bg-white' : 'bg-gray-900'} rounded-lg flex items-center justify-center`}>
                                <Layers className={`w-4 h-4 ${isDark ? 'text-gray-900' : 'text-white'}`} />
                            </div>
                            <span className={`text-base font-semibold ${theme.text}`}>Campaigo</span>
                        </div>
                        <p className={`${theme.textMuted} text-sm`}>© 2025 Campaigo. All rights reserved.</p>
                    </div>
                </div>
            </footer>
        </div>
    );
}
