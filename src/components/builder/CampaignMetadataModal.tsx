"use client";

import React, { useState, useEffect } from "react";
import { X, Save, Globe, Link2, Lock } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";

interface CampaignMetadataModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (metadata: { name: string; description: string; tags: string[]; visibility: 'public' | 'private' | 'link' }) => void;
    initialData?: {
        name?: string;
        description?: string;
        tags?: string[];
        visibility?: 'public' | 'private' | 'link';
    };
}

export default function CampaignMetadataModal({ isOpen, onClose, onSave, initialData }: CampaignMetadataModalProps) {
    const { isDark, theme } = useTheme();
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [tags, setTags] = useState("");
    const [visibility, setVisibility] = useState<'public' | 'private' | 'link'>('public');

    useEffect(() => {
        if (isOpen && initialData) {
            setName(initialData.name || "");
            setDescription(initialData.description || "");
            setTags(initialData.tags ? initialData.tags.join(", ") : "");
            setVisibility(initialData.visibility || 'public');
        }
    }, [isOpen, initialData]);

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const tagsArray = tags.split(",").map(t => t.trim()).filter(t => t);
        onSave({
            name,
            description,
            tags: tagsArray,
            visibility
        });
    };

    const visibilityOptions = [
        { value: 'public' as const, label: 'Public', icon: Globe, desc: 'Visible to everyone' },
        { value: 'link' as const, label: 'Link Only', icon: Link2, desc: 'Accessible via link' },
        { value: 'private' as const, label: 'Private', icon: Lock, desc: 'Only visible to you' },
    ];

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
            <div className={`${theme.modal} rounded-2xl max-w-md w-full shadow-2xl overflow-hidden border ${theme.border}`}>
                {/* Header */}
                <div className={`px-6 py-4 border-b ${theme.border} flex justify-between items-center ${theme.modalHeader}`}>
                    <h2 className={`text-xl font-bold ${theme.text}`}>Campaign Details</h2>
                    <button
                        onClick={onClose}
                        className={`p-2 rounded-lg ${theme.buttonSecondary} ${theme.textSecondary} hover:${theme.text} transition-colors`}
                    >
                        <X className="w-5 h-5" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-5">
                    {/* Campaign Name */}
                    <div>
                        <label className={`block text-sm font-medium ${theme.text} mb-2`}>Campaign Name</label>
                        <input
                            type="text"
                            value={name}
                            onChange={(e) => setName(e.target.value)}
                            className={`w-full border ${theme.border} ${theme.input} rounded-xl px-4 py-3 ${theme.inputFocus} outline-none transition`}
                            placeholder="e.g. Summer Sale 2024"
                            required
                        />
                    </div>

                    {/* Description */}
                    <div>
                        <label className={`block text-sm font-medium ${theme.text} mb-2`}>Description</label>
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className={`w-full border ${theme.border} ${theme.input} rounded-xl px-4 py-3 ${theme.inputFocus} outline-none transition h-24 resize-none`}
                            placeholder="Describe your campaign..."
                        />
                    </div>

                    {/* Tags */}
                    <div>
                        <label className={`block text-sm font-medium ${theme.text} mb-2`}>Tags (comma separated)</label>
                        <input
                            type="text"
                            value={tags}
                            onChange={(e) => setTags(e.target.value)}
                            className={`w-full border ${theme.border} ${theme.input} rounded-xl px-4 py-3 ${theme.inputFocus} outline-none transition`}
                            placeholder="marketing, social, instagram"
                        />
                    </div>

                    {/* Visibility */}
                    <div>
                        <label className={`block text-sm font-medium ${theme.text} mb-3`}>Visibility</label>
                        <div className="grid grid-cols-3 gap-2">
                            {visibilityOptions.map((opt) => (
                                <button
                                    key={opt.value}
                                    type="button"
                                    onClick={() => setVisibility(opt.value)}
                                    className={`flex flex-col items-center py-3 px-2 rounded-xl text-sm font-medium transition border ${visibility === opt.value
                                            ? isDark
                                                ? 'bg-white/10 border-white/30 text-white'
                                                : 'bg-blue-50 border-blue-500 text-blue-700'
                                            : `${theme.card} ${theme.border} ${theme.textSecondary} ${theme.cardHover}`
                                        }`}
                                >
                                    <opt.icon className="w-5 h-5 mb-1" />
                                    <span className="text-xs">{opt.label}</span>
                                </button>
                            ))}
                        </div>
                        <p className={`text-xs ${theme.textMuted} mt-2 text-center`}>
                            {visibilityOptions.find(o => o.value === visibility)?.desc}
                        </p>
                    </div>

                    {/* Submit Button */}
                    <div className="pt-2">
                        <button
                            type="submit"
                            className={`w-full ${theme.button} ${theme.buttonHover} font-bold py-3.5 rounded-xl transition shadow-lg flex items-center justify-center gap-2`}
                        >
                            <Save className="w-5 h-5" />
                            Save Campaign
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}
