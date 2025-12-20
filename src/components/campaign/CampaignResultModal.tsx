import React, { useState } from 'react';
import { Download, Share2, Copy, Check } from 'lucide-react';
import toast from 'react-hot-toast';
import { useTheme } from '@/context/ThemeContext';
import StandardModal from '../common/StandardModal';

interface CampaignResultModalProps {
    isOpen: boolean;
    onClose: () => void;
    imageUrl: string | null;
}

export default function CampaignResultModal({ isOpen, onClose, imageUrl }: CampaignResultModalProps) {
    const [copied, setCopied] = useState(false);

    if (!isOpen || !imageUrl) return null;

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
            // Try to copy the image blob to clipboard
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

    const handleShare = async () => {
        if (navigator.share) {
            try {
                const response = await fetch(imageUrl);
                const blob = await response.blob();
                const file = new File([blob], "campaign.png", { type: "image/png" });

                await navigator.share({
                    title: 'My Campaign',
                    text: 'Check out this campaign image I created!',
                    files: [file]
                });
            } catch (err) {
                console.log('Error sharing:', err);
            }
        } else {
            toast.error("Sharing is not supported on this device/browser.");
        }
    };

    const { theme, isDark } = useTheme();

    return (
        <StandardModal
            isOpen={isOpen}
            onClose={onClose}
            title="Your Image is Ready!"
        >
            <div className="space-y-6">
                <div className={`p-4 rounded-xl flex flex-col items-center ${theme.bgTertiary}`}>
                    <img
                        src={imageUrl}
                        alt="Generated Campaign"
                        className="w-full h-auto rounded-lg shadow-lg border border-gray-200 dark:border-gray-800"
                    />
                </div>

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
