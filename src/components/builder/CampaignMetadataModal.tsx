import React, { useState, useEffect } from "react";
import { Save, Globe, Link2, Lock, Code2, BookOpen, Info, Copy, Check, Download, ChevronRight, Loader2, AlertCircle } from "lucide-react";
import { collection, query, where, getDocs, limit } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useTheme } from "@/context/ThemeContext";
import StandardModal from "../common/StandardModal";

interface CampaignMetadataModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (metadata: { name: string; description: string; tags: string[]; visibility: 'public' | 'private' | 'link'; customSlug?: string }) => void;
    initialData?: {
        name?: string;
        description?: string;
        tags?: string[];
        visibility?: 'public' | 'private' | 'link';
        customSlug?: string;
    };
    onExport?: () => void;
    campaignId?: string | null;
    title?: string;
}

export default function CampaignMetadataModal({ isOpen, onClose, onSave, initialData, onExport, campaignId, title }: CampaignMetadataModalProps) {
    const { isDark, theme } = useTheme();
    const [name, setName] = useState("");
    const [description, setDescription] = useState("");
    const [tags, setTags] = useState("");
    const [visibility, setVisibility] = useState<'public' | 'private' | 'link'>('public');
    const [customSlug, setCustomSlug] = useState("");
    const [isCheckingSlug, setIsCheckingSlug] = useState(false);
    const [slugError, setSlugError] = useState<string | null>(null);
    const [isSlugAvailable, setIsSlugAvailable] = useState<boolean | null>(null);
    const [activeTab, setActiveTab] = useState<'general' | 'developer'>('general');
    const [copied, setCopied] = useState(false);

    useEffect(() => {
        if (isOpen && initialData) {
            setName(initialData.name || "");
            setDescription(initialData.description || "");
            setTags(initialData.tags ? initialData.tags.join(", ") : "");
            setVisibility(initialData.visibility || 'public');
            setCustomSlug(initialData.customSlug || "");
            setIsSlugAvailable(null);
            setSlugError(null);
        }
    }, [isOpen, initialData]);

    // Fast Slug Availability Check with Debounce
    useEffect(() => {
        if (!customSlug || customSlug.length < 3) {
            setIsSlugAvailable(null);
            setSlugError(null);
            return;
        }

        // Check if it's the same as the initial slug
        if (initialData?.customSlug === customSlug) {
            setIsSlugAvailable(true);
            setSlugError(null);
            return;
        }

        const timer = setTimeout(async () => {
            setIsCheckingSlug(true);
            try {
                const q = query(
                    collection(db, "campaigns"),
                    where("customSlug", "==", customSlug),
                    // Required by firestore.rules; private campaigns can't be opened by slug anyway.
                    where("visibility", "in", ["public", "link"]),
                    limit(1)
                );
                const snapshot = await getDocs(q);

                if (!snapshot.empty) {
                    // Check if it's the same document we are editing
                    const docId = snapshot.docs[0].id;
                    if (docId === campaignId) {
                        setIsSlugAvailable(true);
                        setSlugError(null);
                    } else {
                        setIsSlugAvailable(false);
                        setSlugError("This link is already taken. Try another one.");
                    }
                } else {
                    setIsSlugAvailable(true);
                    setSlugError(null);
                }
            } catch (err) {
                console.error("Error checking slug:", err);
            } finally {
                setIsCheckingSlug(false);
            }
        }, 500);

        return () => clearTimeout(timer);
    }, [customSlug, campaignId, initialData?.customSlug]);

    if (!isOpen) return null;

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        const tagsArray = tags.split(",").map(t => t.trim()).filter(t => t);
        onSave({
            name,
            description,
            tags: tagsArray,
            visibility,
            customSlug: customSlug.trim() || undefined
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
            title={title}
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

                        {/* Custom Slug */}
                        <div>
                            <div className="flex items-center justify-between mb-2">
                                <label className={`block text-sm font-medium ${theme.text}`}>Custom Link Slug (Optional)</label>
                                <span className={`text-[10px] ${theme.textMuted} uppercase tracking-wider`}>campaigo.com/c/your-slug</span>
                            </div>
                            <div className="relative">
                                <div className={`absolute left-4 top-1/2 -translate-y-1/2 text-sm ${theme.textMuted} font-medium border-r ${theme.border} pr-3`}>
                                    /c/
                                </div>
                                <input
                                    type="text"
                                    value={customSlug}
                                    onChange={(e) => setCustomSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-'))}
                                    className={`w-full border ${slugError ? 'border-red-500' : isSlugAvailable ? 'border-emerald-500' : theme.border} ${theme.input} rounded-xl pl-14 pr-12 py-3 ${theme.inputFocus} outline-none transition font-medium`}
                                    placeholder="your-custom-slug"
                                />
                                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                    {isCheckingSlug ? (
                                        <Loader2 className="w-5 h-5 animate-spin text-amber-500" />
                                    ) : isSlugAvailable === true ? (
                                        <Check className="w-5 h-5 text-emerald-500" />
                                    ) : isSlugAvailable === false ? (
                                        <AlertCircle className="w-5 h-5 text-red-500" />
                                    ) : null}
                                </div>
                            </div>
                            {slugError ? (
                                <p className="text-[11px] text-red-500 mt-1.5 ml-1 flex items-center gap-1">
                                    <AlertCircle className="w-3 h-3" />
                                    {slugError}
                                </p>
                            ) : (
                                <p className={`text-[11px] ${theme.textMuted} mt-2 ml-1`}>
                                    Only lowercase letters, numbers, and dashes are allowed.
                                </p>
                            )}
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
                                disabled={isCheckingSlug || isSlugAvailable === false}
                                className={`w-full ${theme.button} ${theme.buttonHover} font-bold py-3.5 rounded-xl transition shadow-lg flex items-center justify-center gap-2 disabled:opacity-50 disabled:grayscale disabled:cursor-not-allowed`}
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
        </StandardModal >
    );
}
