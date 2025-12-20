"use client";

import React, { useState, useEffect } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { FileText, Tag, X, ArrowRight, Loader2 } from 'lucide-react';
import StandardModal from '@/components/common/StandardModal';

interface CampaignSetupModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (data: { name: string; description: string; tags: string[] }) => void;
    plan: 'free' | 'basic' | 'pro' | 'enterprise';
    isLoading?: boolean;
}

export default function CampaignSetupModal({
    isOpen,
    onClose,
    onSubmit,
    plan,
    isLoading = false
}: CampaignSetupModalProps) {
    const { isDark, theme } = useTheme();
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [tagInput, setTagInput] = useState('');
    const [tags, setTags] = useState<string[]>([]);

    // Reset form when modal opens
    useEffect(() => {
        if (isOpen) {
            setName('');
            setDescription('');
            setTagInput('');
            setTags([]);
        }
    }, [isOpen]);

    const handleAddTag = () => {
        const trimmedTag = tagInput.trim().toLowerCase();
        if (trimmedTag && !tags.includes(trimmedTag) && tags.length < 5) {
            setTags([...tags, trimmedTag]);
            setTagInput('');
        }
    };

    const handleRemoveTag = (tagToRemove: string) => {
        setTags(tags.filter(tag => tag !== tagToRemove));
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter' || e.key === ',') {
            e.preventDefault();
            handleAddTag();
        }
    };

    const handleSubmit = () => {
        if (!name.trim()) return;
        onSubmit({
            name: name.trim(),
            description: description.trim(),
            tags
        });
    };

    const getPlanBadge = () => {
        switch (plan) {
            case 'pro':
                return (
                    <span className="px-3 py-1 text-xs font-bold bg-gradient-to-r from-amber-500 to-orange-500 text-white rounded-full">
                        PRO
                    </span>
                );
            case 'basic':
                return (
                    <span className="px-3 py-1 text-xs font-bold bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-full">
                        BASIC
                    </span>
                );
            case 'enterprise':
                return (
                    <span className="px-3 py-1 text-xs font-bold bg-gradient-to-r from-purple-500 to-indigo-500 text-white rounded-full">
                        ENTERPRISE
                    </span>
                );
            default:
                return (
                    <span className={`px-3 py-1 text-xs font-bold rounded-full ${isDark ? 'bg-white/10 text-white/60' : 'bg-gray-100 text-gray-500'}`}>
                        FREE
                    </span>
                );
        }
    };

    return (
        <StandardModal
            isOpen={isOpen}
            onClose={onClose}
            title="Setup Your Campaign"
            maxWidth="max-w-lg"
        >
            <div className="space-y-5">
                {/* Plan Badge */}
                <div className="flex items-center justify-between">
                    <span className={`text-sm ${theme.textMuted}`}>Creating a campaign with:</span>
                    {getPlanBadge()}
                </div>

                {/* Campaign Name */}
                <div className="space-y-2">
                    <label className={`block text-sm font-semibold ${theme.text}`}>
                        Campaign Name <span className="text-red-500">*</span>
                    </label>
                    <input
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="e.g., Diwali Greeting Cards"
                        className={`w-full px-4 py-3 rounded-xl border ${theme.border} ${theme.bgSecondary} ${theme.text} focus:border-amber-500 outline-none transition-all`}
                        maxLength={100}
                    />
                    <p className={`text-xs ${theme.textMuted}`}>{name.length}/100 characters</p>
                </div>

                {/* Description */}
                <div className="space-y-2">
                    <label className={`block text-sm font-semibold ${theme.text}`}>
                        Description <span className={theme.textMuted}>(optional)</span>
                    </label>
                    <textarea
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Describe what this campaign is about..."
                        rows={3}
                        className={`w-full px-4 py-3 rounded-xl border ${theme.border} ${theme.bgSecondary} ${theme.text} focus:border-amber-500 outline-none transition-all resize-none`}
                        maxLength={500}
                    />
                    <p className={`text-xs ${theme.textMuted}`}>{description.length}/500 characters</p>
                </div>

                {/* Tags */}
                <div className="space-y-2">
                    <label className={`block text-sm font-semibold ${theme.text}`}>
                        Tags <span className={theme.textMuted}>(optional, up to 5)</span>
                    </label>
                    <div className={`flex flex-wrap gap-2 p-3 rounded-xl border ${theme.border} ${theme.bgSecondary}`}>
                        {tags.map((tag) => (
                            <span
                                key={tag}
                                className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm ${isDark ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-50 text-amber-700'}`}
                            >
                                <Tag className="w-3 h-3" />
                                {tag}
                                <button
                                    onClick={() => handleRemoveTag(tag)}
                                    className="ml-1 hover:text-red-500 transition-colors"
                                >
                                    <X className="w-3 h-3" />
                                </button>
                            </span>
                        ))}
                        {tags.length < 5 && (
                            <input
                                type="text"
                                value={tagInput}
                                onChange={(e) => setTagInput(e.target.value)}
                                onKeyDown={handleKeyDown}
                                onBlur={handleAddTag}
                                placeholder={tags.length === 0 ? "Type and press Enter..." : "Add more..."}
                                className={`flex-1 min-w-[120px] bg-transparent ${theme.text} outline-none text-sm`}
                            />
                        )}
                    </div>
                    <p className={`text-xs ${theme.textMuted}`}>Press Enter or comma to add a tag</p>
                </div>

                {/* Plan Info */}
                <div className={`p-4 rounded-xl ${isDark ? 'bg-white/5' : 'bg-gray-50'} border ${theme.border}`}>
                    <div className="flex items-start gap-3">
                        <FileText className={`w-5 h-5 ${theme.textMuted} flex-shrink-0 mt-0.5`} />
                        <div className="text-sm">
                            {plan === 'free' ? (
                                <>
                                    <p className={theme.textSecondary}>
                                        <strong>Free Campaign:</strong> Valid for 1 month with up to 200 creations.
                                    </p>
                                </>
                            ) : plan === 'basic' ? (
                                <>
                                    <p className={theme.textSecondary}>
                                        <strong>Basic Campaign:</strong> No expiry, 400 creations, high-quality exports.
                                    </p>
                                </>
                            ) : plan === 'pro' ? (
                                <>
                                    <p className={theme.textSecondary}>
                                        <strong>Pro Campaign:</strong> No expiry, 800 creations, bulk creation enabled.
                                    </p>
                                </>
                            ) : (
                                <>
                                    <p className={theme.textSecondary}>
                                        <strong>Enterprise Campaign:</strong> Unlimited everything with priority support.
                                    </p>
                                </>
                            )}
                        </div>
                    </div>
                </div>

                {/* Submit Button */}
                <button
                    onClick={handleSubmit}
                    disabled={!name.trim() || isLoading}
                    className={`w-full py-4 rounded-xl font-bold shadow-lg transition-all flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${plan === 'pro'
                        ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white hover:shadow-xl'
                        : plan === 'basic'
                            ? 'bg-gradient-to-r from-blue-500 to-blue-600 text-white hover:shadow-xl'
                            : plan === 'enterprise'
                                ? 'bg-gradient-to-r from-purple-500 to-indigo-500 text-white hover:shadow-xl'
                                : `${theme.button} ${theme.buttonHover}`
                        }`}
                >
                    {isLoading ? (
                        <>
                            <Loader2 className="w-5 h-5 animate-spin" />
                            Creating...
                        </>
                    ) : (
                        <>
                            Continue to Designer
                            <ArrowRight className="w-5 h-5" />
                        </>
                    )}
                </button>
            </div>
        </StandardModal>
    );
}
