"use client";

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useParams, useSearchParams } from 'next/navigation';
import { doc, getDoc, updateDoc, increment, query, collection, where, getDocs } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Campaign, CampaignElement } from '@/types';
import dynamic from 'next/dynamic';
import { FabricCanvasHandle } from '@/components/builder/FabricCanvas';
import { Download, Share2, Copy, ArrowRight, ArrowLeft, Check, Image, Type, Hash, Sparkles } from 'lucide-react';
import ReactCrop, { type Crop as CropType, type PixelCrop, centerCrop, makeAspectCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { getCroppedImg } from '@/lib/cropImage';
import { uploadToStorage } from '@/lib/storage';
import { useTheme } from '@/context/ThemeContext';
import StandardModal from '@/components/common/StandardModal';
import MinimalHeader from '@/components/common/MinimalHeader';
import MinimalFooter from '@/components/common/MinimalFooter';

const FabricCanvas = dynamic(() => import("@/components/builder/FabricCanvas"), {
    ssr: false,
    loading: () => <div className="h-full w-full bg-gray-100 animate-pulse rounded-2xl flex items-center justify-center">Loading...</div>
});

// Image Crop Modal Component
function ImageCropModal({
    imageSrc,
    onCropComplete,
    onCancel,
    cropShape = 'rectangle',
    borderRadius = 0,
    elementWidth,
    elementHeight
}: {
    imageSrc: string;
    onCropComplete: (croppedImageUrl: string) => void;
    onCancel: () => void;
    cropShape?: 'rectangle' | 'circle' | 'star';
    borderRadius?: number;
    elementWidth?: number;
    elementHeight?: number;
}) {
    const imgRef = useRef<HTMLImageElement>(null);
    const [crop, setCrop] = useState<CropType>();
    const [completedCrop, setCompletedCrop] = useState<PixelCrop>();

    // Calculate fixed aspect ratio from element dimensions
    const getAspectRatio = (): number => {
        // For circle, always use 1:1 aspect ratio
        if (cropShape === 'circle') {
            return 1;
        }
        // For star, use 1:1 aspect ratio
        if (cropShape === 'star') {
            return 1;
        }
        // Use element dimensions if provided
        if (elementWidth && elementHeight && elementWidth > 0 && elementHeight > 0) {
            return elementWidth / elementHeight;
        }
        // Default to 1:1 if no dimensions
        return 1;
    };

    const aspectRatio = getAspectRatio();

    const onImageLoad = (e: React.SyntheticEvent<HTMLImageElement>) => {
        const { width, height } = e.currentTarget;

        const newCrop = centerCrop(
            makeAspectCrop(
                {
                    unit: '%',
                    width: 80,
                },
                aspectRatio,
                width,
                height
            ),
            width,
            height
        );
        setCrop(newCrop);

        // Initialize completedCrop with pixel values so user can apply immediately
        const initialPixelCrop: PixelCrop = {
            unit: 'px',
            x: (newCrop.x / 100) * width,
            y: (newCrop.y / 100) * height,
            width: (newCrop.width / 100) * width,
            height: (newCrop.height / 100) * height,
        };
        setCompletedCrop(initialPixelCrop);
    };

    const handleCropSave = async () => {
        if (!completedCrop || !imgRef.current) {
            onCancel();
            return;
        }

        const image = imgRef.current;
        const scaleX = image.naturalWidth / image.width;
        const scaleY = image.naturalHeight / image.height;

        const naturalCrop = {
            x: completedCrop.x * scaleX,
            y: completedCrop.y * scaleY,
            width: completedCrop.width * scaleX,
            height: completedCrop.height * scaleY,
        };

        try {
            const croppedBlob = await getCroppedImg(imageSrc, naturalCrop, cropShape, borderRadius);

            // Upload to storage for persistent URL (critical for public links!)
            const croppedFile = new File([croppedBlob], `public-crop-${Date.now()}.png`, { type: 'image/png' });
            const result = await uploadToStorage(croppedFile, '/public-uploads/');

            onCropComplete(result.url);
        } catch (err) {
            console.error('Crop failed:', err);
            onCancel();
        }
    };

    // Format aspect ratio for display
    const formatAspectRatio = () => {
        if (cropShape === 'circle' || cropShape === 'star') {
            return '1:1 (Fixed)';
        }
        if (elementWidth && elementHeight) {
            // Simplify the ratio for display
            const gcd = (a: number, b: number): number => b === 0 ? a : gcd(b, a % b);
            const divisor = gcd(Math.round(elementWidth), Math.round(elementHeight));
            const w = Math.round(elementWidth / divisor);
            const h = Math.round(elementHeight / divisor);
            return `${w}:${h} (Fixed)`;
        }
        return '1:1 (Fixed)';
    };

    const { theme, isDark } = useTheme();

    return (
        <StandardModal
            isOpen={true}
            onClose={onCancel}
            title="Crop Image"
        >
            <div className="space-y-6">
                <div>
                    <p className={`text-sm ${theme.textMuted} mb-4`}>Aspect ratio: {formatAspectRatio()}</p>
                    <div className={`relative ${isDark ? 'bg-black/20' : 'bg-gray-50'} rounded-2xl flex items-center justify-center p-4 min-h-[300px] border border-dashed ${theme.border}`}>
                        <ReactCrop
                            crop={crop}
                            onChange={(_, percentCrop) => setCrop(percentCrop)}
                            onComplete={(c) => setCompletedCrop(c)}
                            aspect={aspectRatio}
                            circularCrop={cropShape === 'circle'}
                        >
                            <img
                                ref={imgRef}
                                src={imageSrc}
                                alt="Crop preview"
                                onLoad={onImageLoad}
                                className="max-w-full max-h-[40vh] object-contain"
                                crossOrigin={imageSrc.startsWith('blob:') ? undefined : 'anonymous'}
                            />
                        </ReactCrop>
                    </div>
                </div>

                <div className="flex gap-3">
                    <button
                        onClick={onCancel}
                        className={`flex-1 py-3.5 rounded-xl border ${theme.border} ${theme.buttonSecondary} ${theme.text} font-medium transition-colors`}
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleCropSave}
                        className={`flex-1 py-3.5 rounded-xl ${theme.button} ${theme.buttonHover} font-semibold transition-colors`}
                    >
                        Apply Crop
                    </button>
                </div>
            </div>
        </StandardModal>
    );
}


// Step-by-step form modal component
function StepFormModal({
    fields,
    formValues,
    onInputChange,
    onImageUpload,
    onComplete,
    campaignName,
    campaignDescription
}: {
    fields: CampaignElement[];
    formValues: Record<string, string>;
    onInputChange: (fieldName: string, value: string) => void;
    onImageUpload: (fieldName: string, file: File) => void;
    onComplete: () => void;
    campaignName: string;
    campaignDescription?: string;
}) {
    const [currentStep, setCurrentStep] = useState(0);
    const [isAnimating, setIsAnimating] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Crop modal state
    const [showCropModal, setShowCropModal] = useState(false);
    const [pendingImageSrc, setPendingImageSrc] = useState<string | null>(null);
    const [pendingFieldName, setPendingFieldName] = useState<string | null>(null);
    const [pendingFile, setPendingFile] = useState<File | null>(null);

    const currentField = fields[currentStep];
    const isLastStep = currentStep === fields.length - 1;
    const progress = ((currentStep + 1) / fields.length) * 100;

    const handleNext = () => {
        if (isLastStep) {
            onComplete();
        } else {
            setIsAnimating(true);
            setTimeout(() => {
                setCurrentStep(prev => prev + 1);
                setIsAnimating(false);
            }, 150);
        }
    };

    const handleBack = () => {
        if (currentStep > 0) {
            setIsAnimating(true);
            setTimeout(() => {
                setCurrentStep(prev => prev - 1);
                setIsAnimating(false);
            }, 150);
        }
    };

    const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        if (e.target.files?.[0] && currentField?.fieldName) {
            const file = e.target.files[0];
            const imageUrl = URL.createObjectURL(file);

            // Store file for later upload if crop is cancelled
            setPendingFile(file);
            setPendingImageSrc(imageUrl);
            setPendingFieldName(currentField.fieldName);
            setShowCropModal(true);
        }
    };

    const handleCropComplete = (croppedUrl: string) => {
        if (pendingFieldName) {
            onInputChange(pendingFieldName, croppedUrl);
        }
        // Clean up blob URL
        if (pendingImageSrc) {
            URL.revokeObjectURL(pendingImageSrc);
        }
        setShowCropModal(false);
        setPendingImageSrc(null);
        setPendingFieldName(null);
        setPendingFile(null);
    };

    const handleCropCancel = async () => {
        // When crop is cancelled, upload the original file to storage
        if (pendingFieldName && pendingFile) {
            try {
                const result = await uploadToStorage(pendingFile, '/public-uploads/');
                onInputChange(pendingFieldName, result.url);
            } catch (err) {
                console.error('Upload failed on cancel:', err);
            }
        }
        // Clean up blob URL
        if (pendingImageSrc) {
            URL.revokeObjectURL(pendingImageSrc);
        }
        setShowCropModal(false);
        setPendingImageSrc(null);
        setPendingFieldName(null);
        setPendingFile(null);
    };

    const isCurrentValueEmpty = !formValues[currentField?.fieldName || ''];

    const getFieldIcon = (type: string) => {
        switch (type) {
            case 'image': return <Image className="w-5 h-5" />;
            case 'number': return <Hash className="w-5 h-5" />;
            default: return <Type className="w-5 h-5" />;
        }
    };

    const { theme, isDark } = useTheme();

    return (
        <>
            {/* Crop Modal */}
            {showCropModal && pendingImageSrc && (
                <ImageCropModal
                    imageSrc={pendingImageSrc}
                    onCropComplete={handleCropComplete}
                    onCancel={handleCropCancel}
                    cropShape={currentField?.cropShape || 'rectangle'}
                    borderRadius={currentField?.borderRadius || 0}
                    elementWidth={currentField?.width}
                    elementHeight={currentField?.height}
                />
            )}

            <div className={`flex flex-col flex-1 items-center justify-center p-4 sm:p-8 relative`}>
                {/* Background Decorations */}
                <div className={`absolute top-20 left-20 w-72 h-72 ${isDark ? 'bg-amber-500/10' : 'bg-amber-100'} rounded-full blur-3xl opacity-60`}></div>
                <div className={`absolute bottom-20 right-20 w-96 h-96 ${isDark ? 'bg-blue-500/10' : 'bg-blue-50'} rounded-full blur-3xl opacity-40`}></div>

                <div className={`w-full max-w-xl ${theme.bgSecondary} rounded-3xl shadow-2xl border ${theme.border} p-6 sm:p-10 relative z-10 animate-in fade-in zoom-in duration-500`}>
                    <div className="space-y-8">
                        <div>
                            <h1 className={`text-2xl sm:text-3xl font-bold ${theme.text} mb-2`}>{campaignName}</h1>
                            {campaignDescription && (
                                <p className={`text-sm sm:text-base ${theme.textMuted}`}>{campaignDescription}</p>
                            )}
                        </div>

                        {/* Progress bar */}
                        <div>
                            <div className="flex justify-between text-xs mb-2">
                                <span className={`font-medium ${theme.textMuted}`}>Step {currentStep + 1} of {fields.length}</span>
                                <span className={theme.textMuted}>{Math.round(progress)}% complete</span>
                            </div>
                            <div className={`w-full h-2 ${isDark ? 'bg-white/5' : 'bg-gray-100'} rounded-full overflow-hidden`}>
                                <div
                                    className={`h-full ${theme.accent} rounded-full transition-all duration-500 ease-out`}
                                    style={{ width: `${progress}%` }}
                                />
                            </div>

                            {/* Step indicators */}
                            <div className="flex items-center justify-center gap-2 mt-4">
                                {fields.map((_, index) => (
                                    <div
                                        key={index}
                                        className={`w-2 h-2 rounded-full transition-all duration-300 ${index < currentStep ? 'bg-amber-400' :
                                            index === currentStep ? `${isDark ? 'bg-white' : 'bg-gray-900'} w-6` :
                                                isDark ? 'bg-white/10' : 'bg-gray-200'
                                            }`}
                                    />
                                ))}
                            </div>
                        </div>

                        {/* Form field */}
                        <div className={`min-h-[220px] flex flex-col transition-all duration-150 ${isAnimating ? 'opacity-0 translate-x-4' : 'opacity-100 translate-x-0'}`}>
                            {currentField && (
                                <>
                                    <div className="flex items-center gap-4 mb-6">
                                        <div className={`w-12 h-12 ${isDark ? 'bg-white/5' : 'bg-gray-50'} rounded-2xl flex items-center justify-center ${theme.textSecondary} border ${theme.border}`}>
                                            {getFieldIcon(currentField.type)}
                                        </div>
                                        <div>
                                            <label className={`block text-xl font-bold ${theme.text}`}>
                                                {currentField.fieldName}
                                            </label>
                                            <span className={`text-sm ${theme.textMuted} font-medium`}>Please provide your information</span>
                                        </div>
                                    </div>

                                    {(currentField.type === 'text' || currentField.type === 'number') && (
                                        <input
                                            type={currentField.type === 'number' ? 'number' : 'text'}
                                            value={formValues[currentField.fieldName!] || ''}
                                            onChange={(e) => onInputChange(currentField.fieldName!, e.target.value)}
                                            className={`w-full border-2 ${theme.border} rounded-2xl px-6 py-5 text-xl focus:border-amber-500 focus:ring-4 focus:ring-amber-500/10 outline-none transition-all ${theme.input} focus:bg-white dark:focus:bg-black/40`}
                                            placeholder={`Enter ${currentField.fieldName?.toLowerCase()}...`}
                                            autoFocus
                                        />
                                    )}

                                    {currentField.type === 'image' && (
                                        <div className="flex flex-col items-center justify-center flex-1">
                                            <input
                                                ref={fileInputRef}
                                                type="file"
                                                accept="image/*"
                                                onChange={handleFileChange}
                                                className="hidden"
                                            />

                                            {formValues[currentField.fieldName!] ? (
                                                <div className="relative group cursor-pointer" onClick={() => fileInputRef.current?.click()}>
                                                    <img
                                                        src={formValues[currentField.fieldName!]}
                                                        alt="Preview"
                                                        className={`w-48 h-48 object-cover shadow-2xl border-4 ${isDark ? 'border-white/10' : 'border-white'} ${currentField.cropShape === 'circle' ? 'rounded-full' :
                                                            currentField.borderRadius ? `rounded-[${currentField.borderRadius}%]` : 'rounded-3xl'
                                                            }`}
                                                        style={currentField.borderRadius && currentField.cropShape !== 'circle' ? {
                                                            borderRadius: `${currentField.borderRadius}%`
                                                        } : undefined}
                                                    />
                                                    <div className="absolute inset-0 bg-black/60 rounded-full opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                                        <span className="text-white font-bold text-sm">Change Photo</span>
                                                    </div>
                                                </div>
                                            ) : (
                                                <button
                                                    onClick={() => fileInputRef.current?.click()}
                                                    className={`w-full border-2 border-dashed ${theme.border} rounded-3xl p-12 hover:border-amber-500 hover:bg-amber-500/5 ${isDark ? 'bg-white/[0.02]' : 'bg-gray-50'} transition-all flex flex-col items-center gap-4 group`}
                                                >
                                                    <div className={`w-20 h-20 rounded-2xl ${isDark ? 'bg-white/5' : 'bg-white'} border ${theme.border} flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform`}>
                                                        <Image className={`w-10 h-10 ${theme.textMuted}`} />
                                                    </div>
                                                    <div className="text-center">
                                                        <span className={`block ${theme.text} font-bold text-lg mb-1`}>Upload Photo</span>
                                                        <span className={`text-sm ${theme.textMuted}`}>PNG, JPG up to 10MB</span>
                                                    </div>
                                                </button>
                                            )}
                                        </div>
                                    )}
                                </>
                            )}
                        </div>

                        {/* Navigation buttons */}
                        <div className="flex gap-4 pt-4">
                            {currentStep > 0 && (
                                <button
                                    onClick={handleBack}
                                    className={`flex-1 py-5 rounded-2xl border ${theme.border} ${theme.text} font-bold ${theme.buttonSecondary} ${theme.buttonSecondaryHover} transition-all flex items-center justify-center gap-2`}
                                >
                                    <ArrowLeft className="w-5 h-5" />
                                    Back
                                </button>
                            )}
                            <button
                                onClick={handleNext}
                                disabled={isCurrentValueEmpty && currentField?.type !== 'image'}
                                className={`flex-1 py-5 rounded-2xl font-bold transition-all flex items-center justify-center gap-2 ${isCurrentValueEmpty && currentField?.type !== 'image'
                                    ? isDark ? 'bg-white/5 text-gray-600 border border-white/5' : 'bg-gray-100 text-gray-400 border border-gray-200'
                                    : `${theme.button} ${theme.buttonHover} shadow-xl hover:shadow-2xl hover:-translate-y-0.5 active:translate-y-0`
                                    }`}
                            >
                                {isLastStep ? (
                                    <>
                                        Generate Now
                                        <Sparkles className="w-5 h-5" />
                                    </>
                                ) : (
                                    <>
                                        Next Step
                                        <ArrowRight className="w-5 h-5" />
                                    </>
                                )}
                            </button>
                        </div>
                    </div>
                </div>
            </div >
        </>
    );
}

// Preview modal component - now receives generatedImage as prop
function PreviewModal({
    campaign,
    generatedImage,
    isGenerating,
    onRestart
}: {
    campaign: Campaign;
    generatedImage: string | null;
    isGenerating: boolean;
    onRestart: () => void;
}) {
    const [copied, setCopied] = useState(false);

    // Check if campaign is blocked
    const isExpired = !!(campaign.plan === 'free' && campaign.expiresAt && Date.now() > campaign.expiresAt);
    // Downloads counted from this page since it loaded, so the shown count stays current
    const [countedHere, setCountedHere] = useState(0);
    const currentDownloads = (campaign.downloads || 0) + countedHere;
    const isDownloadLimitReached = !!(campaign.downloadLimit && currentDownloads >= campaign.downloadLimit);
    // Set when the server refuses to count a download (limit hit since the page loaded)
    const [downloadBlocked, setDownloadBlocked] = useState(false);
    const isBlocked = isExpired || isDownloadLimitReached || downloadBlocked;

    const handleDownload = async () => {
        if (isBlocked) {
            return; // Don't allow download
        }

        if (generatedImage) {
            // Count the download first. firestore.rules refuses the increment once the
            // limit is reached or a free campaign has expired, so this is the real gate.
            try {
                await updateDoc(doc(db, "campaigns", campaign.id), {
                    downloads: increment(1)
                });
                setCountedHere(n => n + 1);
            } catch (err) {
                console.error("Download not allowed:", err);
                setDownloadBlocked(true);
                return;
            }

            try {
                // Convert data URL to blob for proper download (especially on mobile)
                const response = await fetch(generatedImage);
                const blob = await response.blob();
                const url = URL.createObjectURL(blob);

                const link = document.createElement('a');
                link.download = `${campaign.name || 'campaign'}-image.png`;
                link.href = url;
                link.style.display = 'none';
                document.body.appendChild(link);
                link.click();

                // Cleanup
                setTimeout(() => {
                    document.body.removeChild(link);
                    URL.revokeObjectURL(url);
                }, 100);
            } catch (err) {
                console.error('Download failed:', err);
                // Fallback to direct link
                const link = document.createElement('a');
                link.download = `${campaign.name || 'campaign'}-image.png`;
                link.href = generatedImage;
                link.click();
            }
        }
    };

    const handleShare = async () => {
        if (generatedImage && navigator.share) {
            try {
                const blob = await fetch(generatedImage).then(r => r.blob());
                const file = new File([blob], 'campaign-image.png', { type: 'image/png' });
                await navigator.share({
                    files: [file],
                    title: campaign.name
                });
            } catch (err) {
                console.error('Share failed:', err);
            }
        }
    };

    const handleCopy = async () => {
        if (generatedImage) {
            try {
                const blob = await fetch(generatedImage).then(r => r.blob());
                await navigator.clipboard.write([
                    new ClipboardItem({ 'image/png': blob })
                ]);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
            } catch (err) {
                console.error('Copy failed:', err);
            }
        }
    };

    const { theme, isDark } = useTheme();

    return (
        <div className={`flex flex-col flex-1 items-center justify-center p-4 sm:p-8 relative`}>
            {/* Background Decorations */}
            <div className={`absolute top-20 right-20 w-72 h-72 ${isDark ? 'bg-emerald-500/10' : 'bg-emerald-100'} rounded-full blur-3xl opacity-60`}></div>
            <div className={`absolute bottom-20 left-20 w-96 h-96 ${isDark ? 'bg-amber-500/10' : 'bg-amber-100'} rounded-full blur-3xl opacity-40`}></div>

            <div className={`w-full max-w-xl ${theme.bgSecondary} rounded-3xl shadow-2xl border ${theme.border} p-6 sm:p-10 relative z-10 animate-in fade-in zoom-in duration-500`}>
                <div className="space-y-8">
                    <div className="text-center">
                        <div className={`w-16 h-16 ${isDark ? 'bg-emerald-500/10' : 'bg-emerald-50'} text-emerald-500 rounded-2xl flex items-center justify-center mx-auto mb-4 border ${isDark ? 'border-emerald-500/20' : 'border-emerald-100'}`}>
                            <Sparkles className="w-8 h-8" />
                        </div>
                        <h2 className={`text-2xl sm:text-3xl font-bold ${theme.text}`}>Your Image is Ready!</h2>
                        <p className={`${theme.textMuted} mt-2`}>Download or share your personalized graphic</p>
                    </div>

                    {/* Preview */}
                    <div className={`p-3 rounded-2xl border ${theme.border} ${isDark ? 'bg-black/40' : 'bg-gray-50'} shadow-inner`}>
                        <div
                            className="relative overflow-hidden rounded-xl bg-white/5"
                            style={{
                                aspectRatio: `${campaign.canvasWidth || 1000} / ${campaign.canvasHeight || 1600}`,
                                maxHeight: '50vh'
                            }}
                        >
                            {isGenerating ? (
                                <div className="absolute inset-0 flex flex-col items-center justify-center">
                                    <div className="w-16 h-16 border-4 border-gray-200 border-t-amber-500 rounded-full animate-spin mb-6"></div>
                                    <p className={`${theme.text} font-bold animate-pulse`}>Crafting your visual...</p>
                                </div>
                            ) : generatedImage ? (
                                <img
                                    src={generatedImage}
                                    alt="Generated"
                                    className="w-full h-full object-contain animate-in fade-in duration-700"
                                />
                            ) : (
                                <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400 p-6 text-center">
                                    <p className="mb-4">We encountered a small hiccup generating your image.</p>
                                    <button
                                        onClick={onRestart}
                                        className={`px-6 py-2 rounded-xl ${theme.button} font-bold shadow-lg`}
                                    >
                                        Try Again
                                    </button>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Action buttons */}
                    <div className="space-y-4">
                        {/* Blocked Message */}
                        {isBlocked && (
                            <div className={`p-4 rounded-2xl ${isDark ? 'bg-red-500/10 border-red-500/20' : 'bg-red-50 border-red-100'} border text-center`}>
                                <p className="text-red-500 font-semibold text-sm">
                                    {isExpired
                                        ? '⏰ This campaign has expired'
                                        : `📊 Download limit reached (${campaign.downloadLimit}/${campaign.downloadLimit})`}
                                </p>
                                <p className={`text-xs ${theme.textMuted} mt-1`}>
                                    {isExpired
                                        ? 'Free campaigns expire after 30 days.'
                                        : 'This campaign has reached its download limit. Please contact the campaign owner.'}
                                </p>
                            </div>
                        )}

                        <div className="flex flex-col sm:flex-row gap-3">
                            <button
                                onClick={handleDownload}
                                disabled={isGenerating || !generatedImage || isBlocked}
                                className={`flex-[2] py-5 rounded-2xl ${isBlocked ? 'bg-gray-300 dark:bg-gray-700 cursor-not-allowed' : `${theme.button} ${theme.buttonHover} hover:shadow-2xl hover:-translate-y-0.5 active:translate-y-0`} font-bold shadow-xl transition-all flex items-center justify-center gap-3 disabled:opacity-50`}
                            >
                                <Download className="w-6 h-6" />
                                {isBlocked ? 'Download Unavailable' : 'Download PNG'}
                            </button>
                            <div className="flex gap-3 flex-1">
                                <button
                                    onClick={handleShare}
                                    disabled={isGenerating || !generatedImage}
                                    className={`flex-1 py-5 rounded-2xl border-2 ${theme.border} ${theme.text} font-bold ${theme.buttonSecondary} ${theme.buttonSecondaryHover} transition-all flex items-center justify-center disabled:opacity-50`}
                                    title="Share"
                                >
                                    <Share2 className="w-6 h-6" />
                                </button>
                                <button
                                    onClick={handleCopy}
                                    disabled={isGenerating || !generatedImage}
                                    className={`flex-1 py-5 rounded-2xl border-2 transition-all disabled:opacity-50 flex items-center justify-center ${copied
                                        ? 'border-emerald-500 bg-emerald-500/10 text-emerald-500 shadow-lg shadow-emerald-500/10'
                                        : `${theme.border} ${theme.text} ${theme.buttonSecondary} ${theme.buttonSecondaryHover}`
                                        }`}
                                    title="Copy to Clipboard"
                                >
                                    {copied ? <Check className="w-6 h-6" /> : <Copy className="w-6 h-6" />}
                                </button>
                            </div>
                        </div>
                        <button
                            onClick={onRestart}
                            className={`w-full py-4 rounded-xl ${theme.textMuted} font-bold hover:${theme.text} transition-all flex items-center justify-center gap-2`}
                        >
                            <Sparkles className="w-4 h-4" />
                            Create Another One
                        </button>
                    </div>
                </div>
            </div>
        </div>
    );
}

function PublicPageContent() {
    const params = useParams();
    const id = params.id as string;
    const searchParams = useSearchParams();
    const [campaign, setCampaign] = useState<Campaign | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [formValues, setFormValues] = useState<Record<string, string>>({});
    const [elements, setElements] = useState<CampaignElement[]>([]);
    const [showForm, setShowForm] = useState(true);
    const [showPreview, setShowPreview] = useState(false);
    const [generatedImage, setGeneratedImage] = useState<string | null>(null);
    const [isGenerating, setIsGenerating] = useState(false);
    const canvasRef = useRef<FabricCanvasHandle>(null);
    const canvasContainerRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        const fetchCampaign = async () => {
            if (!id) {
                setError("No campaign ID provided.");
                setLoading(false);
                return;
            }
            try {
                // First try direct ID lookup
                const docRef = doc(db, "campaigns", id);
                const docSnap = await getDoc(docRef);

                if (docSnap.exists()) {
                    const data = docSnap.data() as Campaign;
                    if (data.visibility === 'private') {
                        setError("This campaign is private.");
                    } else {
                        setCampaign({ ...data, id: docSnap.id });

                        // Increment view count (non-blocking - don't wait)
                        updateDoc(docRef, { views: increment(1) })
                            .catch(err => console.log("Could not increment views:", err));
                    }
                } else {
                    // If not found by ID, try searching by customSlug.
                    // The visibility filter is required by firestore.rules for public queries.
                    const q = query(
                        collection(db, "campaigns"),
                        where("customSlug", "==", id),
                        where("visibility", "in", ["public", "link"])
                    );
                    const querySnapshot = await getDocs(q);

                    if (!querySnapshot.empty) {
                        const docSnap = querySnapshot.docs[0];
                        const data = docSnap.data() as Campaign;

                        if (data.visibility === 'private') {
                            setError("This campaign is private.");
                        } else {
                            setCampaign({ ...data, id: docSnap.id });

                            // Increment view count
                            updateDoc(docSnap.ref, { views: increment(1) })
                                .catch(err => console.log("Could not increment views:", err));
                        }
                    } else {
                        setError("Campaign not found.");
                    }
                }
            } catch (err) {
                console.error("Error fetching campaign:", err);
                // firestore.rules hides private campaigns from everyone but their owner
                const code = (err as { code?: string })?.code;
                setError(code === 'permission-denied' ? "This campaign is private." : "Failed to load campaign.");
            } finally {
                setLoading(false);
            }
        };

        if (id) {
            fetchCampaign();
        }
    }, [id]);

    useEffect(() => {
        if (campaign) {
            // Prefill from the URL: ?field_<name>=value (API/bulk links) or ?<name>=value (short form).
            const prefillFor = (el: CampaignElement): string | null => {
                if (!el.fieldName) return null;
                const raw = searchParams.get(`field_${el.fieldName}`) ?? searchParams.get(el.fieldName);
                if (raw === null) return null;
                // Image fields only accept remote http(s) URLs.
                if (el.type === 'image') return /^https?:\/\//i.test(raw) ? raw : null;
                return raw;
            };

            const initialValues: Record<string, string> = {};
            const initialElements = campaign.elements.map(el => {
                if (!el.fieldName) return el;
                const prefill = prefillFor(el);
                if (prefill === null) {
                    initialValues[el.fieldName] = el.value || el.src || '';
                    return el;
                }
                initialValues[el.fieldName] = prefill;
                return el.type === 'image' ? { ...el, src: prefill } : { ...el, value: prefill };
            });
            setFormValues(initialValues);
            setElements(initialElements);
        }
    }, [campaign, searchParams]);

    const handleInputChange = (fieldName: string, value: string) => {
        setFormValues(prev => ({ ...prev, [fieldName]: value }));
        setElements(prev => prev.map(el => {
            if (el.fieldName === fieldName) {
                if (el.type === 'text' || el.type === 'number') {
                    return { ...el, value };
                } else if (el.type === 'image') {
                    return { ...el, src: value };
                }
            }
            return el;
        }));
    };

    const handleImageUpload = async (fieldName: string, file: File) => {
        try {
            // Upload to storage for persistent URL
            const result = await uploadToStorage(file, '/public-uploads/');
            handleInputChange(fieldName, result.url);
        } catch (err) {
            console.error('Image upload failed:', err);
            // Fallback to blob URL if upload fails (will show warning but still work locally)
            const url = URL.createObjectURL(file);
            handleInputChange(fieldName, url);
        }
    };

    // Capture canvas function - optimized for speed and mobile
    const captureCanvas = useCallback(() => {
        // Use the canvas ref's getDataUrl method (most reliable)
        if (canvasRef.current) {
            try {
                const dataUrl = canvasRef.current.getDataUrl();
                if (dataUrl && dataUrl.length > 5000) {
                    return dataUrl;
                }
            } catch (err) {
                console.log('Fabric ref getDataUrl failed:', err);
            }

            // Try direct canvas access
            try {
                const fabricCanvas = canvasRef.current.getCanvas();
                if (fabricCanvas && fabricCanvas.toDataURL) {
                    const dataUrl = fabricCanvas.toDataURL({ format: 'png', quality: 1, multiplier: 1 });
                    if (dataUrl && dataUrl.length > 5000) {
                        return dataUrl;
                    }
                }
            } catch (err) {
                console.log('Fabric getCanvas failed:', err);
            }
        }

        // Last resort - DOM query
        const canvasContainer = canvasContainerRef.current;
        if (!canvasContainer) {
            return null;
        }

        const canvasElement = canvasContainer.querySelector('canvas') as HTMLCanvasElement;
        if (!canvasElement) {
            return null;
        }

        try {
            const dataUrl = canvasElement.toDataURL('image/png');
            if (dataUrl && dataUrl.length > 5000) {
                return dataUrl;
            }
        } catch (err) {
            console.error('Canvas capture error:', err);
        }
        return null;
    }, []);

    const handleFormComplete = useCallback(() => {
        setShowForm(false);
        setShowPreview(true);
        setIsGenerating(true);

        // Longer delays for reliable canvas rendering on all devices
        const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent) || window.innerWidth < 768;
        const baseDelay = isMobile ? 600 : 300;
        const initialDelay = isMobile ? 2000 : 1000; // Longer initial delay for canvas to fully render

        // Wait for canvas images to be ready before attempting capture
        let readyAttempts = 0;
        const maxReadyAttempts = 50; // Up to 15 seconds of waiting for images

        const waitForReady = () => {
            readyAttempts++;
            const isReady = canvasRef.current?.isReady?.() ?? true;
            console.log('[PublicPage] waitForReady attempt', readyAttempts, 'isReady:', isReady);

            if (isReady || readyAttempts >= maxReadyAttempts) {
                // Canvas is ready, start capture attempts
                console.log('[PublicPage] Starting capture, isReady:', isReady, 'attempts:', readyAttempts);
                startCapture();
            } else {
                // Still loading images, wait and check again
                setTimeout(waitForReady, 300);
            }
        };

        const startCapture = () => {
            // Wait for elements to update and canvas to render
            let attempts = 0;
            const maxAttempts = isMobile ? 40 : 25;

            const tryCapture = () => {
                attempts++;
                const image = captureCanvas();

                if (image) {
                    setGeneratedImage(image);
                    setIsGenerating(false);
                } else if (attempts < maxAttempts) {
                    setTimeout(tryCapture, baseDelay);
                } else {
                    console.error('Failed to capture canvas after max attempts');
                    setIsGenerating(false);
                }
            };

            // Small delay to ensure final render
            setTimeout(async () => {
                // Ensure fonts are loaded before capturing
                if (typeof document !== 'undefined' && 'fonts' in document) {
                    try {
                        await (document as any).fonts.ready;
                    } catch (e) {
                        console.log('Font loading wait failed:', e);
                    }
                }
                tryCapture();
            }, 500);
        };

        // Initial delay to allow canvas to render with updated elements
        setTimeout(() => {
            waitForReady();
        }, initialDelay);
    }, [captureCanvas]);

    const handleRestart = () => {
        if (campaign) {
            const initialValues: Record<string, string> = {};
            campaign.elements.forEach(el => {
                if (el.fieldName) {
                    initialValues[el.fieldName] = el.value || el.src || '';
                }
            });
            setFormValues(initialValues);
            setElements(campaign.elements);
        }
        setGeneratedImage(null);
        setShowPreview(false);
        setShowForm(true);
    };

    const { theme, isDark } = useTheme();

    // Loading state
    if (loading) {
        return (
            <div className={`min-h-screen ${theme.bg} flex flex-col`}>
                <MinimalHeader />
                <div className="flex-1 flex items-center justify-center">
                    <div className="text-center">
                        <div className="w-16 h-16 border-4 border-gray-200 border-t-amber-500 rounded-full animate-spin mx-auto mb-6"></div>
                        <p className={`${theme.textMuted} font-medium`}>Loading campaign...</p>
                    </div>
                </div>
                <MinimalFooter />
            </div>
        );
    }

    // Error state
    if (error) {
        return (
            <div className={`min-h-screen ${theme.bg} flex flex-col`}>
                <MinimalHeader />
                <div className="flex-1 flex items-center justify-center p-4 relative">
                    <div className={`absolute top-20 left-20 w-72 h-72 ${isDark ? 'bg-red-500/10' : 'bg-red-100'} rounded-full blur-3xl opacity-60`}></div>
                    <div className={`relative ${theme.cardSolid} rounded-3xl shadow-xl p-10 text-center max-w-md border ${theme.border}`}>
                        <div className="w-16 h-16 rounded-2xl bg-red-100 dark:bg-red-500/20 flex items-center justify-center mx-auto mb-6">
                            <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                        </div>
                        <h2 className={`text-2xl font-bold ${theme.text} mb-3`}>Oops!</h2>
                        <p className={theme.textMuted}>{error}</p>
                    </div>
                </div>
                <MinimalFooter />
            </div>
        );
    }

    if (!campaign) return null;

    const fields = campaign.elements.filter(el => el.fieldName).reduce((acc, el) => {
        if (!acc.find(f => f.fieldName === el.fieldName)) {
            acc.push(el);
        }
        return acc;
    }, [] as CampaignElement[]);

    return (
        <div className={`min-h-screen ${theme.bg} flex flex-col`}>
            <MinimalHeader />

            {/* Canvas - positioned off-screen but fully rendered for Fabric.js */}
            <div
                style={{
                    position: 'absolute',
                    left: '-9999px',
                    top: '-9999px',
                    visibility: 'hidden',
                    pointerEvents: 'none'
                }}
            >
                <div
                    ref={canvasContainerRef}
                    style={{
                        width: Number(campaign.canvasWidth) || 1000,
                        height: Number(campaign.canvasHeight) || 1600
                    }}
                >
                    <FabricCanvas
                        ref={canvasRef}
                        baseImageUrl={campaign.baseImageUrl}
                        initialElements={elements}
                        readOnly={true}
                        canvasWidth={Number(campaign.canvasWidth) || 1000}
                        canvasHeight={Number(campaign.canvasHeight) || 1600}
                        onSave={() => { }}
                        onExport={() => { }}
                    />
                </div>
            </div>

            <main className="flex-1 flex flex-col">
                {generatedImage || showPreview ? (
                    <PreviewModal
                        campaign={campaign}
                        generatedImage={generatedImage}
                        isGenerating={isGenerating}
                        onRestart={handleRestart}
                    />
                ) : (
                    <StepFormModal
                        fields={fields}
                        formValues={formValues}
                        onInputChange={handleInputChange}
                        onImageUpload={handleImageUpload}
                        onComplete={handleFormComplete}
                        campaignName={campaign.name || 'Campaign'}
                        campaignDescription={campaign.description}
                    />
                )}
            </main>

            <MinimalFooter />
        </div>
    );
}

function LoadingFallback() {
    const { isDark } = useTheme();
    return (
        <div className={`min-h-screen ${isDark ? 'bg-[#0A0A0B]' : 'bg-[#FAFBFC]'} flex items-center justify-center`}>
            <div className={`w-16 h-16 border-4 ${isDark ? 'border-white/5' : 'border-gray-200'} border-t-amber-500 rounded-full animate-spin`}></div>
        </div>
    );
}

export default function CampaignPublicPage() {
    return (
        <React.Suspense fallback={<LoadingFallback />}>
            <PublicPageContent />
        </React.Suspense>
    );
}
