import React, { useState, useEffect } from 'react';
import { Copy, Share2, Edit, Check, ExternalLink, Globe, Link2, Lock, Info, Download } from 'lucide-react';
import toast from 'react-hot-toast';
import { useTheme } from '@/context/ThemeContext';
import StandardModal from '../common/StandardModal';
import { db } from '@/lib/firebase';
import { doc, updateDoc } from 'firebase/firestore';

interface ShareCampaignModalProps {
    isOpen: boolean;
    onClose: () => void;
    campaignId: string;
    title: string;
    description: string;
    previewUrl: string | null;
    onEdit: () => void;
    customSlug?: string;
    visibility?: 'public' | 'link' | 'private';
    onVisibilityChange?: (visibility: 'public' | 'link' | 'private') => void;
}

export default function ShareCampaignModal({
    isOpen,
    onClose,
    campaignId,
    title,
    description,
    previewUrl,
    onEdit,
    customSlug,
    visibility: initialVisibility = 'link',
    onVisibilityChange
}: ShareCampaignModalProps) {
    const { isDark, theme } = useTheme();
    const [copied, setCopied] = useState(false);
    const [shareLink, setShareLink] = useState('');
    const [visibility, setVisibility] = useState<'public' | 'link' | 'private'>(initialVisibility);
    const [showVisibilityInfo, setShowVisibilityInfo] = useState(false);
    const [isUpdating, setIsUpdating] = useState(false);

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const finalId = customSlug || campaignId;
            setShareLink(`${window.location.origin}/c/${finalId}`);
        }
    }, [campaignId, customSlug]);

    useEffect(() => {
        setVisibility(initialVisibility);
    }, [initialVisibility]);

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

    const handleDownload = async () => {
        if (!previewUrl) return;
        try {
            const link = document.createElement('a');
            link.download = `${title || 'campaign'}-${Date.now()}.png`;
            link.href = previewUrl;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            toast.success("Download started!");
        } catch (err) {
            toast.error("Failed to download");
        }
    };

    const handleVisibilityChange = async (newVisibility: 'public' | 'link' | 'private') => {
        setVisibility(newVisibility);
        setIsUpdating(true);

        try {
            // Update in Firestore
            if (campaignId) {
                await updateDoc(doc(db, "campaigns", campaignId), {
                    visibility: newVisibility
                });
            }
            onVisibilityChange?.(newVisibility);
            toast.success(`Visibility changed to ${newVisibility}`);
        } catch (error) {
            console.error("Error updating visibility:", error);
            toast.error("Failed to update visibility");
        } finally {
            setIsUpdating(false);
        }
    };

    const visibilityOptions = [
        {
            value: 'public' as const,
            label: 'Public',
            icon: Globe,
            description: 'Anyone can find and view',
            color: 'text-green-500',
            bg: isDark ? 'bg-green-500/10' : 'bg-green-50'
        },
        {
            value: 'link' as const,
            label: 'Link Only',
            icon: Link2,
            description: 'Only with link',
            color: 'text-blue-500',
            bg: isDark ? 'bg-blue-500/10' : 'bg-blue-50'
        },
        {
            value: 'private' as const,
            label: 'Private',
            icon: Lock,
            description: 'Only you',
            color: 'text-amber-500',
            bg: isDark ? 'bg-amber-500/10' : 'bg-amber-50'
        }
    ];

    return (
        <StandardModal
            isOpen={isOpen}
            onClose={onClose}
            title="Share Campaign"
            maxWidth="max-w-lg"
        >
            <div className="flex flex-col gap-5">
                {/* Preview Section */}
                <div className={`relative ${isDark ? 'bg-gradient-to-br from-purple-900/30 to-blue-900/30' : 'bg-gradient-to-br from-indigo-50 to-purple-50'} p-5 rounded-2xl flex items-center gap-4 border ${theme.border}`}>
                    {previewUrl ? (
                        <div className={`w-20 h-20 flex-shrink-0 rounded-xl shadow-lg overflow-hidden border-2 ${isDark ? 'border-white/10' : 'border-white'}`}>
                            <img
                                src={previewUrl}
                                alt="Campaign Preview"
                                className="w-full h-full object-cover"
                            />
                        </div>
                    ) : (
                        <div className={`w-20 h-20 flex-shrink-0 rounded-xl ${theme.bgTertiary} flex items-center justify-center ${theme.textMuted}`}>
                            <Globe className="w-8 h-8" />
                        </div>
                    )}
                    <div className="flex-1 min-w-0">
                        <div className={`text-xs font-medium mb-1 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`}>
                            ✓ Campaign Saved
                        </div>
                        <h2 className={`text-lg font-bold ${theme.text} truncate`}>
                            {title || "Untitled Campaign"}
                        </h2>
                        <p className={`text-sm ${theme.textSecondary} truncate`}>
                            {description || "No description"}
                        </p>
                    </div>
                </div>

                {/* Visibility Options */}
                <div className="space-y-3">
                    <div className="flex items-center justify-between">
                        <label className={`text-sm font-semibold ${theme.text}`}>Visibility</label>
                        <button
                            onClick={() => setShowVisibilityInfo(!showVisibilityInfo)}
                            className={`text-xs ${theme.textMuted} hover:${theme.text} flex items-center gap-1`}
                        >
                            <Info className="w-3.5 h-3.5" />
                            How it works?
                        </button>
                    </div>

                    {showVisibilityInfo && (
                        <div className={`p-3 rounded-xl ${isDark ? 'bg-blue-500/10 border-blue-500/20' : 'bg-blue-50 border-blue-100'} border text-xs ${theme.textSecondary} space-y-2`}>
                            <p><strong className="text-green-500">Public:</strong> Your campaign appears in searches and anyone can view/create from it.</p>
                            <p><strong className="text-blue-500">Link Only:</strong> Campaign is hidden from searches but anyone with the direct link can access it.</p>
                            <p><strong className="text-amber-500">Private:</strong> Only you can see this campaign. Others will see "Campaign not found".</p>
                        </div>
                    )}

                    <div className="flex gap-2">
                        {visibilityOptions.map((option) => (
                            <button
                                key={option.value}
                                onClick={() => handleVisibilityChange(option.value)}
                                disabled={isUpdating}
                                className={`flex-1 p-3 rounded-xl border-2 transition-all disabled:opacity-50 ${visibility === option.value
                                        ? `${option.bg} border-current ${option.color}`
                                        : `${theme.bgSecondary} border-transparent ${theme.textMuted} hover:border-gray-300 dark:hover:border-gray-600`
                                    }`}
                            >
                                <option.icon className={`w-5 h-5 mx-auto mb-1 ${visibility === option.value ? option.color : ''}`} />
                                <span className="block text-xs font-medium">{option.label}</span>
                            </button>
                        ))}
                    </div>
                </div>

                {/* Share Link */}
                {visibility !== 'private' && (
                    <div className="space-y-2">
                        <label className={`text-xs font-semibold ${theme.textMuted} uppercase tracking-wider`}>
                            Campaign Link
                        </label>
                        <div className="flex items-center gap-2">
                            <div className={`flex-1 flex items-center px-4 py-3 ${theme.bgSecondary} border ${theme.border} rounded-xl`}>
                                <input
                                    type="text"
                                    readOnly
                                    value={shareLink}
                                    className={`flex-1 bg-transparent text-sm ${theme.text} outline-none`}
                                />
                            </div>
                            <button
                                onClick={handleCopy}
                                className={`p-3 rounded-xl transition-all ${copied
                                    ? isDark ? 'bg-emerald-500/20 text-emerald-400' : 'bg-emerald-100 text-emerald-600'
                                    : `${theme.bgSecondary} border ${theme.border} ${theme.textSecondary} hover:${theme.text}`
                                    }`}
                                title="Copy Link"
                            >
                                {copied ? <Check size={18} /> : <Copy size={18} />}
                            </button>
                        </div>
                    </div>
                )}

                {visibility === 'private' && (
                    <div className={`p-4 rounded-xl ${isDark ? 'bg-amber-500/10' : 'bg-amber-50'} border ${isDark ? 'border-amber-500/20' : 'border-amber-100'} text-center`}>
                        <Lock className="w-5 h-5 text-amber-500 mx-auto mb-2" />
                        <p className={`text-sm ${theme.textSecondary}`}>
                            This campaign is private. Only you can access it.
                        </p>
                    </div>
                )}

                {/* Action Buttons */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    <button
                        onClick={handleDownload}
                        disabled={!previewUrl}
                        className={`flex flex-col items-center justify-center gap-1 p-3 rounded-xl ${isDark ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-700'} hover:opacity-80 transition disabled:opacity-50`}
                    >
                        <Download className="w-5 h-5" />
                        <span className="text-xs font-medium">Download</span>
                    </button>

                    <button
                        onClick={handleShare}
                        disabled={visibility === 'private'}
                        className={`flex flex-col items-center justify-center gap-1 p-3 rounded-xl ${isDark ? 'bg-indigo-500/10 text-indigo-400' : 'bg-indigo-50 text-indigo-700'} hover:opacity-80 transition disabled:opacity-50`}
                    >
                        <Share2 className="w-5 h-5" />
                        <span className="text-xs font-medium">Share</span>
                    </button>

                    <button
                        onClick={handleOpenLink}
                        disabled={visibility === 'private'}
                        className={`flex flex-col items-center justify-center gap-1 p-3 rounded-xl ${theme.bgSecondary} ${theme.text} hover:opacity-80 transition disabled:opacity-50`}
                    >
                        <ExternalLink className="w-5 h-5" />
                        <span className="text-xs font-medium">Open</span>
                    </button>

                    <button
                        onClick={onEdit}
                        className={`flex flex-col items-center justify-center gap-1 p-3 rounded-xl ${isDark ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-50 text-amber-700'} hover:opacity-80 transition`}
                    >
                        <Edit className="w-5 h-5" />
                        <span className="text-xs font-medium">Edit</span>
                    </button>
                </div>
            </div>
        </StandardModal>
    );
}
