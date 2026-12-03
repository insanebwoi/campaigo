"use client";

import React, { useState } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { db } from '@/lib/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import StandardModal from '@/components/common/StandardModal';
import { Zap, Download, Check, AlertCircle, Copy, MessageCircle, ArrowRight } from 'lucide-react';
import toast from 'react-hot-toast';

interface RechargeModalProps {
    isOpen: boolean;
    onClose: () => void;
    campaignId: string;
    campaignName: string;
    currentDownloads: number;
    downloadLimit: number;
}

// Recharge plans
const RECHARGE_PLANS = [
    { id: 'basic', downloads: 200, price: 9, popular: false },
    { id: 'standard', downloads: 500, price: 19, popular: true },
    { id: 'premium', downloads: 2000, price: 49, popular: false },
];

export default function RechargeModal({
    isOpen,
    onClose,
    campaignId,
    campaignName,
    currentDownloads,
    downloadLimit
}: RechargeModalProps) {
    const { isDark, theme } = useTheme();
    const { user } = useAuth();
    const [selectedPlan, setSelectedPlan] = useState<string>('standard');
    const [showPayment, setShowPayment] = useState(false);
    const [transactionId, setTransactionId] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [copied, setCopied] = useState(false);

    const UPI_ID = "ihsanmohammed320-1@okaxis";
    const PAYEE_NAME = "Campaigo";
    const WHATSAPP_NUMBER = "919746222320";

    const currentPlan = RECHARGE_PLANS.find(p => p.id === selectedPlan);
    const currentAmount = currentPlan?.price || 19;
    const currentDownloadCount = currentPlan?.downloads || 500;

    // Generate UPI deep link
    const upiLink = `upi://pay?pa=${UPI_ID}&pn=${encodeURIComponent(PAYEE_NAME)}&am=${currentAmount}&cu=INR&tn=${encodeURIComponent(`Recharge ${currentDownloadCount} downloads - ${campaignName}`)}`;

    // Generate QR code URL
    const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(upiLink)}`;

    const handleCopyUPI = async () => {
        try {
            await navigator.clipboard.writeText(UPI_ID);
            setCopied(true);
            toast.success("UPI ID copied!");
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            toast.error("Failed to copy");
        }
    };

    const handlePayNow = () => {
        window.open(upiLink, '_blank');
    };

    const handleSubmitRequest = async () => {
        if (!transactionId.trim()) {
            toast.error("Please enter the transaction ID");
            return;
        }

        if (!user) {
            toast.error("Please login to continue");
            return;
        }

        setIsSubmitting(true);
        try {
            // Create recharge request in Firebase
            await addDoc(collection(db, "rechargeRequests"), {
                userId: user.uid,
                userEmail: user.email,
                userName: user.displayName || user.email,
                campaignId,
                campaignName,
                plan: selectedPlan,
                downloads: currentDownloadCount,
                amount: currentAmount,
                transactionId: transactionId.trim(),
                status: 'pending',
                createdAt: serverTimestamp(),
            });

            toast.success("Recharge request submitted! We'll verify and add downloads within 24 hours.");
            onClose();
        } catch (error) {
            console.error("Error submitting recharge request:", error);
            toast.error("Failed to submit request. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleWhatsApp = () => {
        const message = `Hi, I've made a payment of ₹${currentAmount} for ${currentDownloadCount} downloads recharge.\n\nCampaign: ${campaignName}\nCampaign ID: ${campaignId}\nTransaction ID: ${transactionId || '[Please provide]'}\n\nPlease verify and add the downloads.`;
        window.open(`https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`, '_blank');
    };

    return (
        <StandardModal
            isOpen={isOpen}
            onClose={onClose}
            title="Recharge Downloads"
            maxWidth="max-w-lg"
        >
            <div className="space-y-6">
                {/* Current Status */}
                <div className={`p-4 rounded-xl ${isDark ? 'bg-red-500/10 border-red-500/20' : 'bg-red-50 border-red-200'} border`}>
                    <div className="flex items-center gap-3">
                        <AlertCircle className="w-5 h-5 text-red-500" />
                        <div>
                            <p className={`font-medium ${theme.text}`}>{currentDownloads >= downloadLimit ? 'Download Limit Reached' : 'Running Low on Downloads'}</p>
                            <p className={`text-sm ${theme.textMuted}`}>
                                Used {currentDownloads} of {downloadLimit} downloads
                            </p>
                        </div>
                    </div>
                </div>

                {!showPayment ? (
                    <>
                        {/* Plan Selection */}
                        <div className="space-y-3">
                            <p className={`text-sm font-medium ${theme.text}`}>Select Recharge Plan</p>
                            <div className="grid grid-cols-1 gap-3">
                                {RECHARGE_PLANS.map((plan) => (
                                    <button
                                        key={plan.id}
                                        onClick={() => setSelectedPlan(plan.id)}
                                        className={`relative p-4 rounded-xl border-2 transition-all ${selectedPlan === plan.id
                                            ? isDark
                                                ? 'border-amber-500 bg-amber-500/10'
                                                : 'border-amber-500 bg-amber-50'
                                            : `${theme.border} ${theme.bgSecondary} hover:border-gray-400`
                                            }`}
                                    >
                                        {plan.popular && (
                                            <span className="absolute -top-2 right-4 px-2 py-0.5 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-bold rounded-full">
                                                POPULAR
                                            </span>
                                        )}
                                        <div className="flex items-center justify-between">
                                            <div className="flex items-center gap-3">
                                                <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${selectedPlan === plan.id
                                                    ? 'bg-amber-500 text-white'
                                                    : isDark ? 'bg-white/10' : 'bg-gray-100'
                                                    }`}>
                                                    <Download className="w-5 h-5" />
                                                </div>
                                                <div className="text-left">
                                                    <p className={`font-bold ${theme.text}`}>{plan.downloads} Downloads</p>
                                                    <p className={`text-xs ${theme.textMuted}`}>
                                                        ₹{(plan.price / plan.downloads * 100).toFixed(1)} per 100 downloads
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="text-right">
                                                <p className={`text-2xl font-bold ${selectedPlan === plan.id ? 'text-amber-500' : theme.text}`}>
                                                    ₹{plan.price}
                                                </p>
                                            </div>
                                        </div>
                                        {selectedPlan === plan.id && (
                                            <div className="absolute top-4 left-4">
                                                <Check className="w-5 h-5 text-amber-500" />
                                            </div>
                                        )}
                                    </button>
                                ))}
                            </div>
                        </div>

                        {/* Continue Button */}
                        <button
                            onClick={() => setShowPayment(true)}
                            className="w-full py-4 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2"
                        >
                            Continue to Payment
                            <ArrowRight className="w-5 h-5" />
                        </button>
                    </>
                ) : (
                    <>
                        {/* Payment Section */}
                        <div className="text-center space-y-4">
                            <div className={`inline-block px-4 py-1.5 rounded-full text-sm font-bold bg-amber-500/20 text-amber-500`}>
                                {currentDownloadCount} DOWNLOADS
                            </div>
                            <h3 className={`text-xl font-bold ${theme.text}`}>Pay ₹{currentAmount} via UPI</h3>
                            <p className={theme.textMuted}>Scan the QR code or use UPI ID to pay</p>
                        </div>

                        {/* QR Code */}
                        <div className="flex justify-center">
                            <div className="p-4 rounded-2xl bg-white shadow-lg">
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
                            <div className="flex items-center justify-center gap-2">
                                <p className={`font-mono font-bold ${theme.text}`}>{UPI_ID}</p>
                                <button
                                    onClick={handleCopyUPI}
                                    className={`p-1.5 rounded-lg ${theme.buttonSecondary} ${theme.buttonSecondaryHover}`}
                                >
                                    {copied ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                                </button>
                            </div>
                            <p className={`text-xs ${theme.textMuted} mt-3`}>
                                Amount: <span className="font-bold text-lg text-amber-500">₹{currentAmount}</span>
                            </p>
                        </div>

                        {/* Pay Now Button (Mobile) */}
                        <button
                            onClick={handlePayNow}
                            className="w-full py-3 bg-gradient-to-r from-amber-500 to-orange-500 text-white font-bold rounded-xl shadow-lg hover:shadow-xl transition-all flex items-center justify-center gap-2 md:hidden"
                        >
                            <Zap className="w-5 h-5" />
                            Pay Now via UPI App
                        </button>

                        {/* Transaction ID Input */}
                        <div className="space-y-3">
                            <label className={`block text-sm font-medium ${theme.text}`}>
                                Enter UPI Transaction ID / Reference Number
                            </label>
                            <input
                                type="text"
                                value={transactionId}
                                onChange={(e) => setTransactionId(e.target.value)}
                                placeholder="e.g., 123456789012"
                                className={`w-full px-4 py-3 rounded-xl border ${theme.border} ${theme.bgSecondary} ${theme.text} focus:ring-2 focus:ring-amber-500 focus:border-transparent`}
                            />
                            <p className={`text-xs ${theme.textMuted}`}>
                                Find this in your UPI app's transaction details
                            </p>
                        </div>

                        {/* Submit Button */}
                        <button
                            onClick={handleSubmitRequest}
                            disabled={isSubmitting || !transactionId.trim()}
                            className={`w-full py-4 rounded-xl font-bold transition-all flex items-center justify-center gap-2 ${isSubmitting || !transactionId.trim()
                                ? 'bg-gray-300 dark:bg-gray-700 text-gray-500 cursor-not-allowed'
                                : 'bg-gradient-to-r from-emerald-500 to-green-500 text-white hover:shadow-xl'
                                }`}
                        >
                            {isSubmitting ? (
                                <>
                                    <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                                    Submitting...
                                </>
                            ) : (
                                <>
                                    <Check className="w-5 h-5" />
                                    Submit for Verification
                                </>
                            )}
                        </button>

                        {/* WhatsApp Support */}
                        <button
                            onClick={handleWhatsApp}
                            className={`w-full py-3 rounded-xl border ${theme.border} ${theme.text} font-medium transition-all flex items-center justify-center gap-2 hover:bg-green-500/10`}
                        >
                            <MessageCircle className="w-5 h-5 text-green-500" />
                            Need Help? Contact on WhatsApp
                        </button>

                        {/* Back Button */}
                        <button
                            onClick={() => setShowPayment(false)}
                            className={`w-full py-2 text-sm ${theme.textMuted} hover:${theme.text} transition-colors`}
                        >
                            ← Back to Plan Selection
                        </button>
                    </>
                )}
            </div>
        </StandardModal>
    );
}
