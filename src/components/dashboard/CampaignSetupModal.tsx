"use client";

import React, { useState, useEffect } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { FileText, Tag, X, ArrowRight, Loader2, Sparkles, Clock, Download, Zap, Star } from 'lucide-react';
import StandardModal from '@/components/common/StandardModal';

interface CampaignSetupModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSubmit: (data: { name: string; description: string; tags: string[] }) => void;
    plan: 'free' | 'basic' | 'pro' | 'enterprise';
    isLoading?: boolean;
}

// Plan configuration
const PLAN_CONFIG = {
    free: { price: 0, downloads: 200, validity: '1 month', color: 'gray', icon: Sparkles },
    basic: { price: 29, downloads: 400, validity: 'Unlimited', color: 'blue', icon: Star },
    pro: { price: 99, downloads: 800, validity: 'Unlimited', color: 'amber', icon: Zap },
    enterprise: { price: 0, downloads: 'Unlimited', validity: 'Unlimited', color: 'purple', icon: Zap }
};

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

    const planConfig = PLAN_CONFIG[plan];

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

    const getGradient = () => {
        switch (plan) {
            case 'pro': return 'from-amber-500 to-orange-500';
            case 'basic': return 'from-blue-500 to-blue-600';
            case 'enterprise': return 'from-purple-500 to-indigo-500';
            default: return 'from-gray-400 to-gray-500';
        }
    };

    const getBorderColor = () => {
        switch (plan) {
            case 'pro': return 'border-amber-500/30';
            case 'basic': return 'border-blue-500/30';
            case 'enterprise': return 'border-purple-500/30';
            default: return theme.border;
        }
    };

    return (
        <StandardModal
            isOpen={isOpen}
            onClose={onClose}
            title="Setup Your Campaign"
            maxWidth="max-w-2xl"
        >
            <div className="space-y-6">
                {/* Live Preview Section - Similar to AddElementModal */}
                <div className={`p-6 md:p-8 rounded-2xl border-2 border-dashed ${getBorderColor()} ${isDark ? 'bg-[#0F0F12]' : 'bg-gray-50/50'} relative overflow-hidden transition-all duration-300`}>
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                        <div className="w-2 h-2 rounded-full bg-amber-500 animate-pulse"></div>
                        <span className={`text-[10px] font-bold ${theme.textMuted} uppercase tracking-[0.2em]`}>Preview</span>
                    </div>

                    {/* Background Grid Pattern */}
                    <div className={`absolute inset-0 opacity-[0.03] ${isDark ? 'invert' : ''} pointer-events-none`}
                        style={{
                            backgroundImage: `url("data:image/svg+xml,%3Csvg width='20' height='20' viewBox='0 0 20 20' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 0h20v20H0V0zm10 10h10v10H10V10zM0 10h10v10H0V10z' fill='%23000' fill-opacity='.1' fill-rule='evenodd'/%3E%3C/svg%3E")`,
                            backgroundSize: '20px 20px'
                        }}>
                    </div>

                    <div className="relative z-10 text-center pt-4">
                        {/* Plan Badge */}
                        <div className={`inline-flex items-center gap-2 px-4 py-2 rounded-full bg-gradient-to-r ${getGradient()} text-white text-sm font-bold shadow-lg mb-4`}>
                            <planConfig.icon className="w-4 h-4" />
                            {plan.toUpperCase()} PLAN
                        </div>

                        {/* Campaign Name Preview */}
                        <h3 className={`text-xl md:text-2xl font-bold ${theme.text} mb-2 transition-all`}>
                            {name || 'Your Campaign Name'}
                        </h3>

                        {/* Description Preview */}
                        <p className={`text-sm ${theme.textMuted} max-w-md mx-auto`}>
                            {description || 'Campaign description will appear here...'}
                        </p>

                        {/* Tags Preview */}
                        {tags.length > 0 && (
                            <div className="flex flex-wrap justify-center gap-2 mt-4">
                                {tags.map((tag) => (
                                    <span
                                        key={tag}
                                        className={`px-3 py-1 rounded-full text-xs font-medium ${isDark ? 'bg-white/10 text-white/70' : 'bg-gray-200 text-gray-600'}`}
                                    >
                                        #{tag}
                                    </span>
                                ))}
                            </div>
                        )}

                        {/* Plan Info Strip */}
                        <div className={`flex justify-center gap-6 mt-6 pt-4 border-t ${theme.border}`}>
                            <div className="text-center">
                                <Download className={`w-4 h-4 mx-auto mb-1 ${theme.textMuted}`} />
                                <p className={`text-xs ${theme.textMuted}`}>Downloads</p>
                                <p className={`text-sm font-bold ${theme.text}`}>{planConfig.downloads}</p>
                            </div>
                            <div className="text-center">
                                <Clock className={`w-4 h-4 mx-auto mb-1 ${theme.textMuted}`} />
                                <p className={`text-xs ${theme.textMuted}`}>Validity</p>
                                <p className={`text-sm font-bold ${theme.text}`}>{planConfig.validity}</p>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Form Fields */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {/* Left Column */}
                    <div className="space-y-4">
                        {/* Campaign Name */}
                        <div className="space-y-2">
                            <label className={`block text-sm font-medium ${theme.text}`}>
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
                            <label className={`block text-sm font-medium ${theme.text}`}>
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
                    </div>

                    {/* Right Column */}
                    <div className="space-y-4">
                        {/* Tags */}
                        <div className="space-y-2">
                            <label className={`block text-sm font-medium ${theme.text}`}>
                                Tags <span className={theme.textMuted}>(optional, up to 5)</span>
                            </label>
                            <div className={`min-h-[120px] p-3 rounded-xl border ${theme.border} ${theme.bgSecondary}`}>
                                <div className="flex flex-wrap gap-2 mb-2">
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
                                </div>
                                {tags.length < 5 && (
                                    <input
                                        type="text"
                                        value={tagInput}
                                        onChange={(e) => setTagInput(e.target.value)}
                                        onKeyDown={handleKeyDown}
                                        onBlur={handleAddTag}
                                        placeholder={tags.length === 0 ? "Type and press Enter..." : "Add more..."}
                                        className={`w-full bg-transparent ${theme.text} outline-none text-sm`}
                                    />
                                )}
                            </div>
                            <p className={`text-xs ${theme.textMuted}`}>Press Enter or comma to add a tag</p>
                        </div>

                        {/* Plan Features Info */}
                        <div className={`p-4 rounded-xl ${isDark ? 'bg-white/5' : 'bg-gray-50'} border ${theme.border}`}>
                            <div className="flex items-start gap-3">
                                <div className={`p-2 rounded-lg bg-gradient-to-r ${getGradient()}`}>
                                    <FileText className="w-4 h-4 text-white" />
                                </div>
                                <div className="text-sm">
                                    <p className={`font-semibold ${theme.text} mb-1`}>
                                        {plan.charAt(0).toUpperCase() + plan.slice(1)} Campaign
                                    </p>
                                    <p className={theme.textMuted}>
                                        {plan === 'free' && 'Valid for 1 month with up to 200 creations.'}
                                        {plan === 'basic' && 'No expiry, 400 creations, high-quality exports.'}
                                        {plan === 'pro' && 'No expiry, 800 creations, bulk creation enabled.'}
                                        {plan === 'enterprise' && 'Unlimited everything with priority support.'}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* Submit Button */}
                <div className={`flex justify-end pt-6 border-t ${theme.border}`}>
                    <button
                        onClick={handleSubmit}
                        disabled={!name.trim() || isLoading}
                        className={`px-10 py-3.5 bg-gradient-to-r ${getGradient()} text-white rounded-xl font-bold shadow-lg shadow-amber-500/20 flex items-center gap-2 transform active:scale-95 transition-all disabled:opacity-50 disabled:cursor-not-allowed hover:shadow-xl`}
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
            </div>
        </StandardModal>
    );
}
