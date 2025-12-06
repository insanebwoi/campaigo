"use client";

import React, { useState } from 'react';
import { X, Copy, Share2, Edit, Check, ExternalLink, Download } from 'lucide-react';
import toast from 'react-hot-toast';
import { useTheme } from '@/context/ThemeContext';

interface ShareCampaignModalProps {
    isOpen: boolean;
    onClose: () => void;
    campaignId: string;
    title: string;
    description: string;
    previewUrl: string | null;
    onEdit: () => void;
}

export default function ShareCampaignModal({
    isOpen,
    onClose,
    campaignId,
    title,
    description,
    previewUrl,
    onEdit
}: ShareCampaignModalProps) {
    const { isDark, theme } = useTheme();
    const [copied, setCopied] = useState(false);
    const [shareLink, setShareLink] = useState('');

    React.useEffect(() => {
        if (typeof window !== 'undefined') {
            setShareLink(`${window.location.origin}/c?id=${campaignId}`);
        }
    }, [campaignId]);

    if (!isOpen) return null;

    const handleCopy = async () => {
        try {
            await navigator.clipboard.writeText(shareLink);
            setCopied(true);
            toast.success("Link copied to clipboard!");
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            toast.error("Failed to copy link");
        }
    };

    const handleShare = async () => {
        if (navigator.share) {
            try {
                await navigator.share({
                    title: title,
                    text: description,
                    url: shareLink,
                });
            } catch (err) {
                console.log('Error sharing:', err);
            }
        } else {
            handleCopy();
        }
    };

    const handleOpenLink = () => {
        window.open(shareLink, '_blank');
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
            <div
                className={`${theme.modal} rounded-2xl shadow-2xl w-full max-w-md overflow-hidden border ${theme.border} transform transition-all`}
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header / Preview Section */}
                <div className={`relative ${isDark ? 'bg-gradient-to-br from-purple-900/30 to-blue-900/30' : 'bg-gradient-to-br from-indigo-50 to-purple-50'} p-6 flex flex-col items-center text-center border-b ${theme.border}`}>
                    <button
                        onClick={onClose}
                        className={`absolute top-4 right-4 p-2 ${theme.textSecondary} hover:${theme.text} ${theme.buttonSecondary} rounded-full transition-colors`}
                    >
                        <X size={20} />
                    </button>

                    {/* Success Badge */}
                    <div className={`mb-4 px-4 py-1.5 rounded-full ${isDark ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-100 text-emerald-700'} text-sm font-medium flex items-center gap-2`}>
                        <Check className="w-4 h-4" />
                        Campaign Saved Successfully
                    </div>

                    {previewUrl ? (
                        <div className={`w-32 h-32 mb-4 rounded-xl shadow-lg overflow-hidden border-4 ${isDark ? 'border-white/10' : 'border-white'} transform hover:scale-105 transition-transform duration-300`}>
                            <img
                                src={previewUrl}
                                alt="Campaign Preview"
                                className="w-full h-full object-cover"
                            />
                        </div>
                    ) : (
                        <div className={`w-32 h-32 mb-4 rounded-xl ${theme.bgTertiary} animate-pulse flex items-center justify-center ${theme.textMuted}`}>
                            No Preview
                        </div>
                    )}

                    <h2 className={`text-xl font-bold ${theme.text} mb-1 line-clamp-1`}>
                        {title || "Untitled Campaign"}
                    </h2>
                    <p className={`text-sm ${theme.textSecondary} line-clamp-2 max-w-[80%]`}>
                        {description || "No description provided."}
                    </p>
                </div>

                {/* Content Section */}
                <div className="p-6 space-y-6">

                    {/* Share Link Input */}
                    <div className="space-y-2">
                        <label className={`text-xs font-semibold ${theme.textMuted} uppercase tracking-wider`}>
                            Share Link
                        </label>
                        <div className="flex items-center gap-2">
                            <div className="flex-1 relative">
                                <input
                                    type="text"
                                    readOnly
                                    value={shareLink}
                                    className={`w-full pl-4 pr-12 py-3 ${theme.input} border ${theme.border} rounded-xl text-sm ${theme.inputFocus} outline-none transition-all`}
                                />
                                <div className="absolute right-2 top-1/2 -translate-y-1/2">
                                    <button
                                        onClick={handleCopy}
                                        className={`p-2 rounded-lg transition-all duration-200 ${copied
                                                ? isDark ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-100 text-emerald-600'
                                                : `${theme.buttonSecondary} ${theme.textSecondary} hover:${theme.text}`
                                            }`}
                                        title="Copy Link"
                                    >
                                        {copied ? <Check size={16} /> : <Copy size={16} />}
                                    </button>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="grid grid-cols-2 gap-3">
                        <button
                            onClick={handleShare}
                            className={`flex items-center justify-center gap-2 py-3 px-4 ${theme.button} ${theme.buttonHover} rounded-xl font-medium transition-colors shadow-lg`}
                        >
                            <Share2 size={18} />
                            <span>Share</span>
                        </button>

                        <button
                            onClick={handleOpenLink}
                            className={`flex items-center justify-center gap-2 py-3 px-4 ${theme.buttonSecondary} border ${theme.border} ${theme.buttonSecondaryHover} ${theme.text} rounded-xl font-medium transition-colors`}
                        >
                            <ExternalLink size={18} />
                            <span>Open</span>
                        </button>
                    </div>

                    {/* Edit Button */}
                    <button
                        onClick={onEdit}
                        className={`w-full flex items-center justify-center gap-2 py-3 px-4 ${theme.buttonSecondary} border ${theme.border} ${theme.buttonSecondaryHover} ${theme.textSecondary} rounded-xl font-medium transition-colors`}
                    >
                        <Edit size={18} />
                        <span>Edit Campaign Details</span>
                    </button>
                </div>
            </div>
        </div>
    );
}
