import React, { useState, useEffect } from "react";
import { Save, Globe, Link2, Lock, Code2, BookOpen, Info, Copy, Check, Download, ChevronRight } from "lucide-react";
import { useTheme } from "@/context/ThemeContext";
import StandardModal from "../common/StandardModal";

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
    onExport?: () => void;
}

export default function CampaignMetadataModal({ isOpen, onClose, onSave, initialData, onExport }: CampaignMetadataModalProps) {
    const { isDark, theme } = useTheme();
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [tags, setTags] = useState("");
    const [visibility, setVisibility] = useState<'public' | 'private' | 'link'>('public');
    const [activeTab, setActiveTab] = useState<'general' | 'developer'>('general');
    const [copied, setCopied] = useState(false);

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
        <StandardModal
            isOpen={isOpen}
            onClose={onClose}
        >
            <div className="flex flex-col h-full">
                {/* Tabs */}
                <div className={`flex border-b ${theme.border} mb-6`}>
                    <button
                        onClick={() => setActiveTab('general')}
                        className={`px-4 py-2 text-sm font-medium transition-colors relative ${activeTab === 'general' ? theme.text : theme.textMuted}`}
                    >
                        General Info
                        {activeTab === 'general' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-500"></div>}
                    </button>
                    <button
                        onClick={() => setActiveTab('developer')}
                        className={`px-4 py-2 text-sm font-medium transition-colors relative ${activeTab === 'developer' ? theme.text : theme.textMuted} flex items-center gap-2`}
                    >
                        <Code2 className="w-4 h-4" />
                        Developer Options
                        {activeTab === 'developer' && <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-amber-500"></div>}
                    </button>
                </div>

                {activeTab === 'general' ? (
                    <form onSubmit={handleSubmit} className="space-y-5">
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
                        <div className="pt-2 space-y-3">
                            <button
                                type="submit"
                                className={`w-full ${theme.button} ${theme.buttonHover} font-bold py-3.5 rounded-xl transition shadow-lg flex items-center justify-center gap-2`}
                            >
                                <Save className="w-5 h-5" />
                                Save Changes
                            </button>

                            {/* Export Button - At bottom */}
                            {onExport && (
                                <button
                                    type="button"
                                    onClick={() => {
                                        onExport();
                                        onClose();
                                    }}
                                    className={`w-full flex items-center justify-center gap-3 px-4 py-3 ${isDark ? 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30 border border-emerald-500/30' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200'} rounded-xl font-semibold transition text-sm`}
                                >
                                    <Download className="w-5 h-5" />
                                    Export Design as PNG
                                </button>
                            )}
                        </div>
                    </form>
                ) : (
                    <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-300">
                        <div className={`p-4 rounded-2xl ${isDark ? 'bg-amber-500/10' : 'bg-amber-50'} border border-amber-500/20`}>
                            <div className="flex items-center gap-3 mb-2">
                                <Info className="w-5 h-5 text-amber-500" />
                                <h4 className={`font-semibold ${theme.text}`}>How to use Dynamic Data</h4>
                            </div>
                            <p className={`text-sm ${theme.textSecondary} leading-relaxed`}>
                                Any element you add with a <strong>Field Name</strong> can be programmatically updated.
                                Pass these names as URL parameters to customize the image on the fly.
                            </p>
                        </div>

                        <div className="space-y-4">
                            <h4 className={`text-sm font-semibold ${theme.text} flex items-center gap-2`}>
                                <div className="w-1.5 h-1.5 rounded-full bg-amber-500"></div>
                                Integration Example
                            </h4>
                            <div className={`p-4 rounded-xl ${isDark ? 'bg-black/40' : 'bg-gray-100'} font-mono text-xs overflow-x-auto relative group`}>
                                <code className={isDark ? 'text-amber-200' : 'text-amber-800'}>
                                    {`https://campaigo.com/c/your-id?name=John&score=95`}
                                </code>
                                <button
                                    onClick={() => {
                                        navigator.clipboard.writeText(`https://campaigo.com/c/your-id?name=John&score=95`);
                                        setCopied(true);
                                        setTimeout(() => setCopied(false), 2000);
                                    }}
                                    className="absolute right-2 top-2 p-1.5 bg-white/10 rounded-lg hover:bg-white/20 transition-colors"
                                >
                                    {copied ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5 text-gray-400" />}
                                </button>
                            </div>
                        </div>

                        <div className="space-y-3">
                            <h4 className={`text-sm font-semibold ${theme.text}`}>Resources</h4>
                            <a
                                href="/docs/api"
                                target="_blank"
                                className={`flex items-center justify-between p-4 rounded-xl border ${theme.border} ${theme.cardHover} transition-all group`}
                            >
                                <div className="flex items-center gap-3">
                                    <div className="p-2 rounded-lg bg-blue-500/10 text-blue-500">
                                        <BookOpen className="w-4 h-4" />
                                    </div>
                                    <div>
                                        <div className={`text-sm font-medium ${theme.text}`}>API Documentation</div>
                                        <div className={`text-xs ${theme.textMuted}`}>Learn how to automate image generation</div>
                                    </div>
                                </div>
                                <ChevronRight className="w-4 h-4 text-gray-400 group-hover:translate-x-1 transition-transform" />
                            </a>
                        </div>

                        <div className={`p-4 rounded-xl border border-dashed ${theme.border} text-center`}>
                            <p className={`text-xs ${theme.textMuted} mb-3`}>Ready to use this campaign in your app?</p>
                            <button className={`px-4 py-2 rounded-lg ${theme.buttonSecondary} border ${theme.border} text-xs font-semibold hover:${theme.bgSecondary} transition-colors`}>
                                Download SDK
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </StandardModal>
    );
}
