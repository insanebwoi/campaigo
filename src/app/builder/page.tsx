"use client";

import React, { useState, useEffect, Suspense, useRef } from "react";
import Image from "next/image";
import SubscriptionGuard from "@/components/auth/SubscriptionGuard";
import ProtectedRoute from "@/components/auth/ProtectedRoute";
import dynamic from 'next/dynamic';
import {
    ArrowLeft,
    Upload,
    Sparkles,
    Layers,
    Sun,
    Moon,
    LayoutGrid,
    Image as ImageIcon,
    Type,
    Hash,
    MousePointer,
    Trash2,
    Download,
    Share2,
    Save,
    ChevronRight,
    Zap,
    Target,
    Star
} from "lucide-react";

const FabricCanvas = dynamic(() => import("@/components/builder/FabricCanvas"), {
    ssr: false,
    loading: () => (
        <div className="h-[600px] w-full max-w-[800px] bg-[#111113] rounded-2xl border border-white/10 animate-pulse flex items-center justify-center">
            <div className="text-center">
                <div className="w-12 h-12 border-4 border-white/20 border-t-white rounded-full animate-spin mx-auto mb-4"></div>
                <p className="text-gray-400 font-medium">Loading Canvas...</p>
            </div>
        </div>
    )
});
import { uploadToStorage } from "@/lib/storage";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { db } from "@/lib/firebase";
import { collection, getDocs, doc, getDoc, updateDoc, query, where, writeBatch, deleteField } from "firebase/firestore";
import { Campaign, CampaignElement, Template } from "@/types";
import { CAMPAIGN_PLAN_LIMITS, CampaignPlan, creditPlan } from "@/lib/plans";
import { FabricCanvasHandle } from "@/components/builder/FabricCanvas";
import toast from "react-hot-toast";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

import CampaignMetadataModal from "@/components/builder/CampaignMetadataModal";
import ShareCampaignModal from "@/components/builder/ShareCampaignModal";

function BuilderContent() {
    const { user } = useAuth();
    const { isDark, theme, toggleTheme } = useTheme();
    const router = useRouter();
    const searchParams = useSearchParams();
    const campaignId = searchParams.get('campaignId');
    const planParam = searchParams.get('plan') as 'free' | 'basic' | 'pro' | null;

    const [baseImage, setBaseImage] = useState<string | null>(null);
    const [templates, setTemplates] = useState<Template[]>([]);
    const [loading, setLoading] = useState(true);
    const [initialElements, setInitialElements] = useState<CampaignElement[]>([]);

    // Metadata Modal State
    const [isMetadataModalOpen, setIsMetadataModalOpen] = useState(false);
    const [pendingSaveData, setPendingSaveData] = useState<{ elements: CampaignElement[], width: number, height: number } | null>(null);
    const [previewUrl, setPreviewUrl] = useState<string | null>(null);
    const [isShareModalOpen, setIsShareModalOpen] = useState(false);
    const [existingMetadata, setExistingMetadata] = useState<{ name?: string; description?: string; tags?: string[]; visibility?: 'public' | 'private' | 'link'; customSlug?: string }>({});
    const [savedCampaignId, setSavedCampaignId] = useState<string | null>(null);
    const fabricCanvasRef = useRef<FabricCanvasHandle | null>(null);

    // Get additional params from URL (from campaign setup modal)
    const nameParam = searchParams.get('name');
    const descriptionParam = searchParams.get('description');
    const tagsParam = searchParams.get('tags');

    // Pre-populate metadata from URL params for new campaigns
    useEffect(() => {
        if (!campaignId && (nameParam || descriptionParam || tagsParam)) {
            setExistingMetadata({
                name: nameParam || '',
                description: descriptionParam || '',
                tags: tagsParam ? tagsParam.split(',').filter(t => t.trim()) : [],
                visibility: 'link'
            });
        }
    }, [campaignId, nameParam, descriptionParam, tagsParam]);

    useEffect(() => {
        const fetchTemplates = async () => {
            try {
                const querySnapshot = await getDocs(collection(db, "gallery"));
                const temps: Template[] = [];
                querySnapshot.forEach((doc) => {
                    const template = { id: doc.id, ...doc.data() } as Template;
                    // Templates an admin switched off are hidden from creators
                    if (template.isActive !== false) temps.push(template);
                });
                setTemplates(temps);
            } catch (error) {
                console.error("Error fetching templates:", error);
            } finally {
                if (!campaignId) setLoading(false);
            }
        };

        fetchTemplates();
    }, [campaignId]);

    useEffect(() => {
        const fetchCampaign = async () => {
            if (!campaignId) return;
            setSavedCampaignId(campaignId);

            setLoading(true);
            try {
                const docRef = doc(db, "campaigns", campaignId);
                const docSnap = await getDoc(docRef);

                if (docSnap.exists()) {
                    const data = docSnap.data() as Campaign;
                    if (data.userId !== user?.uid) {
                        toast.error("You don't have permission to edit this campaign");
                        router.push('/dashboard');
                        return;
                    }

                    setBaseImage(data.baseImageUrl);
                    setInitialElements(data.elements || []);
                    setExistingMetadata({
                        name: data.name || '',
                        description: data.description || '',
                        tags: data.tags || [],
                        visibility: data.visibility || 'link',
                        customSlug: data.customSlug
                    });
                } else {
                    toast.error("Campaign not found");
                    router.push('/dashboard');
                }
            } catch (error) {
                console.error("Error fetching campaign:", error);
                toast.error("Failed to load campaign");
            } finally {
                setLoading(false);
            }
        };

        if (user) {
            fetchCampaign();
        }
    }, [campaignId, user, router]);

    const handleTemplateSelect = (template: Template) => {
        setBaseImage(template.imageUrl);
    };

    const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file || !user) return;

        const toastId = toast.loading("Uploading image...");
        try {
            const path = `users/${user.uid}/uploads/${Date.now()}-${file.name}`;
            const result = await uploadToStorage(file, path);
            setBaseImage(result.url);
            toast.success("Image uploaded!", { id: toastId });
        } catch (error) {
            console.error("Upload failed:", error);
            toast.error("Upload failed", { id: toastId });
        }
    };

    // Refs mirror state so callbacks the canvas holds on to (auto-save timers) never see stale values.
    const existingMetadataRef = useRef(existingMetadata);
    existingMetadataRef.current = existingMetadata;
    const savedCampaignIdRef = useRef(savedCampaignId);
    savedCampaignIdRef.current = savedCampaignId;

    const handleSaveRequest = (elements: CampaignElement[], width: number, height: number, previewUrl?: string, silent?: boolean) => {
        const data = { elements, width, height };
        setPendingSaveData(data);
        if (previewUrl) setPreviewUrl(previewUrl);

        // If it's a silent auto-save, we don't open the modal
        const targetId = campaignId || savedCampaignIdRef.current;
        if (silent && targetId) {
            // Save the data we were just given — pendingSaveData state isn't updated until the next render.
            handleFinalSave(existingMetadataRef.current as any, true, data);
        } else if (!silent) {
            setIsMetadataModalOpen(true);
        }
    };

    const handleSettingsRequest = () => {
        // Capture the current design first so "Save Changes" always has data to save
        fabricCanvasRef.current?.save(false);
    };

    const handleShareRequest = () => {
        if (!savedCampaignId) {
            // If campaign is not saved yet, trigger a standard save to get metadata first
            fabricCanvasRef.current?.save(false);
        } else {
            // Save the latest edits and refresh the preview so the shared link and download are current
            fabricCanvasRef.current?.save(true);
            const preview = fabricCanvasRef.current?.getDataUrl();
            if (preview) setPreviewUrl(preview);
            setIsShareModalOpen(true);
        }
    };

    const handleFinalSave = async (
        metadata: { name: string; description: string; tags: string[]; visibility: 'public' | 'private' | 'link'; customSlug?: string },
        isSilent = false,
        data: { elements: CampaignElement[]; width: number; height: number } | null = pendingSaveData
    ) => {
        if (!user || !baseImage || !data) return;

        try {
            const campaignData: any = {
                userId: user.uid,
                // Older campaigns may lack these fields; Firestore rejects undefined values
                name: metadata.name || 'Untitled Campaign',
                description: metadata.description ?? '',
                tags: metadata.tags ?? [],
                visibility: metadata.visibility || 'link',
                baseImageUrl: baseImage,
                elements: data.elements,
                canvasWidth: data.width,
                canvasHeight: data.height,
                allowDynamicInput: true,
                updatedAt: Date.now(),
            };

            const targetId = campaignId || savedCampaignIdRef.current;

            if (metadata.customSlug) {
                campaignData.customSlug = metadata.customSlug;
            } else if (targetId) {
                // Clearing the slug must remove it, or the old link keeps working
                campaignData.customSlug = deleteField();
            }

            if (targetId) {
                await updateDoc(doc(db, "campaigns", targetId), campaignData);
                setSavedCampaignId(targetId);
            } else {
                // Enterprise users always get unlimited campaigns; everyone else uses the chosen plan.
                const plan: CampaignPlan = user.plan === 'enterprise' ? 'enterprise' : (planParam || 'free');
                const limits = CAMPAIGN_PLAN_LIMITS[plan];

                campaignData.createdAt = Date.now();
                campaignData.plan = plan;
                campaignData.downloads = 0;
                campaignData.downloadLimit = limits.downloadLimit;
                campaignData.expiresAt = limits.expiryDays
                    ? Date.now() + limits.expiryDays * 24 * 60 * 60 * 1000
                    : null;

                // Create the campaign and consume its credit in one atomic batch.
                // firestore.rules rejects a paid campaign that doesn't consume a matching credit.
                const docRef = doc(collection(db, "campaigns"));
                const batch = writeBatch(db);

                if (plan === 'basic' || plan === 'pro') {
                    const creditsSnapshot = await getDocs(query(
                        collection(db, "proRequests"),
                        where("userId", "==", user.uid),
                        where("status", "==", "approved")
                    ));
                    const credit = creditsSnapshot.docs.find(
                        (d) => !d.data().usedAt && creditPlan(d.data()) === plan
                    );

                    if (!credit) {
                        toast.error(`You don't have an unused ${plan === 'pro' ? 'Pro' : 'Basic'} credit. Purchase one to create this campaign.`);
                        router.push('/dashboard');
                        return;
                    }

                    campaignData.creditId = credit.id;
                    batch.update(credit.ref, { usedAt: Date.now(), usedForCampaignId: docRef.id });
                }

                batch.set(docRef, campaignData);
                await batch.commit();
                setSavedCampaignId(docRef.id);

                const newUrl = `/builder?campaignId=${docRef.id}`;
                window.history.pushState({ ...window.history.state, as: newUrl, url: newUrl }, '', newUrl);
            }

            setExistingMetadata({
                // Older campaigns may lack these fields; Firestore rejects undefined values
                name: metadata.name || 'Untitled Campaign',
                description: metadata.description ?? '',
                tags: metadata.tags ?? [],
                visibility: metadata.visibility || 'link',
                customSlug: metadata.customSlug
            });

            if (!isSilent) {
                setIsMetadataModalOpen(false);
                setIsShareModalOpen(true);
            }
        } catch (error) {
            console.error("Save failed:", error);
            toast.error("Failed to save campaign");
        }
    };

    // FabricCanvas downloads the export itself; doing it here too saved the file twice
    const handleExport = (_dataUrl: string) => { };

    const handleExportFromSettings = () => {
        fabricCanvasRef.current?.download();
    };

    if (loading) {
        return (
            <div className={`min-h-screen ${theme.bg} flex items-center justify-center transition-colors duration-300`}>
                <div className="text-center">
                    <div className={`w-16 h-16 border-4 ${isDark ? 'border-white/20 border-t-white' : 'border-gray-200 border-t-gray-900'} rounded-full animate-spin mx-auto mb-6`}></div>
                    <p className={theme.textSecondary}>Loading...</p>
                </div>
            </div>
        );
    }

    return (
        <ProtectedRoute>
            <SubscriptionGuard>
                <div className={`min-h-screen ${theme.bg} flex flex-col transition-colors duration-300`}>
                    {/* Background */}
                    <div className="fixed inset-0 pointer-events-none overflow-hidden">
                        <div className={`absolute top-0 left-1/4 w-[600px] h-[600px] ${theme.glow1} rounded-full blur-[150px]`}></div>
                        <div className={`absolute bottom-0 right-1/4 w-[500px] h-[500px] ${theme.glow2} rounded-full blur-[120px]`}></div>
                        <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] ${theme.glow3} rounded-full blur-[180px]`}></div>
                    </div>

                    {/* Header */}
                    <header className={`sticky top-0 z-40 ${theme.nav} backdrop-blur-xl border-b ${theme.border} transition-colors duration-300`}>
                        <div className="max-w-7xl mx-auto px-6 py-4">
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-4">
                                    <button
                                        onClick={() => router.push('/dashboard')}
                                        className={`p-2.5 ${theme.buttonSecondary} border rounded-xl transition-colors ${theme.textSecondary} hover:${theme.text}`}
                                    >
                                        <ArrowLeft className="w-5 h-5" />
                                    </button>
                                    <Link href="/" className="flex items-center gap-3">
                                        <Image
                                            src={isDark ? "/logo-dark.png" : "/logo-light.png"}
                                            alt="Campaigo"
                                            width={120}
                                            height={35}
                                            className="h-7 w-auto"
                                            priority
                                        />
                                    </Link>
                                    <div className={`h-6 w-px ${theme.border} mx-2`}></div>
                                    <h1 className={`text-base font-semibold ${theme.text}`}>
                                        {campaignId ? 'Edit Campaign' : 'Create Campaign'}
                                    </h1>
                                </div>

                                <div className="flex items-center gap-3">
                                    <button
                                        onClick={toggleTheme}
                                        className={`p-2.5 ${theme.buttonSecondary} border rounded-xl transition-colors`}
                                        aria-label="Toggle theme"
                                    >
                                        {isDark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
                                    </button>
                                    <Link
                                        href="/dashboard"
                                        className={`px-4 py-2.5 ${theme.buttonSecondary} border rounded-xl font-medium text-sm transition-colors ${theme.textSecondary} hover:${theme.text}`}
                                    >
                                        Dashboard
                                    </Link>
                                </div>
                            </div>
                        </div>
                    </header>

                    <main className="flex-1 flex flex-col items-center justify-center p-6 relative z-10">
                        {!baseImage ? (
                            <div className="w-full max-w-6xl">
                                {/* Hero Section */}
                                <div className="text-center mb-12">
                                    <div className={`inline-flex items-center gap-2 px-4 py-2 ${theme.card} border ${theme.border} rounded-full text-sm mb-6`}>
                                        <Sparkles className="w-4 h-4 text-amber-500" />
                                        <span className={theme.textSecondary}>Start with a template or upload your own</span>
                                    </div>
                                    <h2 className={`text-4xl md:text-5xl font-semibold ${theme.text} mb-4`}>
                                        Choose Your Base Image
                                    </h2>
                                    <p className={`${theme.textSecondary} max-w-xl mx-auto text-lg`}>
                                        Select a professionally designed template or upload your custom image to begin creating.
                                    </p>
                                </div>

                                {/* Upload Option */}
                                <div className="mb-8">
                                    <label className={`group flex flex-col items-center justify-center py-6 px-8 ${theme.card} border-2 border-dashed ${isDark ? 'border-amber-500/30' : 'border-amber-400/50'} rounded-2xl cursor-pointer hover:border-amber-500 transition-all duration-300`}>
                                        <div className={`w-14 h-14 ${isDark ? 'bg-amber-500/10' : 'bg-amber-50'} group-hover:bg-gradient-to-br group-hover:from-amber-400 group-hover:to-yellow-500 rounded-xl flex items-center justify-center mb-4 transition-all duration-300`}>
                                            <Upload className={`w-7 h-7 ${isDark ? 'text-amber-400' : 'text-amber-500'} group-hover:text-white transition-colors`} />
                                        </div>
                                        <span className={`text-lg font-semibold ${theme.text} mb-1`}>Upload Custom Image</span>
                                        <span className={`text-sm ${theme.textMuted}`}>PNG, JPG, or WEBP up to 10MB</span>
                                        <input type='file' className="hidden" onChange={handleImageUpload} accept="image/*" />
                                    </label>
                                </div>

                                {/* Quick Start Guide */}
                                <div className={`grid grid-cols-1 md:grid-cols-3 gap-4 mb-12 p-6 ${theme.card} border ${theme.border} rounded-3xl`}>
                                    {[
                                        { icon: ImageIcon, title: "1. Choose Image", desc: "Select template or upload your own" },
                                        { icon: Target, title: "2. Add Elements", desc: "Add text, numbers, and images" },
                                        { icon: Share2, title: "3. Share", desc: "Get a unique link to share" },
                                    ].map((step, i) => (
                                        <div key={i} className="flex items-start gap-4">
                                            <div className={`w-10 h-10 ${theme.bgTertiary} rounded-xl flex items-center justify-center flex-shrink-0`}>
                                                <step.icon className={`w-5 h-5 ${theme.textSecondary}`} />
                                            </div>
                                            <div>
                                                <h4 className={`font-semibold ${theme.text} text-sm`}>{step.title}</h4>
                                                <p className={`text-xs ${theme.textMuted}`}>{step.desc}</p>
                                            </div>
                                        </div>
                                    ))}
                                </div>

                                {/* Templates Grid */}
                                {templates.length > 0 && (
                                    <>
                                        <div className="flex items-center justify-between mb-6">
                                            <h3 className={`text-2xl font-semibold ${theme.text}`}>Popular Templates</h3>
                                            <span className={`text-sm ${theme.textMuted}`}>{templates.length} templates available</span>
                                        </div>
                                        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
                                            {templates.map((template, index) => (
                                                <div
                                                    key={template.id}
                                                    onClick={() => handleTemplateSelect(template)}
                                                    className="group cursor-pointer"
                                                >
                                                    <div className={`relative aspect-[3/4] rounded-2xl overflow-hidden ${theme.bgSecondary} border ${theme.border} ${theme.cardHover} ${theme.borderHover} transition-all duration-300 hover:shadow-2xl hover:-translate-y-1`}>
                                                        <img
                                                            src={template.imageUrl}
                                                            alt={template.name}
                                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                                                        />
                                                        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300">
                                                            <div className="absolute bottom-0 left-0 right-0 p-4">
                                                                <span className="text-white font-semibold text-sm">{template.name}</span>
                                                                <div className="flex items-center gap-2 mt-2">
                                                                    <span className="text-xs text-white/70">Click to use</span>
                                                                    <ChevronRight className="w-4 h-4 text-white/70" />
                                                                </div>
                                                            </div>
                                                        </div>

                                                        {/* Badge for first 3 */}
                                                        {index < 3 && (
                                                            <div className="absolute top-3 left-3">
                                                                <span className="px-2 py-1 bg-gradient-to-r from-amber-500 to-orange-500 text-white text-xs font-semibold rounded-lg flex items-center gap-1">
                                                                    <Star className="w-3 h-3" />
                                                                    Popular
                                                                </span>
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                    </>
                                )}

                                {templates.length === 0 && (
                                    <div className={`text-center py-16 ${theme.card} border ${theme.border} rounded-3xl`}>
                                        <Zap className={`w-12 h-12 ${theme.textMuted} mx-auto mb-4`} />
                                        <p className={theme.textSecondary}>No templates available. Upload your own image to get started!</p>
                                    </div>
                                )}
                            </div>
                        ) : (
                            <div className="w-full flex items-center justify-center">
                                <FabricCanvas
                                    ref={fabricCanvasRef}
                                    baseImageUrl={baseImage}
                                    initialElements={initialElements}
                                    onSave={handleSaveRequest}
                                    onExport={handleExport}
                                    onSettings={handleSettingsRequest}
                                    onShare={handleShareRequest}
                                    onBaseImageChange={(url) => setBaseImage(url)}
                                />
                            </div>
                        )}
                    </main>

                    <CampaignMetadataModal
                        isOpen={isMetadataModalOpen}
                        onClose={() => setIsMetadataModalOpen(false)}
                        onSave={handleFinalSave}
                        initialData={existingMetadata}
                        campaignId={campaignId || savedCampaignId}
                        onExport={handleExportFromSettings}
                        title="Settings"
                    />

                    <ShareCampaignModal
                        isOpen={isShareModalOpen}
                        onClose={() => setIsShareModalOpen(false)}
                        campaignId={savedCampaignId!}
                        title={existingMetadata.name || 'Untitled Campaign'}
                        description={existingMetadata.description || ''}
                        previewUrl={previewUrl}
                        customSlug={existingMetadata.customSlug}
                        visibility={existingMetadata.visibility || 'link'}
                        // Keep the builder's copy in sync so the next auto-save doesn't revert it
                        onVisibilityChange={(visibility) => setExistingMetadata(prev => ({ ...prev, visibility }))}
                        onEdit={() => {
                            setIsShareModalOpen(false);
                            setIsMetadataModalOpen(true);
                        }}
                    />
                </div>
            </SubscriptionGuard>
        </ProtectedRoute>
    );
}

export default function BuilderPage() {
    return (
        <Suspense fallback={
            <div className="min-h-screen bg-[#0A0A0B] flex items-center justify-center">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-white/20 border-t-white rounded-full animate-spin mx-auto mb-6"></div>
                    <p className="text-gray-400">Loading Builder...</p>
                </div>
            </div>
        }>
            <BuilderContent />
        </Suspense>
    );
}
