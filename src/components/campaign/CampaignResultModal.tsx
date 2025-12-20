import React, { useState } from 'react';
import { Download, Share2, Copy, Check, Globe, Link2, Lock, Eye, EyeOff, Info } from 'lucide-react';
import toast from 'react-hot-toast';
import { useTheme } from '@/context/ThemeContext';
import StandardModal from '../common/StandardModal';

interface CampaignResultModalProps {
    isOpen: boolean;
    onClose: () => void;
    imageUrl: string | null;
    campaignId?: string;
    onVisibilityChange?: (visibility: 'public' | 'link' | 'private') => void;
    currentVisibility?: 'public' | 'link' | 'private';
}

export default function CampaignResultModal({
    isOpen,
    onClose,
    imageUrl,
    campaignId,
    onVisibilityChange,
    currentVisibility = 'link'
}: CampaignResultModalProps) {
    const [copied, setCopied] = useState(false);
    const [copiedLink, setCopiedLink] = useState(false);
    const [showVisibilityInfo, setShowVisibilityInfo] = useState(false);
    const [visibility, setVisibility] = useState<'public' | 'link' | 'private'>(currentVisibility);
    const { theme, isDark } = useTheme();

    if (!isOpen || !imageUrl) return null;

    const campaignLink = campaignId ? `${window.location.origin}/c/${campaignId}` : '';

    const handleDownload = () => {
        const link = document.createElement('a');
        link.download = `campaign-image-${Date.now()}.png`;
        link.href = imageUrl;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toast.success("Download started!");
    };

    const handleCopy = async () => {
        try {
            const response = await fetch(imageUrl);
            const blob = await response.blob();
            await navigator.clipboard.write([
                new ClipboardItem({
                    [blob.type]: blob
                })
            ]);
            setCopied(true);
            toast.success("Image copied to clipboard!");
            setTimeout(() => setCopied(false), 2000);
        } catch (err) {
            console.error("Copy failed", err);
            toast.error("Failed to copy image. Try downloading instead.");
        }
    };

    const handleCopyLink = async () => {
        try {
            await navigator.clipboard.writeText(campaignLink);
            setCopiedLink(true);
            toast.success("Link copied!");
            setTimeout(() => setCopiedLink(false), 2000);
        } catch (err) {
            toast.error("Failed to copy link");
        }
    };

    const handleShare = async () => {
        if (navigator.share) {
            try {
                const response = await fetch(imageUrl);
                const blob = await response.blob();
                const file = new File([blob], "campaign.png", { type: "image/png" });

                await navigator.share({
                    title: 'My Campaign',
                    text: 'Check out this campaign!',
                    files: [file],
                    url: campaignLink
                });
            } catch (err) {
                console.log('Error sharing:', err);
            }
        } else {
            toast.error("Sharing is not supported on this device/browser.");
        }
    };

    const handleVisibilityChange = (newVisibility: 'public' | 'link' | 'private') => {
        setVisibility(newVisibility);
        onVisibilityChange?.(newVisibility);
    };

    const visibilityOptions = [
        {
            value: 'public' as const,
            label: 'Public',
            icon: Globe,
            description: 'Anyone can find and view this campaign',
            color: 'text-green-500',
            bg: isDark ? 'bg-green-500/10' : 'bg-green-50'
        },
        {
            value: 'link' as const,
            label: 'Link Only',
            icon: Link2,
            description: 'Only people with the link can view',
            color: 'text-blue-500',
            bg: isDark ? 'bg-blue-500/10' : 'bg-blue-50'
        },
        {
            value: 'private' as const,
            label: 'Private',
            icon: Lock,
            description: 'Only you can see this campaign. Others will see "Campaign not found"',
            color: 'text-amber-500',
            bg: isDark ? 'bg-amber-500/10' : 'bg-amber-50'
        }
    ];

    return (
        <StandardModal
            isOpen={isOpen}
            onClose={onClose}
            title="Share Your Campaign"
            maxWidth="max-w-lg"
        >
            <div className="space-y-5">
                {/* Image Preview */}
                <div className={`p-3 rounded-xl ${theme.bgTertiary}`}>
                    <img
                        src={imageUrl}
                        alt="Generated Campaign"
                        className="w-full h-auto rounded-lg shadow-lg border border-gray-200 dark:border-gray-800 max-h-64 object-contain"
                    />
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
                            <p><strong className="text-amber-500">Private:</strong> Only you can see this campaign. When others visit the link, they'll see "Campaign not found". Perfect for drafts or personal use.</p>
                        </div>
                    )}

                    <div className="flex gap-2">
                        {visibilityOptions.map((option) => (
                            <button
                                key={option.value}
                                onClick={() => handleVisibilityChange(option.value)}
                                className={`flex-1 p-3 rounded-xl border-2 transition-all ${visibility === option.value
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

                {/* Campaign Link */}
                {campaignId && visibility !== 'private' && (
                    <div className="space-y-2">
                        <label className={`text-sm font-semibold ${theme.text}`}>Campaign Link</label>
                        <div className={`flex items-center gap-2 p-3 rounded-xl ${theme.bgSecondary} border ${theme.border}`}>
                            <input
                                type="text"
                                value={campaignLink}
                                readOnly
                                className={`flex-1 bg-transparent text-sm ${theme.text} outline-none`}
                            />
                            <button
                                onClick={handleCopyLink}
                                className={`p-2 rounded-lg ${copiedLink ? 'bg-green-500 text-white' : `${theme.bgTertiary} ${theme.textSecondary} hover:${theme.text}`} transition-all`}
                            >
                                {copiedLink ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                            </button>
                        </div>
                    </div>
                )}

                {visibility === 'private' && (
                    <div className={`p-3 rounded-xl ${isDark ? 'bg-amber-500/10' : 'bg-amber-50'} border ${isDark ? 'border-amber-500/20' : 'border-amber-100'} text-center`}>
                        <EyeOff className="w-5 h-5 text-amber-500 mx-auto mb-1" />
                        <p className={`text-xs ${theme.textMuted}`}>
                            This campaign is private and won't be accessible to others.
                        </p>
                    </div>
                )}

                {/* Action Buttons */}
                <div className="grid grid-cols-3 gap-3">
                    <button
                        onClick={handleDownload}
                        className={`flex flex-col items-center justify-center gap-2 p-4 rounded-2xl ${isDark ? 'bg-blue-500/10 text-blue-400' : 'bg-blue-50 text-blue-700'} hover:opacity-80 transition`}
                    >
                        <Download className="w-6 h-6" />
                        <span className="text-xs font-bold">Download</span>
                    </button>

                    <button
                        onClick={handleShare}
                        className={`flex flex-col items-center justify-center gap-2 p-4 rounded-2xl ${isDark ? 'bg-indigo-500/10 text-indigo-400' : 'bg-indigo-50 text-indigo-700'} hover:opacity-80 transition`}
                    >
                        <Share2 className="w-6 h-6" />
                        <span className="text-xs font-bold">Share</span>
                    </button>

                    <button
                        onClick={handleCopy}
                        className={`flex flex-col items-center justify-center gap-2 p-4 rounded-2xl ${theme.bgSecondary} ${theme.text} hover:opacity-80 transition`}
                    >
                        {copied ? <Check className="w-6 h-6 text-green-500" /> : <Copy className="w-6 h-6" />}
                        <span className="text-xs font-bold">{copied ? "Copied!" : "Copy"}</span>
                    </button>
                </div>
            </div>
        </StandardModal>
    );
}
