"use client";

import { CAMPAIGN_PLAN_LIMITS } from "@/lib/plans";
import { useState } from "react";
import Link from "next/link";
import { useTheme } from "@/context/ThemeContext";
import { useAuth } from "@/context/AuthContext";
import Header from "@/components/common/Header";
import Footer from "@/components/common/Footer";
import {
    Check,
    Zap,
    Sparkles,
    ArrowRight,
    Crown,
    Gift,
    Star,
    X
} from "lucide-react";

export default function PricingPage() {
    const { isDark, theme } = useTheme();
    const { user } = useAuth();

    // Mirrors what the app actually sells (src/lib/plans.ts and the dashboard purchase flow)
    type PlanCard = {
        id: string; name: string; icon: typeof Gift; price: string; period: string; pricePrefix?: string;
        description: string; gradient: string; popular: boolean; cta: string;
        features: { text: string; included: boolean; comingSoon?: boolean }[];
        extras?: { label: string; value: string }[];
    };
    const plans: PlanCard[] = [
        {
            id: "free",
            name: "Free",
            icon: Gift,
            price: "0",
            period: "/ campaign",
            description: "Perfect for trying out Campaigo",
            gradient: "from-gray-500 to-gray-600",
            popular: false,
            features: [
                { text: "Unlimited free campaigns", included: true },
                { text: "Up to 200 creations per campaign", included: true },
                { text: "Campaign valid for 30 days", included: true },
                { text: "Shareable link & custom slug", included: true },
                { text: "Bulk creation from CSV", included: false },
            ],
            cta: "Start Free",
        },
        {
            id: "basic",
            name: "Basic",
            icon: Star,
            price: String(CAMPAIGN_PLAN_LIMITS.basic.price),
            period: "/ campaign (one-time)",
            description: "For campaigns that need to stay live",
            gradient: "from-blue-500 to-indigo-500",
            popular: false,
            features: [
                { text: `Up to ${CAMPAIGN_PLAN_LIMITS.basic.downloadLimit} creations`, included: true },
                { text: "No expiry", included: true },
                { text: "Shareable link & custom slug", included: true },
                { text: "Top up creations anytime", included: true },
                { text: "Bulk creation from CSV", included: false },
            ],
            cta: "Choose Basic",
        },
        {
            id: "pro",
            name: "Pro",
            icon: Zap,
            price: String(CAMPAIGN_PLAN_LIMITS.pro.price),
            period: "/ campaign (one-time)",
            description: "For big campaigns and teams",
            gradient: "from-amber-500 to-orange-500",
            popular: true,
            features: [
                { text: `Up to ${CAMPAIGN_PLAN_LIMITS.pro.downloadLimit} creations`, included: true },
                { text: "No expiry", included: true },
                { text: "Shareable link & custom slug", included: true },
                { text: "Top up creations anytime", included: true },
                { text: "Bulk creation from CSV", included: true },
            ],
            extras: [
                { label: "Top-up packs", value: "200 for ₹9 · 500 for ₹19 · 2000 for ₹49" },
                { label: "API access", value: "Included" },
            ],
            cta: "Go Pro",
        },
    ];

    const comparisonFeatures = [
        { name: "Price", free: "Free", basic: `₹${CAMPAIGN_PLAN_LIMITS.basic.price} / campaign`, pro: `₹${CAMPAIGN_PLAN_LIMITS.pro.price} / campaign` },
        { name: "Creations per campaign", free: "200", basic: String(CAMPAIGN_PLAN_LIMITS.basic.downloadLimit), pro: String(CAMPAIGN_PLAN_LIMITS.pro.downloadLimit) },
        { name: "Campaign validity", free: "30 days", basic: "No expiry", pro: "No expiry" },
        { name: "Top-up packs", free: false, basic: true, pro: true },
        { name: "Bulk creation (CSV)", free: false, basic: false, pro: true },
        { name: "API access", free: true, basic: true, pro: true },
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
                            Start free. Pay once per campaign when you need more. No subscriptions, no hidden fees.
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
                                            <li key={i} className={`flex items-start gap-2 text-sm ${feature.comingSoon || !feature.included ? theme.textMuted : theme.textSecondary}`}>
                                                {feature.included ? (
                                                    <Check className={`w-4 h-4 flex-shrink-0 mt-0.5 ${feature.comingSoon ? 'text-gray-400' : 'text-emerald-500'}`} />
                                                ) : (
                                                    <X className="w-4 h-4 flex-shrink-0 mt-0.5 text-gray-400" />
                                                )}
                                                <span className={feature.included ? undefined : 'line-through opacity-70'}>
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
                                    href={user ? "/dashboard" : "/auth/signup"}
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

                    <p className={`text-center text-sm ${theme.textSecondary} -mt-12 mb-20`}>
                        Need unlimited campaigns, white-label or a custom setup?{' '}
                        <Link href="/contact" className="text-amber-500 font-medium hover:underline">Talk to us about Enterprise</Link>
                    </p>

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
                                                <Star className="w-4 h-4 mx-auto mb-1 text-blue-500" />
                                                Basic
                                            </th>
                                            <th className={`text-center px-6 py-4 text-sm font-semibold ${theme.text}`}>
                                                <Zap className="w-4 h-4 mx-auto mb-1 text-amber-500" />
                                                Pro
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
                                                    {typeof feature.basic === 'boolean' ? (
                                                        feature.basic ? (
                                                            <Check className="w-4 h-4 mx-auto text-emerald-500" />
                                                        ) : (
                                                            <X className="w-4 h-4 mx-auto text-red-400" />
                                                        )
                                                    ) : (
                                                        <span className={`text-sm ${theme.textSecondary}`}>{feature.basic}</span>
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
                                    a: "Free campaigns stop accepting new images 30 days after they are created. For a campaign that stays live, create it on Basic or Pro."
                                },
                                {
                                    q: "What counts as a 'creation'?",
                                    a: "A creation is counted each time an end-user generates and downloads a personalized image from your campaign link."
                                },
                                {
                                    q: "What if my campaign runs out of creations?",
                                    a: "Top up any Basic or Pro campaign from your dashboard: 200 creations for ₹9, 500 for ₹19 or 2000 for ₹49. Your link keeps working."
                                },
                                {
                                    q: "How do I pay?",
                                    a: "Choose Basic or Pro on your dashboard, pay by UPI and submit your transaction reference. Once we verify it, the credit appears on your dashboard."
                                },
                                {
                                    q: "Can I upgrade anytime?",
                                    a: "Plans are per campaign. Pick Basic or Pro when you create a campaign, and top up creations whenever you need more."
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

            <Footer />
        </div>
    );
}
