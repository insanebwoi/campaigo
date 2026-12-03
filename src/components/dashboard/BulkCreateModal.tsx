"use client";

import React, { useState, useRef, useCallback, useEffect } from 'react';
import { useTheme } from '@/context/ThemeContext';
import { Campaign, CampaignElement } from '@/types';
import { Upload, FileText, Check, Download, AlertCircle, Loader2, ArrowRight, Image, X, Package, RefreshCw } from 'lucide-react';
import StandardModal from '@/components/common/StandardModal';
import toast from 'react-hot-toast';
import dynamic from 'next/dynamic';
import { FabricCanvasHandle } from '@/components/builder/FabricCanvas';
import { doc, increment, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { parseCsv } from '@/lib/csv';

const FabricCanvas = dynamic(() => import("@/components/builder/FabricCanvas"), { ssr: false });

interface BulkCreateModalProps {
    isOpen: boolean;
    onClose: () => void;
    campaigns: Campaign[];
    preSelectedCampaign?: Campaign | null;
}

const MAX_BULK_ROWS = 100;

interface GeneratedImage {
    id: string;
    name: string;
    dataUrl: string | null;
    status: 'pending' | 'generating' | 'done' | 'error';
    fields: Record<string, string>;
}

export default function BulkCreateModal({ isOpen, onClose, campaigns, preSelectedCampaign }: BulkCreateModalProps) {
    const { isDark, theme } = useTheme();
    const [step, setStep] = useState(1);
    const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);
    const [csvData, setCsvData] = useState<any[]>([]);
    const [headers, setHeaders] = useState<string[]>([]);
    const [mapping, setMapping] = useState<Record<string, string>>({});
    const [isProcessing, setIsProcessing] = useState(false);
    const [generatedImages, setGeneratedImages] = useState<GeneratedImage[]>([]);
    const [currentRenderIndex, setCurrentRenderIndex] = useState(-1);
    const [elements, setElements] = useState<CampaignElement[]>([]);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const canvasRef = useRef<FabricCanvasHandle>(null);

    // Auto-select campaign if pre-selected
    useEffect(() => {
        if (preSelectedCampaign && isOpen) {
            setSelectedCampaign(preSelectedCampaign);
            // Skip to step 2 if campaign is pre-selected
            setStep(2);
        }
    }, [preSelectedCampaign, isOpen]);

    // Reset state when modal closes
    useEffect(() => {
        if (!isOpen) {
            setStep(1);
            setSelectedCampaign(null);
            setCsvData([]);
            setHeaders([]);
            setMapping({});
            setGeneratedImages([]);
            setCurrentRenderIndex(-1);
            setElements([]);
        }
    }, [isOpen]);

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        if (!file.name.endsWith('.csv')) {
            toast.error('Please upload a valid CSV file');
            return;
        }

        const reader = new FileReader();
        reader.onload = (event) => {
            const text = event.target?.result as string;
            // Proper CSV parsing: quoted fields may contain commas, quotes and newlines
            const rows = parseCsv(text);
            if (rows.length < 2) {
                toast.error('CSV file is empty or missing data');
                return;
            }

            const rawHeaders = rows[0].map(h => h.trim());
            const data = rows.slice(1).map(values => {
                const obj: Record<string, string> = {};
                rawHeaders.forEach((header, i) => {
                    obj[header] = (values[i] ?? '').trim();
                });
                return obj;
            });
            if (data.length > MAX_BULK_ROWS) {
                toast(`Only the first ${MAX_BULK_ROWS} rows will be generated`, { icon: 'ℹ️' });
            }

            setHeaders(rawHeaders);
            setCsvData(data);

            // Auto-mapping
            const fieldNames = selectedCampaign?.elements
                ?.filter(el => el.fieldName)
                .map(el => el.fieldName!) || [];

            const newMapping: Record<string, string> = {};
            fieldNames.forEach(field => {
                const match = rawHeaders.find(h => h.toLowerCase() === field.toLowerCase());
                if (match) newMapping[field] = match;
            });

            setMapping(newMapping);
            setStep(3);
        };
        reader.readAsText(file);
        // Allow picking the same file again after going back
        e.target.value = '';
    };

    const handleProcess = async () => {
        if (!selectedCampaign) return;
        setIsProcessing(true);

        // Initialize all images as pending
        const initialImages: GeneratedImage[] = csvData.slice(0, MAX_BULK_ROWS).map((row, index) => {
            const nameField = Object.values(mapping)[0];
            const name = nameField ? row[mapping[Object.keys(mapping)[0]]] : `Image ${index + 1}`;
            return {
                id: `img-${index}`,
                name: name || `Image ${index + 1}`,
                dataUrl: null,
                status: 'pending' as const,
                fields: row
            };
        });

        setGeneratedImages(initialImages);
        setStep(4);
        setCurrentRenderIndex(0);
    };

    // Read through a ref: depending on generatedImages made the status update below
    // re-run this effect, whose cleanup cancelled the capture — so it hung on image 1.
    const generatedImagesRef = useRef<GeneratedImage[]>([]);
    generatedImagesRef.current = generatedImages;

    // Effect to render images one by one
    useEffect(() => {
        const images = generatedImagesRef.current;
        if (currentRenderIndex < 0 || currentRenderIndex >= images.length || !selectedCampaign) return;

        const currentImage = images[currentRenderIndex];
        if (currentImage.status !== 'pending') return;
        let cancelled = false;

        // Update status to generating
        setGeneratedImages(prev => prev.map((img, i) =>
            i === currentRenderIndex ? { ...img, status: 'generating' } : img
        ));

        // Apply field values to elements
        const updatedElements = selectedCampaign.elements.map(el => {
            if (el.fieldName && mapping[el.fieldName]) {
                const value = currentImage.fields[mapping[el.fieldName]];
                if (el.type === 'text' || el.type === 'number') {
                    return { ...el, value: value || el.value };
                } else if (el.type === 'image') {
                    return { ...el, src: value || el.src };
                }
            }
            return el;
        });

        setElements(updatedElements);

        // Wait for canvas to render, then capture
        const captureTimeout = setTimeout(async () => {
            // Each bulk image counts as a creation, like a visitor download.
            // firestore.rules refuse the increment once the limit is reached or the campaign expired.
            try {
                await updateDoc(doc(db, 'campaigns', selectedCampaign.id), { downloads: increment(1) });
            } catch (err) {
                console.error('Bulk creation not counted:', err);
                if (cancelled) return;
                setGeneratedImages(prev => prev.map((img, i) =>
                    i >= currentRenderIndex && img.status !== 'done' ? { ...img, status: 'error' } : img
                ));
                toast.error('Download limit reached or campaign expired. Recharge to generate more.');
                setCurrentRenderIndex(generatedImagesRef.current.length);
                return;
            }
            if (cancelled) return;

            // Ensure fonts are loaded
            if (typeof document !== 'undefined' && 'fonts' in document) {
                try {
                    await (document as any).fonts.ready;
                } catch (e) { }
            }

            // Try to capture the canvas
            let dataUrl: string | null = null;
            let attempts = 0;
            const maxAttempts = 10;

            const tryCapture = () => {
                attempts++;
                if (canvasRef.current) {
                    try {
                        dataUrl = canvasRef.current.getDataUrl();
                        if (dataUrl && dataUrl.length > 5000) {
                            // Success - update the image
                            setGeneratedImages(prev => prev.map((img, i) =>
                                i === currentRenderIndex ? { ...img, dataUrl, status: 'done' } : img
                            ));
                            // Move to next image
                            setTimeout(() => {
                                setCurrentRenderIndex(prev => prev + 1);
                            }, 100);
                            return;
                        }
                    } catch (err) {
                        console.error('Capture error:', err);
                    }
                }

                if (attempts < maxAttempts) {
                    setTimeout(tryCapture, 300);
                } else {
                    // Failed
                    setGeneratedImages(prev => prev.map((img, i) =>
                        i === currentRenderIndex ? { ...img, status: 'error' } : img
                    ));
                    setTimeout(() => {
                        setCurrentRenderIndex(prev => prev + 1);
                    }, 100);
                }
            };

            tryCapture();
        }, 800);

        return () => {
            cancelled = true;
            clearTimeout(captureTimeout);
        };
    }, [currentRenderIndex, selectedCampaign, mapping]);

    // Check if all done
    useEffect(() => {
        if (generatedImages.length > 0 && currentRenderIndex >= generatedImages.length) {
            setIsProcessing(false);
            const doneCount = generatedImages.filter(img => img.status === 'done').length;
            toast.success(`Generated ${doneCount} of ${generatedImages.length} images!`);
        }
    }, [currentRenderIndex, generatedImages]);

    const downloadSingleImage = (img: GeneratedImage) => {
        if (!img.dataUrl) return;
        const link = document.createElement('a');
        link.download = `${img.name.replace(/[^a-z0-9]/gi, '_')}.png`;
        link.href = img.dataUrl;
        link.click();
    };

    const downloadAllImages = async () => {
        const doneImages = generatedImages.filter(img => img.dataUrl);
        if (doneImages.length === 0) {
            toast.error('No images to download');
            return;
        }

        toast.loading('Preparing download...', { id: 'bulk-download' });

        try {
            // For simplicity, we'll download them one by one with a small delay
            // A more advanced approach would use JSZip to create a ZIP file
            for (let i = 0; i < doneImages.length; i++) {
                const img = doneImages[i];
                const link = document.createElement('a');
                link.download = `${img.name.replace(/[^a-z0-9]/gi, '_')}_${i + 1}.png`;
                link.href = img.dataUrl!;
                link.click();
                await new Promise(resolve => setTimeout(resolve, 300));
            }
            toast.success(`Downloaded ${doneImages.length} images!`, { id: 'bulk-download' });
        } catch (err) {
            toast.error('Download failed', { id: 'bulk-download' });
        }
    };

    const getCampaignFields = () => {
        if (!selectedCampaign) return [];
        const fields = new Set<string>();
        selectedCampaign.elements?.forEach(el => {
            if (el.fieldName) fields.add(el.fieldName);
        });
        return Array.from(fields);
    };

    const completedCount = generatedImages.filter(img => img.status === 'done').length;
    const progressPercent = generatedImages.length > 0 ? (completedCount / generatedImages.length) * 100 : 0;

    return (
        <StandardModal
            isOpen={isOpen}
            onClose={onClose}
            title="Bulk Image Generator"
            maxWidth={step === 4 ? "max-w-5xl" : "max-w-3xl"}
        >
            <div className="space-y-6">
                {/* Stepper */}
                <div className="flex items-center justify-between mb-8 px-4">
                    {[1, 2, 3, 4].map((i) => (
                        <div key={i} className="flex items-center flex-1 last:flex-none">
                            <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-all ${step >= i ? 'bg-amber-500 text-white' : `${isDark ? 'bg-white/10' : 'bg-gray-100'} ${theme.textMuted}`
                                }`}>
                                {step > i ? <Check className="w-4 h-4" /> : i}
                            </div>
                            {i < 4 && (
                                <div className={`h-1 flex-1 mx-2 rounded-full ${step > i ? 'bg-amber-500' : isDark ? 'bg-white/10' : 'bg-gray-100'
                                    }`} />
                            )}
                        </div>
                    ))}
                </div>

                {/* Step 1: Select Template */}
                {step === 1 && (
                    <div className="space-y-4">
                        <div className="text-center mb-6">
                            <h3 className={`text-xl font-bold ${theme.text}`}>Select a Template</h3>
                            <p className={theme.textMuted}>Choose which campaign design you want to use for bulk creation.</p>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[400px] overflow-y-auto p-1">
                            {campaigns.map(camp => (
                                <button
                                    key={camp.id}
                                    onClick={() => { setSelectedCampaign(camp); setStep(2); }}
                                    className={`flex items-center gap-4 p-4 rounded-2xl border transition-all text-left ${selectedCampaign?.id === camp.id
                                        ? 'border-amber-500 bg-amber-500/5'
                                        : `${theme.border} hover:border-amber-500/50 ${theme.bgSecondary}`
                                        }`}
                                >
                                    <div className="w-16 h-16 rounded-lg overflow-hidden flex-shrink-0 bg-gray-100">
                                        <img src={camp.baseImageUrl} alt="" className="w-full h-full object-cover" />
                                    </div>
                                    <div className="min-w-0">
                                        <p className={`font-bold ${theme.text} truncate`}>{camp.name || 'Untitled'}</p>
                                        <p className={`text-xs ${theme.textMuted}`}>{camp.elements?.filter(e => e.fieldName).length} dynamic fields</p>
                                    </div>
                                </button>
                            ))}
                        </div>
                    </div>
                )}

                {/* Step 2: Upload CSV */}
                {step === 2 && (
                    <div className="space-y-6">
                        <div className="text-center">
                            <h3 className={`text-xl font-bold ${theme.text}`}>Upload Your Data</h3>
                            <p className={theme.textMuted}>Upload a CSV file containing the information for your recipients.</p>
                        </div>

                        <div
                            onClick={() => fileInputRef.current?.click()}
                            className={`border-2 border-dashed ${theme.border} rounded-3xl p-12 flex flex-col items-center justify-center cursor-pointer hover:border-amber-500 hover:bg-amber-500/5 transition-all group`}
                        >
                            <div className={`w-16 h-16 rounded-2xl ${isDark ? 'bg-white/5' : 'bg-gray-50'} flex items-center justify-center mb-4 group-hover:scale-110 transition-transform`}>
                                <Upload className={`w-8 h-8 ${theme.textMuted}`} />
                            </div>
                            <input ref={fileInputRef} type="file" accept=".csv" className="hidden" onChange={handleFileUpload} />
                            <p className={`font-bold ${theme.text}`}>Click to upload CSV</p>
                            <p className={`text-sm ${theme.textMuted} mt-1`}>Maximum 100 rows for image generation</p>
                        </div>

                        <div className={`p-4 rounded-2xl ${isDark ? 'bg-blue-500/5' : 'bg-blue-50'} border ${isDark ? 'border-blue-500/20' : 'border-blue-100'} flex gap-3`}>
                            <AlertCircle className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
                            <p className="text-sm text-blue-600 dark:text-blue-400">
                                Tip: The CSV columns should ideally match the field names in your template (e.g., "Name", "Position") for automatic matching.
                            </p>
                        </div>

                        <button onClick={() => setStep(1)} className={`w-full py-3 ${theme.textSecondary} hover:${theme.text}`}>
                            Go Back
                        </button>
                    </div>
                )}

                {/* Step 3: Map Fields */}
                {step === 3 && (
                    <div className="space-y-6">
                        <div className="text-center">
                            <h3 className={`text-xl font-bold ${theme.text}`}>Map Your Fields</h3>
                            <p className={theme.textMuted}>Link your CSV columns to the dynamic fields in your template.</p>
                        </div>

                        <div className="space-y-4">
                            {getCampaignFields().map(field => (
                                <div key={field} className={`flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 p-4 rounded-2xl border ${theme.border} ${isDark ? 'bg-white/[0.02]' : 'bg-gray-50/50'}`}>
                                    <div className="flex-1">
                                        <p className={`font-bold ${theme.text}`}>{field}</p>
                                        <p className={`text-xs ${theme.textMuted}`}>Template Field</p>
                                    </div>
                                    <ArrowRight className={`hidden sm:block w-4 h-4 ${theme.textMuted}`} />
                                    <div className="flex-1">
                                        <select
                                            value={mapping[field] || ''}
                                            onChange={(e) => setMapping({ ...mapping, [field]: e.target.value })}
                                            className={`w-full p-2.5 rounded-xl border ${theme.border} ${theme.bgSecondary} ${theme.text} text-sm focus:border-amber-500 outline-none`}
                                        >
                                            <option value="">-- Don't Map --</option>
                                            {headers.map((h, idx) => (
                                                <option key={`${h}-${idx}`} value={h}>{h}</option>
                                            ))}
                                        </select>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div className="flex gap-3">
                            <button onClick={() => setStep(2)} className={`flex-1 py-4 px-6 rounded-2xl border ${theme.border} ${theme.text} font-bold hover:bg-gray-50 dark:hover:bg-white/5 transition-all`}>
                                Back
                            </button>
                            <button
                                onClick={handleProcess}
                                disabled={isProcessing}
                                className={`flex-[2] py-4 px-6 rounded-2xl ${theme.button} ${theme.buttonHover} font-bold shadow-xl flex items-center justify-center gap-2 transition-all`}
                            >
                                {isProcessing ? (
                                    <>
                                        <Loader2 className="w-5 h-5 animate-spin" />
                                        Processing...
                                    </>
                                ) : (
                                    <>
                                        <Image className="w-5 h-5" />
                                        Generate {Math.min(csvData.length, 100)} Images
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                )}

                {/* Step 4: Results with Image Gallery */}
                {step === 4 && (
                    <div className="space-y-6">
                        {/* Progress Header */}
                        <div className="text-center">
                            {isProcessing || currentRenderIndex < generatedImages.length ? (
                                <>
                                    <div className="w-16 h-16 bg-amber-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
                                    </div>
                                    <h3 className={`text-xl font-bold ${theme.text}`}>Generating Images...</h3>
                                    <p className={theme.textMuted}>{completedCount} of {generatedImages.length} completed</p>
                                </>
                            ) : (
                                <>
                                    <div className="w-16 h-16 bg-green-500/10 rounded-full flex items-center justify-center mx-auto mb-4">
                                        <Check className="w-8 h-8 text-green-500" />
                                    </div>
                                    <h3 className={`text-xl font-bold ${theme.text}`}>All Images Generated!</h3>
                                    <p className={theme.textMuted}>{completedCount} images ready to download</p>
                                </>
                            )}
                        </div>

                        {/* Progress Bar */}
                        <div className={`w-full h-2 ${isDark ? 'bg-white/5' : 'bg-gray-100'} rounded-full overflow-hidden`}>
                            <div
                                className="h-full bg-gradient-to-r from-amber-500 to-orange-500 rounded-full transition-all duration-500"
                                style={{ width: `${progressPercent}%` }}
                            />
                        </div>

                        {/* Image Grid */}
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 max-h-[400px] overflow-y-auto p-1">
                            {generatedImages.map((img, index) => (
                                <div
                                    key={img.id}
                                    className={`relative rounded-2xl overflow-hidden border ${theme.border} ${theme.bgSecondary} group`}
                                >
                                    <div className="aspect-square relative">
                                        {img.status === 'done' && img.dataUrl ? (
                                            <img src={img.dataUrl} alt={img.name} className="w-full h-full object-cover" />
                                        ) : img.status === 'generating' ? (
                                            <div className="w-full h-full flex items-center justify-center bg-amber-500/5">
                                                <Loader2 className="w-8 h-8 text-amber-500 animate-spin" />
                                            </div>
                                        ) : img.status === 'error' ? (
                                            <div className="w-full h-full flex items-center justify-center bg-red-500/5">
                                                <X className="w-8 h-8 text-red-500" />
                                            </div>
                                        ) : (
                                            <div className={`w-full h-full flex items-center justify-center ${isDark ? 'bg-white/5' : 'bg-gray-50'}`}>
                                                <span className={`text-2xl font-bold ${theme.textMuted}`}>{index + 1}</span>
                                            </div>
                                        )}

                                        {/* Download overlay */}
                                        {img.status === 'done' && img.dataUrl && (
                                            <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                <button
                                                    onClick={() => downloadSingleImage(img)}
                                                    className="p-3 bg-white rounded-full shadow-xl hover:scale-110 transition-transform"
                                                >
                                                    <Download className="w-5 h-5 text-gray-900" />
                                                </button>
                                            </div>
                                        )}
                                    </div>
                                    <div className="p-2">
                                        <p className={`text-xs font-medium ${theme.text} truncate`}>{img.name}</p>
                                        <p className={`text-[10px] ${img.status === 'done' ? 'text-green-500' : img.status === 'error' ? 'text-red-500' : theme.textMuted}`}>
                                            {img.status === 'done' ? '✓ Ready' : img.status === 'error' ? '✗ Failed' : img.status === 'generating' ? 'Generating...' : 'Pending'}
                                        </p>
                                    </div>
                                </div>
                            ))}
                        </div>

                        {/* Action Buttons */}
                        <div className="flex gap-3">
                            <button onClick={onClose} className={`flex-1 py-4 px-6 rounded-2xl border ${theme.border} ${theme.text} font-bold hover:bg-gray-50 dark:hover:bg-white/5 transition-all`}>
                                Close
                            </button>
                            <button
                                onClick={downloadAllImages}
                                disabled={completedCount === 0}
                                className={`flex-[2] py-4 px-6 rounded-2xl ${theme.button} ${theme.buttonHover} font-bold shadow-xl flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed`}
                            >
                                <Package className="w-5 h-5" />
                                Download All ({completedCount} images)
                            </button>
                        </div>
                    </div>
                )}
            </div>

            {/* Hidden Canvas for Rendering */}
            {step === 4 && selectedCampaign && currentRenderIndex >= 0 && currentRenderIndex < generatedImages.length && (
                <div style={{ position: 'absolute', left: '-9999px', top: 0 }}>
                    <FabricCanvas
                        ref={canvasRef}
                        baseImageUrl={selectedCampaign.baseImageUrl}
                        initialElements={elements}
                        readOnly={true}
                        canvasWidth={Number(selectedCampaign.canvasWidth) || 800}
                        canvasHeight={Number(selectedCampaign.canvasHeight) || 600}
                        onSave={() => { }}
                        onExport={() => { }}
                    />
                </div>
            )}
        </StandardModal>
    );
}
