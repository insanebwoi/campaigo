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
    Image,
    Sparkles,
    ArrowRight,
    Crown,
    Gift,
    Rocket
} from "lucide-react";

export default function PricingPage() {
    const { isDark, theme } = useTheme();
    const { user } = useAuth();
    const [selectedDownloads, setSelectedDownloads] = useState<400 | 1000>(400);

    const downloadPricing = {
        400: { price: 90, perDownload: 0.225 },
        1000: { price: 199, perDownload: 0.199 },
    };

    const plans = [
        {
            id: "free",
            name: "Free",
            description: "Perfect for trying out Campaigo",
            price: 0,
            currency: "₹",
            period: "forever",
            icon: Gift,
            gradient: "from-gray-500 to-gray-600",
            features: [
                "200 campaign creations",
                "Basic templates",
                "Standard export quality",
                "Community support",
                "Watermark on exports",
            ],
            limits: {
                campaigns: 200,
            },
            cta: "Start Free",
            popular: false,
        },
        {
            id: "pro",
            name: "Pro",
            description: "For creators who need more",
            price: 9,
            currency: "₹",
            period: "per campaign",
            icon: Zap,
            gradient: "from-amber-500 to-orange-500",
            features: [
                "Unlimited campaigns",
                "Premium templates",
                "High-quality exports",
                "Priority support",
                "No watermark",
                "Custom fonts",
                "API access",
            ],
            limits: {
                campaigns: -1, // Unlimited
            },
            cta: "Go Pro",
            popular: true,
        },
        {
            id: "pay_as_you_go",
            name: "Pay As You Go",
            description: "Pay only for downloads",
            price: selectedDownloads === 400 ? 90 : 199,
            currency: "₹",
            period: `for ${selectedDownloads} downloads`,
            icon: Download,
            gradient: "from-emerald-500 to-teal-500",
            features: [
                "Unlimited campaigns",
                "Premium templates",
                "High-quality exports",
                "Priority support",
                "No watermark",
                "Custom fonts",
                "API access",
                "Bulk download credits",
            ],
            limits: {
                downloads: selectedDownloads,
            },
            cta: "Buy Credits",
            popular: false,
        },
    ];

    return (
        <div className={`min-h-screen ${theme.bg} ${theme.text} transition-colors duration-300`}>
            {/* Background */}
            <div className="fixed inset-0 pointer-events-none">
                <div className={`absolute inset-0 ${isDark ? "bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)]" : "bg-[linear-gradient(to_right,#00000008_1px,transparent_1px),linear-gradient(to_bottom,#00000008_1px,transparent_1px)]"} bg-[size:60px_60px]`}></div>
                <div className={`absolute top-0 left-1/4 w-[600px] h-[600px] ${isDark ? "bg-purple-500/10" : "bg-purple-500/5"} rounded-full blur-[150px]`}></div>
                <div className={`absolute bottom-0 right-1/4 w-[500px] h-[500px] ${isDark ? "bg-blue-500/10" : "bg-blue-500/5"} rounded-full blur-[120px]`}></div>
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
                            Start free, upgrade when you need. No hidden fees, cancel anytime.
                        </p>
                    </div>

                    {/* Pricing Cards */}
                    <div className="grid md:grid-cols-3 gap-6 max-w-5xl mx-auto mb-16">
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
                                    <span className={`text-4xl font-bold ${theme.text}`}>
                                        {plan.currency}{plan.price}
                                    </span>
                                    <span className={`text-sm ${theme.textMuted} ml-2`}>
                                        {plan.period}
                                    </span>
                                </div>

                                {/* Download Credits Selector for Pay As You Go */}
                                {plan.id === "pay_as_you_go" && (
                                    <div className="mb-6">
                                        <p className={`text-xs ${theme.textMuted} mb-2`}>Select credits:</p>
                                        <div className="grid grid-cols-2 gap-2">
                                            <button
                                                onClick={() => setSelectedDownloads(400)}
                                                className={`p-3 rounded-xl border text-center transition-all ${selectedDownloads === 400
                                                    ? (isDark ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400' : 'bg-emerald-50 border-emerald-500 text-emerald-700')
                                                    : `${theme.card} ${theme.border} ${theme.textSecondary}`
                                                    }`}
                                            >
                                                <div className="text-lg font-bold">400</div>
                                                <div className="text-xs">₹90</div>
                                            </button>
                                            <button
                                                onClick={() => setSelectedDownloads(1000)}
                                                className={`p-3 rounded-xl border text-center transition-all ${selectedDownloads === 1000
                                                    ? (isDark ? 'bg-emerald-500/20 border-emerald-500/50 text-emerald-400' : 'bg-emerald-50 border-emerald-500 text-emerald-700')
                                                    : `${theme.card} ${theme.border} ${theme.textSecondary}`
                                                    }`}
                                            >
                                                <div className="text-lg font-bold">1000</div>
                                                <div className="text-xs">₹199</div>
                                            </button>
                                        </div>
                                    </div>
                                )}

                                <ul className="space-y-3 mb-6">
                                    {plan.features.map((feature, i) => (
                                        <li key={i} className={`flex items-center gap-2 text-sm ${theme.textSecondary}`}>
                                            <Check className="w-4 h-4 text-emerald-500 flex-shrink-0" />
                                            {feature}
                                        </li>
                                    ))}
                                </ul>

                                <Link
                                    href={user ? "/dashboard" : "/auth/signup"}
                                    className={`w-full flex items-center justify-center gap-2 py-3 rounded-xl font-semibold transition-all ${plan.popular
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

                    {/* FAQ Section */}
                    <div className="max-w-3xl mx-auto">
                        <h2 className={`text-2xl font-bold ${theme.text} text-center mb-8`}>
                            Frequently Asked Questions
                        </h2>
                        <div className="space-y-4">
                            {[
                                {
                                    q: "What counts as a campaign creation?",
                                    a: "Each time you create a new campaign template in the builder counts as one creation. Editing existing campaigns doesn't count."
                                },
                                {
                                    q: "What are download credits?",
                                    a: "Download credits are used when end-users download generated images from your campaign links. Each download uses one credit."
                                },
                                {
                                    q: "Do unused credits expire?",
                                    a: "No, your download credits never expire. Use them whenever you need."
                                },
                                {
                                    q: "Can I upgrade or downgrade anytime?",
                                    a: "Yes! You can change your plan at any time. Pro credits are calculated per campaign created."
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
