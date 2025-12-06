"use client";

import { useAuth } from "@/context/AuthContext";
import { db } from "@/lib/firebase";
import { doc, updateDoc } from "firebase/firestore";
import { useRouter } from "next/navigation";
import { useState } from "react";
import toast from "react-hot-toast";
import Link from "next/link";
import { ArrowLeft, Check, Sparkles, Zap, Crown, Shield, Users, Building2, Layers, Globe, Code2, ChevronDown } from "lucide-react";

// Currency configuration with pricing
const currencies = {
    USD: { symbol: "$", name: "US Dollar", code: "USD", flag: "🇺🇸" },
    INR: { symbol: "₹", name: "Indian Rupee", code: "INR", flag: "🇮🇳" },
    EUR: { symbol: "€", name: "Euro", code: "EUR", flag: "🇪🇺" },
    GBP: { symbol: "£", name: "British Pound", code: "GBP", flag: "🇬🇧" },
    AUD: { symbol: "A$", name: "Australian Dollar", code: "AUD", flag: "🇦🇺" },
};

// Pricing in different currencies
const pricing = {
    free: {
        monthly: { USD: 0, INR: 0, EUR: 0, GBP: 0, AUD: 0 },
        yearly: { USD: 0, INR: 0, EUR: 0, GBP: 0, AUD: 0 },
    },
    pro: {
        monthly: { USD: 29, INR: 2399, EUR: 27, GBP: 23, AUD: 45 },
        yearly: { USD: 279, INR: 22999, EUR: 259, GBP: 219, AUD: 429 },
    },
    enterprise: {
        monthly: { USD: 99, INR: 7999, EUR: 89, GBP: 79, AUD: 149 },
        yearly: { USD: 949, INR: 76999, EUR: 859, GBP: 749, AUD: 1429 },
    },
};

type CurrencyCode = keyof typeof currencies;
type PlanType = 'free' | 'pro' | 'enterprise';

export default function SubscriptionPage() {
    const { user, refreshUser } = useAuth();
    const router = useRouter();
    const [processing, setProcessing] = useState(false);
    const [selectedPlan, setSelectedPlan] = useState<'monthly' | 'yearly'>('monthly');
    const [currency, setCurrency] = useState<CurrencyCode>('USD');
    const [showCurrencyDropdown, setShowCurrencyDropdown] = useState(false);

    const handleSubscribe = async (plan: PlanType) => {
        if (!user) {
            router.push('/auth/signup');
            return;
        }
        if (plan === 'free') {
            toast.success("You're on the Free plan!");
            return;
        }
        if (plan === 'enterprise') {
            toast.success("Contact sales for Enterprise plan.");
            return;
        }

        setProcessing(true);

        try {
            await new Promise(resolve => setTimeout(resolve, 1500));

            const userRef = doc(db, "users", user.uid);
            await updateDoc(userRef, {
                subscription: {
                    plan: plan,
                    status: "active",
                    expiry: Date.now() + (selectedPlan === 'yearly' ? 365 : 30) * 24 * 60 * 60 * 1000,
                }
            });

            await refreshUser();
            toast.success("Subscription activated!");
            router.push("/dashboard");
        } catch (error) {
            console.error("Subscription error:", error);
            toast.error("Failed to activate subscription.");
        } finally {
            setProcessing(false);
        }
    };

    const plans: {
        id: PlanType;
        name: string;
        description: string;
        popular?: boolean;
        features: string[];
        icon: React.ReactNode;
    }[] = [
            {
                id: 'free',
                name: 'Free',
                description: 'Perfect for getting started',
                icon: <Users className="w-6 h-6" />,
                features: [
                    '3 Campaigns',
                    'Basic templates',
                    'Standard export quality',
                    'Community support',
                    '100 generations/month',
                ],
            },
            {
                id: 'pro',
                name: 'Pro',
                description: 'Best for professionals',
                popular: true,
                icon: <Zap className="w-6 h-6" />,
                features: [
                    'Unlimited Campaigns',
                    'All premium templates',
                    'High-quality exports',
                    'Priority support',
                    'API access (1,000 req/day)',
                    'Custom fonts upload',
                    'Remove watermark',
                    'Analytics dashboard',
                ],
            },
            {
                id: 'enterprise',
                name: 'Enterprise',
                description: 'For large organizations',
                icon: <Building2 className="w-6 h-6" />,
                features: [
                    'Everything in Pro',
                    'Unlimited API requests',
                    'SSO & Team management',
                    'Dedicated account manager',
                    'Custom integrations',
                    'SLA guarantee',
                    'White-label option',
                    'On-premise deployment',
                ],
            },
        ];

    const formatPrice = (amount: number) => {
        const curr = currencies[currency];
        if (amount === 0) return 'Free';

        // Format with proper separators
        if (currency === 'INR') {
            return `${curr.symbol}${amount.toLocaleString('en-IN')}`;
        }
        return `${curr.symbol}${amount.toLocaleString()}`;
    };

    const getMonthlyEquivalent = (plan: PlanType) => {
        if (plan === 'free') return '';
        const yearly = pricing[plan].yearly[currency];
        const monthly = Math.floor(yearly / 12);
        const curr = currencies[currency];
        if (currency === 'INR') {
            return `${curr.symbol}${monthly.toLocaleString('en-IN')}/mo`;
        }
        return `${curr.symbol}${monthly}/mo`;
    };

    const getSavingsPercentage = (plan: PlanType) => {
        if (plan === 'free') return 0;
        const monthly = pricing[plan].monthly[currency] * 12;
        const yearly = pricing[plan].yearly[currency];
        return Math.round(((monthly - yearly) / monthly) * 100);
    };

    return (
        <div className="min-h-screen bg-[#FAFBFC]">
            {/* Header */}
            <header className="sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-gray-100">
                <div className="max-w-7xl mx-auto px-6 py-4">
                    <div className="flex items-center justify-between">
                        <div className="flex items-center gap-4">
                            <button
                                onClick={() => router.back()}
                                className="p-2.5 hover:bg-gray-100 rounded-xl transition-colors text-[#6B7280] hover:text-[#1A1D26]"
                            >
                                <ArrowLeft className="w-5 h-5" />
                            </button>
                            <Link href="/" className="flex items-center gap-3">
                                <div className="w-10 h-10 bg-[#1A1D26] rounded-xl flex items-center justify-center">
                                    <Layers className="w-5 h-5 text-white" />
                                </div>
                                <span className="text-xl font-bold text-[#1A1D26]">Campaigo</span>
                            </Link>
                        </div>
                        <div className="flex items-center gap-4">
                            {/* Currency Selector */}
                            <div className="relative">
                                <button
                                    onClick={() => setShowCurrencyDropdown(!showCurrencyDropdown)}
                                    className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 rounded-xl transition-colors text-sm font-medium"
                                >
                                    <Globe className="w-4 h-4 text-gray-600" />
                                    <span>{currency}</span>
                                    <ChevronDown className="w-4 h-4 text-gray-400" />
                                </button>
                                {showCurrencyDropdown && (
                                    <div className="absolute right-0 top-12 w-56 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50">
                                        {Object.entries(currencies).map(([code, curr]) => (
                                            <button
                                                key={code}
                                                onClick={() => {
                                                    setCurrency(code as CurrencyCode);
                                                    setShowCurrencyDropdown(false);
                                                }}
                                                className={`w-full px-4 py-3 flex items-center gap-3 text-left hover:bg-gray-50 transition-colors ${currency === code ? 'bg-gray-50' : ''
                                                    }`}
                                            >
                                                <span className="text-xl">{curr.flag}</span>
                                                <div>
                                                    <div className="font-medium text-sm text-gray-900">{curr.code}</div>
                                                    <div className="text-xs text-gray-500">{curr.name}</div>
                                                </div>
                                                {currency === code && (
                                                    <Check className="w-4 h-4 text-emerald-500 ml-auto" />
                                                )}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>
                            <Link href="/dashboard" className="text-sm text-[#6B7280] hover:text-[#1A1D26] font-medium transition-colors">
                                Dashboard
                            </Link>
                        </div>
                    </div>
                </div>
            </header>

            <main className="max-w-7xl mx-auto px-6 py-16">
                {/* Hero */}
                <div className="text-center mb-12">
                    <div className="inline-flex items-center gap-2 bg-amber-50 text-amber-700 px-4 py-2 rounded-full text-sm font-medium mb-6">
                        <Crown className="w-4 h-4" />
                        Simple, Transparent Pricing
                    </div>
                    <h1 className="text-4xl md:text-5xl font-bold text-[#1A1D26] mb-4">
                        Choose Your Plan
                    </h1>
                    <p className="text-lg text-[#6B7280] max-w-xl mx-auto">
                        Start free and scale as you grow. All plans include a 14-day free trial.
                    </p>
                </div>

                {/* Plan Toggle */}
                <div className="flex items-center justify-center gap-4 mb-12">
                    <button
                        onClick={() => setSelectedPlan('monthly')}
                        className={`px-6 py-3 rounded-xl font-semibold transition-all ${selectedPlan === 'monthly'
                            ? 'bg-[#1A1D26] text-white shadow-lg'
                            : 'bg-white text-[#6B7280] border border-gray-200 hover:border-gray-300'
                            }`}
                    >
                        Monthly
                    </button>
                    <button
                        onClick={() => setSelectedPlan('yearly')}
                        className={`px-6 py-3 rounded-xl font-semibold transition-all relative ${selectedPlan === 'yearly'
                            ? 'bg-[#1A1D26] text-white shadow-lg'
                            : 'bg-white text-[#6B7280] border border-gray-200 hover:border-gray-300'
                            }`}
                    >
                        Yearly
                        <span className="absolute -top-2 -right-4 bg-emerald-500 text-white text-xs px-2 py-0.5 rounded-full font-semibold">
                            Save 20%
                        </span>
                    </button>
                </div>

                {/* Pricing Cards */}
                <div className="grid md:grid-cols-3 gap-6 mb-16">
                    {plans.map((plan) => (
                        <div
                            key={plan.id}
                            className={`relative bg-white rounded-3xl border overflow-hidden transition-all ${plan.popular
                                ? 'border-[#1A1D26] shadow-xl scale-105 z-10'
                                : 'border-gray-100 shadow-lg hover:border-gray-200'
                                }`}
                        >
                            {plan.popular && (
                                <div className="absolute top-0 left-0 right-0 bg-[#1A1D26] text-white text-center py-2 text-sm font-semibold">
                                    Most Popular
                                </div>
                            )}

                            <div className={`px-8 py-8 ${plan.popular ? 'pt-14' : ''}`}>
                                {/* Plan Header */}
                                <div className="flex items-center gap-3 mb-4">
                                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${plan.popular ? 'bg-[#1A1D26] text-white' : 'bg-gray-100 text-gray-600'
                                        }`}>
                                        {plan.icon}
                                    </div>
                                    <div>
                                        <h3 className="text-xl font-bold text-[#1A1D26]">{plan.name}</h3>
                                        <p className="text-sm text-[#6B7280]">{plan.description}</p>
                                    </div>
                                </div>

                                {/* Price */}
                                <div className="mb-6">
                                    <div className="flex items-end gap-2">
                                        <span className="text-4xl font-bold text-[#1A1D26]">
                                            {formatPrice(pricing[plan.id][selectedPlan][currency])}
                                        </span>
                                        {plan.id !== 'free' && (
                                            <span className="text-[#6B7280] mb-1">
                                                /{selectedPlan === 'monthly' ? 'month' : 'year'}
                                            </span>
                                        )}
                                    </div>
                                    {selectedPlan === 'yearly' && plan.id !== 'free' && (
                                        <p className="text-emerald-600 text-sm font-medium mt-1">
                                            {getMonthlyEquivalent(plan.id)} • Save {getSavingsPercentage(plan.id)}%
                                        </p>
                                    )}
                                </div>

                                {/* CTA Button */}
                                <button
                                    onClick={() => handleSubscribe(plan.id)}
                                    disabled={processing}
                                    className={`w-full py-4 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 ${plan.popular
                                        ? 'bg-[#1A1D26] text-white hover:bg-[#2A2D36]'
                                        : 'bg-gray-100 text-[#1A1D26] hover:bg-gray-200'
                                        } disabled:opacity-50`}
                                >
                                    {processing ? (
                                        <>
                                            <div className="w-5 h-5 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                                            Processing...
                                        </>
                                    ) : plan.id === 'free' ? (
                                        'Get Started Free'
                                    ) : plan.id === 'enterprise' ? (
                                        'Contact Sales'
                                    ) : (
                                        <>
                                            Subscribe Now
                                            <Sparkles className="w-4 h-4" />
                                        </>
                                    )}
                                </button>
                            </div>

                            {/* Features */}
                            <div className="px-8 py-6 bg-gray-50 border-t border-gray-100">
                                <p className="text-sm font-semibold text-[#1A1D26] mb-4">
                                    {plan.id === 'free' ? 'Includes:' : plan.id === 'pro' ? 'Everything in Free, plus:' : 'Everything in Pro, plus:'}
                                </p>
                                <ul className="space-y-3">
                                    {plan.features.map((feature, index) => (
                                        <li key={index} className="flex items-start gap-3">
                                            <Check className="w-5 h-5 text-emerald-500 flex-shrink-0 mt-0.5" />
                                            <span className="text-sm text-[#4B5563]">{feature}</span>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    ))}
                </div>

                {/* Currency Note */}
                <div className="text-center mb-16">
                    <p className="text-sm text-[#9CA3AF]">
                        Prices shown in {currencies[currency].name} ({currencies[currency].code}).
                        <button
                            onClick={() => setShowCurrencyDropdown(true)}
                            className="text-[#1A1D26] font-medium ml-1 hover:underline"
                        >
                            Change currency
                        </button>
                    </p>
                </div>

                {/* FAQ Section */}
                <div className="max-w-3xl mx-auto">
                    <h2 className="text-2xl font-bold text-[#1A1D26] text-center mb-8">Frequently Asked Questions</h2>
                    <div className="space-y-4">
                        {[
                            {
                                q: "Can I switch plans later?",
                                a: "Yes! You can upgrade or downgrade your plan at any time. Changes take effect immediately, and we'll prorate your billing."
                            },
                            {
                                q: "What payment methods do you accept?",
                                a: "We accept all major credit cards (Visa, MasterCard, American Express), PayPal, and bank transfers for Enterprise plans."
                            },
                            {
                                q: "Is there a refund policy?",
                                a: "Yes, we offer a 30-day money-back guarantee on all paid plans. No questions asked."
                            },
                            {
                                q: "What's included in the API access?",
                                a: "Pro plans include 1,000 API requests per day. Enterprise plans have unlimited API access with priority support."
                            }
                        ].map((faq, i) => (
                            <div key={i} className="bg-white rounded-2xl p-6 border border-gray-100">
                                <h3 className="font-semibold text-[#1A1D26] mb-2">{faq.q}</h3>
                                <p className="text-[#6B7280] text-sm">{faq.a}</p>
                            </div>
                        ))}
                    </div>
                </div>

                {/* Trust Badges */}
                <div className="flex flex-wrap items-center justify-center gap-8 mt-16 text-[#9CA3AF]">
                    <div className="flex items-center gap-2">
                        <Shield className="w-5 h-5" />
                        <span className="text-sm font-medium">Secure Payment</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <Check className="w-5 h-5" />
                        <span className="text-sm font-medium">30-Day Guarantee</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <Code2 className="w-5 h-5" />
                        <span className="text-sm font-medium">API Included</span>
                    </div>
                    <div className="flex items-center gap-2">
                        <Globe className="w-5 h-5" />
                        <span className="text-sm font-medium">5 Currencies Supported</span>
                    </div>
                </div>
            </main>
        </div>
    );
}
