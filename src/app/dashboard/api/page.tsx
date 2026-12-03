"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { db } from "@/lib/firebase";
import { collection, getDocs, deleteDoc, doc, query, where, setDoc, updateDoc } from "firebase/firestore";
import { generateApiKey, hashApiKey, apiKeyPreview } from "@/lib/apiKeys";
import Header from "@/components/common/Header";
import Footer from "@/components/common/Footer";
import {
    Key,
    Plus,
    Copy,
    Check,
    Trash2,
    ArrowLeft,
    Code2,
    Clock,
    AlertCircle,
    ExternalLink,
    Power
} from "lucide-react";

interface ApiKeyItem {
    id: string; // SHA-256 of the key
    name: string;
    preview: string;
    active: boolean;
    createdAt: number;
    usageCount?: number;
}

const toMillis = (value: unknown): number => {
    if (typeof value === "number") return value;
    if (typeof value === "string") return Date.parse(value) || Date.now();
    // Firestore Timestamp (e.g. serverTimestamp())
    if (value && typeof (value as { toMillis?: unknown }).toMillis === "function") {
        return (value as { toMillis: () => number }).toMillis();
    }
    return Date.now();
};

export default function ApiManagementPage() {
    const { user, loading } = useAuth();
    const { isDark, theme } = useTheme();
    const router = useRouter();

    const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [newKeyName, setNewKeyName] = useState("");
    const [createdKey, setCreatedKey] = useState<string | null>(null);
    const [copiedId, setCopiedId] = useState<string | null>(null);
    const [isCreating, setIsCreating] = useState(false);

    useEffect(() => {
        if (!loading && !user) {
            router.push('/auth/login');
        }
    }, [user, loading, router]);

    useEffect(() => {
        if (user) {
            fetchApiKeys();
        }
    }, [user]);

    /**
     * Older keys were stored in plaintext under random document IDs.
     * Move each one to api_keys/{sha256(key)} without the secret, then delete the original.
     */
    const migrateLegacyKey = async (legacyId: string, data: Record<string, any>): Promise<ApiKeyItem | null> => {
        if (!user) return null;
        if (data.active === false) {
            await deleteDoc(doc(db, "api_keys", legacyId));
            return null;
        }
        const id = await hashApiKey(data.key);
        const record = {
            userId: user.uid,
            name: data.name || "API Key",
            preview: apiKeyPreview(data.key),
            active: true,
            createdAt: toMillis(data.createdAt),
            usageCount: data.usageCount || 0,
        };
        await setDoc(doc(db, "api_keys", id), record);
        await deleteDoc(doc(db, "api_keys", legacyId));
        return { id, ...record };
    };

    const fetchApiKeys = async () => {
        if (!user) return;
        setIsLoading(true);
        try {
            const snapshot = await getDocs(query(collection(db, "api_keys"), where("userId", "==", user.uid)));
            const keys: ApiKeyItem[] = [];
            for (const keyDoc of snapshot.docs) {
                const data = keyDoc.data();
                if (typeof data.key === "string") {
                    try {
                        const migrated = await migrateLegacyKey(keyDoc.id, data);
                        if (migrated) keys.push(migrated);
                    } catch (error) {
                        console.error("Error migrating API key:", error);
                    }
                    continue;
                }
                keys.push({
                    id: keyDoc.id,
                    name: data.name,
                    preview: data.preview,
                    active: data.active !== false,
                    createdAt: toMillis(data.createdAt),
                    usageCount: data.usageCount,
                });
            }
            // Sort client-side to avoid needing a composite index
            keys.sort((a, b) => b.createdAt - a.createdAt);
            setApiKeys(keys);
        } catch (error) {
            console.error("Error fetching API keys:", error);
        }
        setIsLoading(false);
    };

    const createApiKey = async () => {
        if (!user || !newKeyName.trim() || isCreating) return;
        setIsCreating(true);
        try {
            const key = generateApiKey();
            const id = await hashApiKey(key);
            const record = {
                userId: user.uid,
                name: newKeyName.trim(),
                preview: apiKeyPreview(key),
                active: true,
                createdAt: Date.now(),
                usageCount: 0,
            };
            await setDoc(doc(db, "api_keys", id), record);
            setCreatedKey(key);
            setApiKeys([{ id, ...record }, ...apiKeys]);
            setNewKeyName("");
        } catch (error) {
            console.error("Error creating API key:", error);
        } finally {
            setIsCreating(false);
        }
    };

    const deleteApiKey = async (keyId: string) => {
        if (!confirm("Are you sure you want to delete this API key? This action cannot be undone.")) return;
        try {
            await deleteDoc(doc(db, "api_keys", keyId));
            setApiKeys(apiKeys.filter(k => k.id !== keyId));
        } catch (error) {
            console.error("Error deleting API key:", error);
        }
    };

    const toggleKeyActive = async (apiKey: ApiKeyItem) => {
        try {
            await updateDoc(doc(db, "api_keys", apiKey.id), { active: !apiKey.active });
            setApiKeys(apiKeys.map(k => k.id === apiKey.id ? { ...k, active: !k.active } : k));
        } catch (error) {
            console.error("Error updating API key:", error);
        }
    };

    const copyToClipboard = async (text: string, id: string) => {
        await navigator.clipboard.writeText(text);
        setCopiedId(id);
        setTimeout(() => setCopiedId(null), 2000);
    };

    if (loading || !user) {
        return (
            <div className={`min-h-screen ${theme.bg} flex items-center justify-center`}>
                <div className="animate-spin w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full"></div>
            </div>
        );
    }

    return (
        <div className={`min-h-screen ${theme.bg} ${theme.text} transition-colors duration-300`}>
            {/* Background */}
            <div className="fixed inset-0 pointer-events-none">
                <div className={`absolute inset-0 ${isDark ? "bg-[linear-gradient(to_right,#ffffff05_1px,transparent_1px),linear-gradient(to_bottom,#ffffff05_1px,transparent_1px)]" : "bg-[linear-gradient(to_right,#00000008_1px,transparent_1px),linear-gradient(to_bottom,#00000008_1px,transparent_1px)]"} bg-[size:60px_60px]`}></div>
            </div>

            <Header />

            <main className="relative pt-24 pb-12 px-6 min-h-[80vh]">
                <div className="max-w-4xl mx-auto">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-8">
                        <div className="flex items-center gap-4">
                            <Link href="/dashboard" className={`p-2 rounded-lg ${theme.cardHover} ${theme.textSecondary}`}>
                                <ArrowLeft className="w-5 h-5" />
                            </Link>
                            <div className="flex items-center gap-3">
                                <div className={`p-3 rounded-xl ${isDark ? 'bg-purple-500/10' : 'bg-purple-50'}`}>
                                    <Key className="w-6 h-6 text-purple-500" />
                                </div>
                                <div>
                                    <h1 className={`text-2xl font-bold ${theme.text}`}>API Keys</h1>
                                    <p className={`text-sm ${theme.textSecondary}`}>Manage your API access credentials</p>
                                </div>
                            </div>
                        </div>
                        <button
                            onClick={() => setShowCreateModal(true)}
                            className={`flex items-center gap-2 px-4 py-2.5 ${theme.button} ${theme.buttonHover} rounded-lg font-medium text-sm`}
                        >
                            <Plus className="w-4 h-4" />
                            Create New Key
                        </button>
                    </div>

                    {/* Info Box */}
                    <div className={`${isDark ? 'bg-blue-500/10 border-blue-500/20' : 'bg-blue-50 border-blue-200'} border rounded-xl p-4 mb-8`}>
                        <div className="flex items-start gap-3">
                            <AlertCircle className={`w-5 h-5 ${isDark ? 'text-blue-400' : 'text-blue-600'} flex-shrink-0 mt-0.5`} />
                            <div>
                                <p className={`text-sm ${isDark ? 'text-blue-300' : 'text-blue-800'}`}>
                                    API keys are used to authenticate requests to the Campaigo API. Keep your keys secure and never share them publicly.
                                </p>
                                <Link href="/api-docs" className={`inline-flex items-center gap-1 text-sm ${isDark ? 'text-blue-400' : 'text-blue-600'} mt-2 hover:underline`}>
                                    View API Documentation
                                    <ExternalLink className="w-3 h-3" />
                                </Link>
                            </div>
                        </div>
                    </div>

                    {/* API Keys List */}
                    <div className={`${theme.cardSolid} border ${theme.border} rounded-xl overflow-hidden`}>
                        {isLoading ? (
                            <div className="p-12 text-center">
                                <div className="animate-spin w-8 h-8 border-2 border-purple-500 border-t-transparent rounded-full mx-auto"></div>
                            </div>
                        ) : apiKeys.length === 0 ? (
                            <div className="p-12 text-center">
                                <div className={`w-16 h-16 ${isDark ? 'bg-white/5' : 'bg-gray-100'} rounded-2xl flex items-center justify-center mx-auto mb-4`}>
                                    <Key className={`w-8 h-8 ${theme.textMuted}`} />
                                </div>
                                <h3 className={`font-semibold ${theme.text} mb-2`}>No API Keys</h3>
                                <p className={`text-sm ${theme.textSecondary} mb-4`}>Create your first API key to get started with the Campaigo API.</p>
                                <button
                                    onClick={() => setShowCreateModal(true)}
                                    className={`inline-flex items-center gap-2 px-4 py-2 ${theme.button} ${theme.buttonHover} rounded-lg font-medium text-sm`}
                                >
                                    <Plus className="w-4 h-4" />
                                    Create API Key
                                </button>
                            </div>
                        ) : (
                            <div className="divide-y divide-gray-200 dark:divide-white/5">
                                {apiKeys.map((apiKey) => (
                                    <div key={apiKey.id} className="p-5">
                                        <div className="flex items-center justify-between mb-3">
                                            <div className="flex items-center gap-3">
                                                <div className={`w-10 h-10 ${isDark ? 'bg-purple-500/10' : 'bg-purple-50'} rounded-lg flex items-center justify-center`}>
                                                    <Code2 className="w-5 h-5 text-purple-500" />
                                                </div>
                                                <div>
                                                    <h3 className={`font-semibold ${theme.text}`}>{apiKey.name}</h3>
                                                    <p className={`text-xs ${theme.textMuted} flex items-center gap-1`}>
                                                        <Clock className="w-3 h-3" />
                                                        Created {new Date(apiKey.createdAt).toLocaleDateString()}
                                                    </p>
                                                </div>
                                            </div>
                                            <div className="flex items-center gap-2">
                                                <button
                                                    onClick={() => toggleKeyActive(apiKey)}
                                                    title={apiKey.active ? "Deactivate key" : "Activate key"}
                                                    className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors ${apiKey.active
                                                        ? isDark ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                                        : isDark ? 'bg-white/5 text-gray-400 hover:bg-white/10' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
                                                >
                                                    <Power className="w-3.5 h-3.5" />
                                                    {apiKey.active ? 'Active' : 'Inactive'}
                                                </button>
                                                <button
                                                    onClick={() => deleteApiKey(apiKey.id)}
                                                    title="Delete key"
                                                    className={`p-2 rounded-lg ${isDark ? 'bg-red-500/10 text-red-400 hover:bg-red-500/20' : 'bg-red-50 text-red-600 hover:bg-red-100'} transition-colors`}
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </button>
                                            </div>
                                        </div>
                                        <div className={`flex items-center gap-2 p-3 rounded-lg ${isDark ? 'bg-black/30' : 'bg-gray-50'}`}>
                                            <code className={`flex-1 font-mono text-sm ${theme.textSecondary}`}>
                                                {apiKey.preview}
                                            </code>
                                            <span className={`text-xs ${theme.textMuted}`}>
                                                {apiKey.usageCount ? `${apiKey.usageCount} requests` : 'Full key shown only once, at creation'}
                                            </span>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </main>

            <Footer />

            {/* Create API Key Modal */}
            {showCreateModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
                    <div className={`${theme.cardSolid} border ${theme.border} rounded-2xl w-full max-w-md p-6`}>
                        {createdKey ? (
                            <>
                                <div className="text-center mb-6">
                                    <div className={`w-16 h-16 ${isDark ? 'bg-emerald-500/10' : 'bg-emerald-50'} rounded-2xl flex items-center justify-center mx-auto mb-4`}>
                                        <Check className="w-8 h-8 text-emerald-500" />
                                    </div>
                                    <h2 className={`text-xl font-bold ${theme.text} mb-2`}>API Key Created!</h2>
                                    <p className={`text-sm ${theme.textSecondary}`}>
                                        Make sure to copy your key now. You won't be able to see it again!
                                    </p>
                                </div>
                                <div className={`p-3 rounded-lg ${isDark ? 'bg-black/30' : 'bg-gray-50'} mb-6`}>
                                    <code className={`block font-mono text-sm ${theme.text} break-all`}>{createdKey}</code>
                                </div>
                                <div className="flex gap-3">
                                    <button
                                        onClick={() => copyToClipboard(createdKey, 'new')}
                                        className={`flex-1 flex items-center justify-center gap-2 py-2.5 ${theme.buttonSecondary} border ${theme.border} rounded-lg font-medium text-sm`}
                                    >
                                        {copiedId === 'new' ? <Check className="w-4 h-4 text-emerald-500" /> : <Copy className="w-4 h-4" />}
                                        {copiedId === 'new' ? 'Copied!' : 'Copy Key'}
                                    </button>
                                    <button
                                        onClick={() => {
                                            setShowCreateModal(false);
                                            setCreatedKey(null);
                                        }}
                                        className={`flex-1 py-2.5 ${theme.button} ${theme.buttonHover} rounded-lg font-medium text-sm`}
                                    >
                                        Done
                                    </button>
                                </div>
                            </>
                        ) : (
                            <>
                                <h2 className={`text-xl font-bold ${theme.text} mb-6`}>Create New API Key</h2>
                                <div className="mb-6">
                                    <label className={`block text-sm font-medium ${theme.textSecondary} mb-2`}>Key Name</label>
                                    <input
                                        type="text"
                                        value={newKeyName}
                                        onChange={(e) => setNewKeyName(e.target.value)}
                                        placeholder="e.g., Production, Development"
                                        className={`w-full px-4 py-3 ${theme.input} border ${theme.border} rounded-xl ${theme.inputFocus} outline-none`}
                                    />
                                </div>
                                <div className="flex gap-3">
                                    <button
                                        onClick={() => {
                                            setShowCreateModal(false);
                                            setNewKeyName("");
                                        }}
                                        className={`flex-1 py-2.5 ${theme.buttonSecondary} border ${theme.border} rounded-lg font-medium text-sm`}
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={createApiKey}
                                        disabled={!newKeyName.trim() || isCreating}
                                        className={`flex-1 py-2.5 ${theme.button} ${theme.buttonHover} rounded-lg font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed`}
                                    >
                                        Create Key
                                    </button>
                                </div>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
