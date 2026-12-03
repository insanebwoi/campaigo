"use client";

import React, { useState } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Check, Sparkles, Clock, Download, ArrowLeft, Loader2, Zap, Star } from 'lucide-react';
import StandardModal from '@/components/common/StandardModal';
import CampaignSetupModal from './CampaignSetupModal';
import { db } from '@/lib/firebase';
import { addDoc, collection } from 'firebase/firestore';
import toast from 'react-hot-toast';

interface PlanSelectionModalProps {
    isOpen: boolean;
    onClose: () => void;
}

// Plan configuration
const PLANS = {
    free: { price: 0, downloads: 200, expiry: '1 month' },
    basic: { price: 29, downloads: 400, expiry: 'unlimited' },
    pro: { price: 99, downloads: 800, expiry: 'unlimited' }
};

export default function PlanSelectionModal({ isOpen, onClose }: PlanSelectionModalProps) {
    const { isDark, theme } = useTheme();
    const router = useRouter();
    const { user } = useAuth();
    const [step, setStep] = useState<'select' | 'payment' | 'setup'>('select');
    const [selectedPlan, setSelectedPlan] = useState<'free' | 'basic' | 'pro'>('free');
    const [transactionId, setTransactionId] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const UPI_ID = "ihsanmohammed320-1@okaxis";
    const PAYEE_NAME = "Campaigo";
    const WHATSAPP_NUMBER = "919746222320";

    // Get current plan price
    const currentAmount = PLANS[selectedPlan].price;

    // Generate UPI deep link
    const upiLink = `upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(PAYEE_NAME)}&am=${currentAmount}&cu=INR`;

    // Generate QR code URL using a free QR API
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiLink)}`;

    const handleSelectPlan = (plan: 'free' | 'basic' | 'pro') => {
        setSelectedPlan(plan);
        if (plan === 'free') {
            // For free plan, go directly to setup
            setStep('setup');
        } else {
            // For paid plans, show payment first
            setStep('payment');
        }
    };

    const handlePaymentSubmit = async () => {
        if (transactionId.length !== 4) {
            toast.error('Please enter exactly 4 digits');
            return;
        }

        if (!user) {
            toast.error('Please login first');
            return;
        }

        setIsSubmitting(true);
        // Open the WhatsApp tab now, while we still have the click; browsers block
        // window.open() after an await. It is pointed at WhatsApp once the request is saved.
        const whatsappTab = window.open('', '_blank');

        try {
            // Save request to Firestore
            await addDoc(collection(db, "proRequests"), {
                userId: user.uid,
                userEmail: user.email,
                userName: user.displayName || user.email,
                transactionLast4: transactionId,
                amount: currentAmount,
                plan: selectedPlan, // Store which plan was purchased
                status: 'pending',
                createdAt: Date.now()
            });

            // Create WhatsApp message with standard Unicode symbols
            const planName = selectedPlan.toUpperCase();
            const message = `━━━━━━━━━━━━━━━━━━━━\n` +
                `    ${planName} PLAN REQUEST\n` +
                `━━━━━━━━━━━━━━━━━━━━\n\n` +
                `❙i❙ User: ${user.displayName || user.email}\n` +
                `❙@❙ Email: ${user.email}\n` +
                `❙#❙ User ID: ${user.uid}\n` +
                `❙₹❙ Amount: ₹${currentAmount}\n` +
                `❙★❙ Plan: ${planName}\n` +
                `❙*❙ Transaction: ****${transactionId}\n` +
                `❙◷❙ Date: ${new Date().toLocaleString('en-IN')}\n\n` +
                `━━━━━━━━━━━━━━━━━━━━`;

            const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

            toast.success("Request submitted! We'll add your credit once the payment is verified.");
            if (whatsappTab) {
                whatsappTab.location.href = whatsappUrl;
            } else {
                window.location.href = whatsappUrl;
            }
            handleClose();

        } catch (error) {
            whatsappTab?.close();
            console.error('Error submitting request:', error);
            toast.error('Failed to submit request. Please try again.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleCampaignSetup = (data: { name: string; description: string; tags: string[] }) => {
        // Navigate to builder with campaign details as query params
        const params = new URLSearchParams({
            plan: selectedPlan,
            name: data.name,
            description: data.description || '',
            tags: data.tags.join(',')
        });
        router.push(`/builder?${params.toString()}`);
        handleClose();
    };

    const handleBack = () => {
        if (step === 'payment' || step === 'setup') {
            setStep('select');
            setTransactionId('');
        }
    };

    const handleClose = () => {
        setStep('select');
        setSelectedPlan('free');
        setTransactionId('');
        onClose();
    };

    // Show Campaign Setup Modal
    if (step === 'setup') {
        return (
            <CampaignSetupModal
                isOpen={isOpen}
                onClose={handleClose}
                onSubmit={handleCampaignSetup}
                plan={selectedPlan}
            />
        );
    }

    return (
        <StandardModal
            isOpen={isOpen}
            onClose={handleClose}
            title={step === 'select' ? "Choose Your Campaign Plan" : `Complete Payment - ${selectedPlan.charAt(0).toUpperCase() + selectedPlan.slice(1)}`}
            maxWidth="max-w-4xl"
        >
            <div className="space-y-6">
                {step === 'select' ? (
                    <>
                        <p className={`text-center ${theme.textMuted}`}>
                            Select a plan for your new campaign
                        </p>

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                            {/* Free Plan */}
                            <div
                                onClick={() => handleSelectPlan('free')}
                                className={`cursor-pointer p-5 rounded-2xl border-2 transition-all hover:scale-[1.02] ${isDark ? 'border-white/10 hover:border-white/30 bg-white/[0.02]' : 'border-gray-200 hover:border-gray-400 bg-gray-50'}`}
                            >
                                <div className="text-center mb-5">
                                    <div className={`w-12 h-12 rounded-xl ${isDark ? 'bg-gray-500/10' : 'bg-gray-100'} flex items-center justify-center mx-auto mb-3`}>
                                        <Sparkles className={`w-6 h-6 ${theme.textMuted}`} />
                                    </div>
                                    <h3 className={`text-lg font-bold ${theme.text}`}>Free</h3>
                                    <p className={`text-xs ${theme.textMuted} mt-1`}>Try it out</p>
                                    <p className={`text-2xl font-bold ${theme.text} mt-2`}>₹0</p>
                                </div>

                                <ul className="space-y-2 text-sm">
                                    <li className="flex items-center gap-2">
                                        <Clock className="w-4 h-4 text-amber-500 flex-shrink-0" />
                                        <span className={theme.textSecondary}>1 month validity</span>
                                    </li>
                                    <li className="flex items-center gap-2">
                                        <Download className="w-4 h-4 text-amber-500 flex-shrink-0" />
                                        <span className={theme.textSecondary}>200 creations</span>
                                    </li>
                                    <li className="flex items-center gap-2">
                                        <Check className="w-4 h-4 text-green-500 flex-shrink-0" />
                                        <span className={theme.textSecondary}>Standard quality</span>
                                    </li>
                                </ul>

                                <button className={`w-full mt-5 py-2.5 rounded-xl border ${theme.border} ${theme.text} font-semibold transition-all hover:bg-gray-100 dark:hover:bg-white/5 text-sm`}>
                                    Start Free
                                </button>
                            </div>

                            {/* Basic Plan */}
                            <div
                                onClick={() => handleSelectPlan('basic')}
                                className={`cursor-pointer p-5 rounded-2xl border-2 transition-all hover:scale-[1.02] relative ${isDark ? 'border-blue-500/50 bg-blue-500/5' : 'border-blue-400 bg-blue-50'}`}
                            >
                                <div className="text-center mb-5">
                                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br from-blue-400 to-blue-600 flex items-center justify-center mx-auto mb-3 shadow-lg`}>
                                        <Star className="w-6 h-6 text-white" />
                                    </div>
                                    <h3 className={`text-lg font-bold ${theme.text}`}>Basic</h3>
                                    <p className={`text-xs ${theme.textMuted} mt-1`}>For regular users</p>
                                    <p className={`text-2xl font-bold ${theme.text} mt-2`}>₹29<span className="text-sm font-normal">/campaign</span></p>
                                </div>

                                <ul className="space-y-2 text-sm">
                                    <li className="flex items-center gap-2">
                                        <Check className="w-4 h-4 text-green-500 flex-shrink-0" />
                                        <span className={theme.textSecondary}>No expiry</span>
                                    </li>
                                    <li className="flex items-center gap-2">
                                        <Download className="w-4 h-4 text-green-500 flex-shrink-0" />
                                        <span className={theme.textSecondary}>400 creations</span>
                                    </li>
                                    <li className="flex items-center gap-2">
                                        <Check className="w-4 h-4 text-green-500 flex-shrink-0" />
                                        <span className={theme.textSecondary}>High-quality exports</span>
                                    </li>
                                </ul>

                                <button className={`w-full mt-5 py-2.5 rounded-xl bg-gradient-to-r from-blue-500 to-blue-600 text-white font-bold shadow-lg hover:shadow-xl transition-all text-sm`}>
                                    Get Basic - ₹29
                                </button>
                            </div>

                            {/* Pro Plan */}
                            <div
                                onClick={() => handleSelectPlan('pro')}
                                className={`cursor-pointer p-5 rounded-2xl border-2 transition-all hover:scale-[1.02] relative overflow-hidden ${isDark ? 'border-amber-500/50 bg-amber-500/5' : 'border-amber-400 bg-amber-50'}`}
                            >
                                {/* Popular Badge */}
                                <div className="absolute top-3 right-3">
                                    <span className="px-2 py-0.5 text-xs font-bold bg-amber-500 text-white rounded-full">
                                        BEST VALUE
                                    </span>
                                </div>

                                <div className="text-center mb-5">
                                    <div className={`w-12 h-12 rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center mx-auto mb-3 shadow-lg`}>
                                        <Zap className="w-6 h-6 text-white" />
                                    </div>
                                    <h3 className={`text-lg font-bold ${theme.text}`}>Pro</h3>
                                    <p className={`text-xs ${theme.textMuted} mt-1`}>For power users</p>
                                    <p className={`text-2xl font-bold ${theme.text} mt-2`}>₹99<span className="text-sm font-normal">/campaign</span></p>
                                </div>

                                <ul className="space-y-2 text-sm">
                                    <li className="flex items-center gap-2">
                                        <Check className="w-4 h-4 text-green-500 flex-shrink-0" />
                                        <span className={theme.textSecondary}>No expiry</span>
                                    </li>
                                    <li className="flex items-center gap-2">
                                        <Download className="w-4 h-4 text-green-500 flex-shrink-0" />
                                        <span className={theme.textSecondary}>800 creations</span>
                                    </li>
                                    <li className="flex items-center gap-2">
                                        <Check className="w-4 h-4 text-green-500 flex-shrink-0" />
                                        <span className={theme.textSecondary}>Bulk creation</span>
                                    </li>
                                    <li className="flex items-center gap-2">
                                        <Check className="w-4 h-4 text-green-500 flex-shrink-0" />
                                        <span className={theme.textSecondary}>Priority support</span>
                                    </li>
                                </ul>

                                <button className={`w-full mt-5 py-2.5 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-bold shadow-lg hover:shadow-xl transition-all text-sm`}>
                                    Go Pro - ₹99
                                </button>
                            </div>
                        </div>
                    </>
                ) : (
                    /* Payment Step */
                    <div className="space-y-6">
                        <button
                            onClick={handleBack}
                            className={`flex items-center gap-2 ${theme.textMuted} hover:${theme.text} transition-colors`}
                        >
                            <ArrowLeft className="w-4 h-4" />
                            Back to plans
                        </button>

                        <div className="text-center">
                            <div className={`inline-block px-4 py-1.5 mb-3 rounded-full text-sm font-bold ${selectedPlan === 'pro' ? 'bg-amber-500/20 text-amber-500' : 'bg-blue-500/20 text-blue-500'}`}>
                                {selectedPlan.toUpperCase()} PLAN
                            </div>
                            <h3 className={`text-xl font-bold ${theme.text} mb-2`}>Pay ₹{currentAmount} via UPI</h3>
                            <p className={theme.textMuted}>Scan the QR code or use UPI ID to pay</p>
                        </div>

                        {/* QR Code */}
                        <div className="flex justify-center">
                            <div className={`p-4 rounded-2xl ${isDark ? 'bg-white' : 'bg-white'} shadow-lg`}>
                                <img
                                    src={qrCodeUrl}
                                    alt="Payment QR Code"
                                    className="w-48 h-48"
                                />
                            </div>
                        </div>

                        {/* UPI ID Display */}
                        <div className={`text-center p-4 rounded-xl ${isDark ? 'bg-white/5' : 'bg-gray-50'} border ${theme.border}`}>
                            <p className={`text-xs ${theme.textMuted} mb-1`}>Paying to</p>
                            <p className={`font-bold text-lg ${theme.text} mb-3`}>{PAYEE_NAME}</p>
                            <div className={`h-px ${theme.divider} my-3`}></div>
                            <p className={`text-xs ${theme.textMuted} mb-1`}>UPI ID</p>
                            <p className={`font-mono font-bold ${theme.text}`}>{UPI_ID}</p>
                            <p className={`text-xs ${theme.textMuted} mt-3`}>
                                Amount: <span className={`font-bold text-lg ${selectedPlan === 'pro' ? 'text-amber-500' : 'text-blue-500'}`}>₹{currentAmount}</span>
                            </p>
                        </div>

                        {/* Transaction ID Input */}
                        <div className="space-y-3">
                            <label className={`block text-sm font-medium ${theme.text}`}>
                                Enter last 4 digits of Transaction ID
                            </label>
                            <input
                                type="text"
                                value={transactionId}
                                onChange={(e) => setTransactionId(e.target.value.replace(/\D/g, '').slice(0, 4))}
                                placeholder="XXXX"
                                maxLength={4}
                                className={`w-full px-4 py-4 text-center text-2xl font-mono font-bold tracking-[0.5em] rounded-xl border ${theme.border} ${theme.bgSecondary} ${theme.text} focus:border-amber-500 outline-none transition-all`}
                            />
                            <p className={`text-xs ${theme.textMuted} text-center`}>
                                Find this in your UPI app's transaction details
                            </p>
                        </div>

                        {/* Submit Button */}
                        <button
                            onClick={handlePaymentSubmit}
                            disabled={transactionId.length !== 4 || isSubmitting}
                            className={`w-full py-4 rounded-xl ${selectedPlan === 'pro' ? 'bg-gradient-to-r from-amber-500 to-orange-500' : 'bg-gradient-to-r from-blue-500 to-blue-600'} text-white font-bold shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2`}
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="w-5 h-5 animate-spin" />
                                    Submitting...
                                </>
                            ) : (
                                <>
                                    Verify & Submit
                                </>
                            )}
                        </button>

                        <p className={`text-xs ${theme.textMuted} text-center`}>
                            After submitting, you'll be redirected to WhatsApp to confirm with our team.
                            Your {selectedPlan} campaign will be activated within 24 hours.
                        </p>
                    </div>
                )}
            </div>
        </StandardModal>
    );
}
