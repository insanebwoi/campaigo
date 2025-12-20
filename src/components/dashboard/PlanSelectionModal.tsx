"use client";

import React, { useState } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { Check, Sparkles, Clock, Download, ArrowLeft, Loader2 } from 'lucide-react';
import StandardModal from '@/components/common/StandardModal';
import CampaignSetupModal from './CampaignSetupModal';
import { db } from '@/lib/firebase';
import { addDoc, collection } from 'firebase/firestore';
import toast from 'react-hot-toast';

interface PlanSelectionModalProps {
    isOpen: boolean;
    onClose: () => void;
}

export default function PlanSelectionModal({ isOpen, onClose }: PlanSelectionModalProps) {
    const { isDark, theme } = useTheme();
    const router = useRouter();
    const { user } = useAuth();
    const [step, setStep] = useState<'select' | 'payment' | 'setup'>('select');
    const [selectedPlan, setSelectedPlan] = useState<'free' | 'pro'>('free');
    const [transactionId, setTransactionId] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    const UPI_ID = "919746222320@upi";
    const AMOUNT = 29;
    const PAYEE_NAME = "Campaigo";
    const WHATSAPP_NUMBER = "919746222320";

    // Generate UPI deep link
    const upiLink = `upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(PAYEE_NAME)}&am=${AMOUNT}&cu=INR`;

    // Generate QR code URL using a free QR API
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiLink)}`;

    const handleSelectPlan = (plan: 'free' | 'pro') => {
        setSelectedPlan(plan);
        if (plan === 'free') {
            // For free plan, go directly to setup
            setStep('setup');
        } else {
            // For pro plan, show payment first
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

        try {
            // Save pro request to Firestore
            await addDoc(collection(db, "proRequests"), {
                userId: user.uid,
                userEmail: user.email,
                userName: user.displayName || user.email,
                transactionLast4: transactionId,
                amount: AMOUNT,
                status: 'pending',
                createdAt: Date.now()
            });

            // Create WhatsApp message with standard Unicode symbols
            const message = `━━━━━━━━━━━━━━━━━━━━\n` +
                `    PRO PLAN REQUEST\n` +
                `━━━━━━━━━━━━━━━━━━━━\n\n` +
                `❙i❙ User: ${user.displayName || user.email}\n` +
                `❙@❙ Email: ${user.email}\n` +
                `❙#❙ User ID: ${user.uid}\n` +
                `❙₹❙ Amount: ₹${AMOUNT}\n` +
                `❙*❙ Transaction: ****${transactionId}\n` +
                `❙◷❙ Date: ${new Date().toLocaleString('en-IN')}\n\n` +
                `━━━━━━━━━━━━━━━━━━━━`;

            const whatsappUrl = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

            toast.success('Request submitted! Redirecting to WhatsApp...');

            // Open WhatsApp
            setTimeout(() => {
                window.open(whatsappUrl, '_blank');
                handleClose();
            }, 1000);

        } catch (error) {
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
            title={step === 'select' ? "Choose Your Campaign Plan" : "Complete Payment"}
            maxWidth="max-w-2xl"
        >
            <div className="space-y-6">
                {step === 'select' ? (
                    <>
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
                            <h3 className={`text-xl font-bold ${theme.text} mb-2`}>Pay ₹29 via UPI</h3>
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
                            <p className={`text-xs ${theme.textMuted} mb-1`}>UPI ID</p>
                            <p className={`font-mono font-bold ${theme.text}`}>{UPI_ID}</p>
                            <p className={`text-xs ${theme.textMuted} mt-2`}>Amount: <span className="font-bold text-amber-500">₹{AMOUNT}</span></p>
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
                            className={`w-full py-4 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white font-bold shadow-lg hover:shadow-xl transition-all disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2`}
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
                            Your Pro campaign will be activated within 24 hours.
                        </p>
                    </div>
                )}
            </div>
        </StandardModal>
    );
}
