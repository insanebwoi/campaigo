import React, { useState } from 'react';
import { X, Download, Share2, Copy, Check } from 'lucide-react';
import toast from 'react-hot-toast';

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

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]">
                <div className="p-4 border-b flex justify-between items-center">
                    <h2 className="text-xl font-bold text-gray-900">Your Image is Ready!</h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-700 p-1 hover:bg-gray-100 rounded-full">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                <div className="p-6 flex-1 overflow-y-auto flex flex-col items-center bg-gray-50">
                    <img
                        src={imageUrl}
                        alt="Generated Campaign"
                        className="w-full h-auto rounded-lg shadow-lg border border-gray-200"
                    />
                </div>

                <div className="p-6 border-t bg-white grid grid-cols-3 gap-3">
                    <button
                        onClick={handleDownload}
                        className="flex flex-col items-center justify-center gap-2 p-3 rounded-xl bg-blue-50 text-blue-700 hover:bg-blue-100 transition"
                    >
                        <Download className="w-6 h-6" />
                        <span className="text-sm font-medium">Download</span>
                    </button>

                    <button
                        onClick={handleShare}
                        className="flex flex-col items-center justify-center gap-2 p-3 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 transition"
                    >
                        <Share2 className="w-6 h-6" />
                        <span className="text-sm font-medium">Share</span>
                    </button>

                    <button
                        onClick={handleCopy}
                        className="flex flex-col items-center justify-center gap-2 p-3 rounded-xl bg-gray-50 text-gray-700 hover:bg-gray-100 transition"
                    >
                        {copied ? <Check className="w-6 h-6 text-green-600" /> : <Copy className="w-6 h-6" />}
                        <span className="text-sm font-medium">{copied ? "Copied!" : "Copy"}</span>
                    </button>
                </div>
            </div>
        </div>
    );
}
