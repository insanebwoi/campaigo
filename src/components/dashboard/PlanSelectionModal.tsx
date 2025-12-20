"use client";

import React from 'react';
import { useTheme } from '@/context/ThemeContext';
import { useRouter } from 'next/navigation';
import { Check, Sparkles, Clock, Download, X } from 'lucide-react';
import StandardModal from '@/components/common/StandardModal';

interface PlanSelectionModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function PlanSelectionModal({ isOpen, onClose }: PlanSelectionModalProps) {
    const { isDark, theme } = useTheme();
    const router = useRouter();

    const handleSelectPlan = (plan: 'free' | 'pro') => {
        // Navigate to builder with plan parameter
        router.push(`/builder?plan=${plan}`);
        onClose();
    };

    return (
        <StandardModal
            isOpen={isOpen}
            onClose={onClose}
            title="Choose Your Campaign Plan"
            maxWidth="max-w-2xl"
        >
            <div className="space-y-6">
                <p className={`text-center ${theme.textMuted}`}>
                    Select a plan for your new campaign
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Free Plan */}
                    <div
                        onClick={() => handleSelectPlan('free')}
                        className={`cursor-pointer p-6 rounded-2xl border-2 transition-all hover:scale-[1.02] ${isDark ? 'border-white/10 hover:border-white/30 bg-white/[0.02]' : 'border-gray-200 hover:border-gray-400 bg-gray-50'}`}
                    >
                        <div className="text-center mb-6">
                            <div className={`w-14 h-14 rounded-2xl ${isDark ? 'bg-gray-500/10' : 'bg-gray-100'} flex items-center justify-center mx-auto mb-4`}>
                                <Sparkles className={`w-7 h-7 ${theme.textMuted}`} />
                            </div>
                            <h3 className={`text-xl font-bold ${theme.text}`}>Free</h3>
                            <p className={`text-sm ${theme.textMuted} mt-1`}>Perfect for trying out Campaigo</p>
                            <p className={`text-3xl font-bold ${theme.text} mt-2`}>₹0</p>
                        </div>

                        <ul className="space-y-3">
                            <li className="flex items-center gap-3">
                                <div className={`w-5 h-5 rounded-full ${isDark ? 'bg-green-500/10' : 'bg-green-50'} flex items-center justify-center`}>
                                    <Check className="w-3 h-3 text-green-500" />
                                </div>
                                <span className={`text-sm ${theme.textSecondary}`}>Campaign creation (Free)</span>
                            </li>
                            <li className="flex items-center gap-3">
                                <div className={`w-5 h-5 rounded-full ${isDark ? 'bg-amber-500/10' : 'bg-amber-50'} flex items-center justify-center`}>
                                    <Clock className="w-3 h-3 text-amber-500" />
                                </div>
                                <span className={`text-sm ${theme.textSecondary}`}>1 month validity (auto-terminated)</span>
                            </li>
                            <li className="flex items-center gap-3">
                                <div className={`w-5 h-5 rounded-full ${isDark ? 'bg-amber-500/10' : 'bg-amber-50'} flex items-center justify-center`}>
                                    <Download className="w-3 h-3 text-amber-500" />
                                </div>
                                <span className={`text-sm ${theme.textSecondary}`}>Up to 200 creations per campaign</span>
                            </li>
                            <li className="flex items-center gap-3">
                                <div className={`w-5 h-5 rounded-full ${isDark ? 'bg-green-500/10' : 'bg-green-50'} flex items-center justify-center`}>
                                    <Check className="w-3 h-3 text-green-500" />
                                </div>
                                <span className={`text-sm ${theme.textSecondary}`}>Standard export quality</span>
                            </li>
                        </ul>

                        <button className={`w-full mt-6 py-3 rounded-xl border ${theme.border} ${theme.text} font-semibold transition-all hover:bg-gray-100 dark:hover:bg-white/5`}>
                            Start Free
                        </button>
                    </div>

                    {/* Pro Plan */}
                    <div
                        onClick={() => handleSelectPlan('pro')}
                        className={`cursor-pointer p-6 rounded-2xl border-2 transition-all hover:scale-[1.02] relative overflow-hidden ${isDark ? 'border-amber-500/50 bg-amber-500/5' : 'border-amber-400 bg-amber-50'}`}
                    >
                        {/* Popular Badge */}
                        <div className="absolute top-4 right-4">
                            <span className="px-3 py-1 text-xs font-bold bg-amber-500 text-white rounded-full">
                                RECOMMENDED
                            </span>
                        </div>

                        <div className="text-center mb-6">
                            <div className={`w-14 h-14 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center mx-auto mb-4 shadow-lg`}>
                                <Sparkles className="w-7 h-7 text-white" />
                            </div>
                            <h3 className={`text-xl font-bold ${theme.text}`}>Pro</h3>
                            <p className={`text-sm ${theme.textMuted} mt-1`}>Template-based monthly pricing</p>
                            <p className={`text-3xl font-bold ${theme.text} mt-2`}>₹29<span className="text-base font-normal">/campaign</span></p>
                            <p className={`text-xs ${theme.textMuted}`}>(one-time)</p>
                        </div>

                        <ul className="space-y-3">
                            <li className="flex items-center gap-3">
                                <div className={`w-5 h-5 rounded-full bg-green-500/10 flex items-center justify-center`}>
                                    <Check className="w-3 h-3 text-green-500" />
                                </div>
                                <span className={`text-sm ${theme.textSecondary}`}>No campaign expiry</span>
                            </li>
                            <li className="flex items-center gap-3">
                                <div className={`w-5 h-5 rounded-full bg-green-500/10 flex items-center justify-center`}>
                                    <Download className="w-3 h-3 text-green-500" />
                                </div>
                                <span className={`text-sm ${theme.textSecondary}`}>500 creations FREE/month</span>
                            </li>
                            <li className="flex items-center gap-3">
                                <div className={`w-5 h-5 rounded-full bg-green-500/10 flex items-center justify-center`}>
                                    <Check className="w-3 h-3 text-green-500" />
                                </div>
                                <span className={`text-sm ${theme.textSecondary}`}>High-quality exports</span>
                            </li>
                            <li className="flex items-center gap-3">
                                <div className={`w-5 h-5 rounded-full bg-green-500/10 flex items-center justify-center`}>
                                    <Check className="w-3 h-3 text-green-500" />
                                </div>
                                <span className={`text-sm ${theme.textSecondary}`}>Campaign analytics</span>
                            </li>
                        </ul>

                        <button className={`w-full mt-6 py-3 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-bold shadow-lg hover:shadow-xl transition-all`}>
                            Go Pro - ₹29
                        </button>
                    </div>
                </div>
            </div>
        </StandardModal>
    );
}
