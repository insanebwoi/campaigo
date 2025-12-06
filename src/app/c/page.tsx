"use client";

import React, { useEffect, useState, useRef, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import { doc, getDoc, updateDoc, increment } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { Campaign, CampaignElement } from '@/types';
import dynamic from 'next/dynamic';
import { FabricCanvasHandle } from '@/components/builder/FabricCanvas';
import { Download, Share2, Copy, ArrowRight, ArrowLeft, Check, Image, Type, Hash, Sparkles, Crop, X } from 'lucide-react';
import ReactCrop, { type Crop as CropType, type PixelCrop, centerCrop, makeAspectCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { getCroppedImg } from '@/lib/cropImage';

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
            const croppedUrl = URL.createObjectURL(croppedBlob);
            onCropComplete(croppedUrl);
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

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-[100] p-4">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-xl overflow-hidden">
                {/* Header */}
                <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-purple-100 rounded-xl flex items-center justify-center">
                            <Crop className="w-5 h-5 text-purple-600" />
                        </div>
                        <div>
                            <h3 className="font-semibold text-[#1A1D26]">Crop Image</h3>
                            <p className="text-xs text-[#6B7280]">Aspect ratio: {formatAspectRatio()}</p>
                        </div>
                    </div>
                    <button onClick={onCancel} className="p-2 hover:bg-gray-100 rounded-xl transition-colors">
                        <X className="w-5 h-5 text-[#6B7280]" />
                    </button>
                </div>

                {/* Crop Area */}
                <div className="p-6 bg-gray-50">
                    <div className="max-h-[400px] overflow-auto flex items-center justify-center">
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
                                className="max-w-full max-h-[350px] object-contain"
                                crossOrigin="anonymous"
                            />
                        </ReactCrop>
                    </div>
                </div>

                {/* Actions */}
                <div className="px-6 py-4 border-t border-gray-100 flex gap-3">
                    <button
                        onClick={onCancel}
                        className="flex-1 py-3 rounded-xl border-2 border-gray-100 text-[#6B7280] font-medium hover:bg-gray-50 transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleCropSave}
                        className="flex-1 py-3 rounded-xl bg-[#1A1D26] text-white font-semibold hover:bg-[#2A2D36] transition-colors"
                    >
                        Apply Crop
                    </button>
                </div>
            </div>
        </div>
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

            // Open crop modal
            setPendingImageSrc(imageUrl);
            setPendingFieldName(currentField.fieldName);
            setShowCropModal(true);
        }
    };

    const handleCropComplete = (croppedUrl: string) => {
        if (pendingFieldName) {
            onInputChange(pendingFieldName, croppedUrl);
        }
        setShowCropModal(false);
        setPendingImageSrc(null);
        setPendingFieldName(null);
    };

    const handleCropCancel = () => {
        // Use original image without cropping
        if (pendingFieldName && pendingImageSrc) {
            onInputChange(pendingFieldName, pendingImageSrc);
        }
        setShowCropModal(false);
        setPendingImageSrc(null);
        setPendingFieldName(null);
    };

    const isCurrentValueEmpty = !formValues[currentField?.fieldName || ''];

    const getFieldIcon = (type: string) => {
        switch (type) {
            case 'image': return <Image className="w-5 h-5" />;
            case 'number': return <Hash className="w-5 h-5" />;
            default: return <Type className="w-5 h-5" />;
        }
    };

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

            <div className="fixed inset-0 bg-[#FAFBFC] flex items-center justify-center z-50 p-4">
                {/* Background Decorations */}
                <div className="absolute top-20 left-20 w-72 h-72 bg-gradient-to-br from-amber-100 to-yellow-50 rounded-full blur-3xl opacity-60"></div>
                <div className="absolute bottom-20 right-20 w-96 h-96 bg-gradient-to-br from-blue-50 to-indigo-100 rounded-full blur-3xl opacity-40"></div>

                <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-gray-100">
                    {/* Header */}
                    <div className="px-8 pt-8 pb-6">
                        <div className="flex items-center gap-3 mb-4">
                            <div className="w-12 h-12 bg-[#1A1D26] rounded-xl flex items-center justify-center">
                                <Sparkles className="w-6 h-6 text-amber-400" />
                            </div>
                            <div>
                                <h2 className="text-xl font-bold text-[#1A1D26]">{campaignName}</h2>
                                {campaignDescription && (
                                    <p className="text-sm text-[#6B7280]">{campaignDescription}</p>
                                )}
                            </div>
                        </div>
                    </div>

                    {/* Progress bar */}
                    <div className="px-8 pb-4">
                        <div className="flex justify-between text-xs text-[#6B7280] mb-2">
                            <span className="font-medium">Step {currentStep + 1} of {fields.length}</span>
                            <span>{Math.round(progress)}% complete</span>
                        </div>
                        <div className="w-full h-2 bg-gray-100 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-[#1A1D26] rounded-full transition-all duration-300 ease-out"
                                style={{ width: `${progress}%` }}
                            />
                        </div>

                        {/* Step indicators */}
                        <div className="flex items-center justify-center gap-2 mt-4">
                            {fields.map((_, index) => (
                                <div
                                    key={index}
                                    className={`w-2 h-2 rounded-full transition-all duration-300 ${index < currentStep ? 'bg-amber-400' :
                                        index === currentStep ? 'bg-[#1A1D26] w-6' :
                                            'bg-gray-200'
                                        }`}
                                />
                            ))}
                        </div>
                    </div>

                    {/* Form field */}
                    <div className={`px-8 py-8 min-h-[280px] flex flex-col transition-all duration-150 ${isAnimating ? 'opacity-0 translate-x-4' : 'opacity-100 translate-x-0'}`}>
                        {currentField && (
                            <>
                                <div className="flex items-center gap-3 mb-6">
                                    <div className="w-10 h-10 bg-gray-100 rounded-xl flex items-center justify-center text-[#6B7280]">
                                        {getFieldIcon(currentField.type)}
                                    </div>
                                    <div>
                                        <label className="block text-lg font-semibold text-[#1A1D26]">
                                            {currentField.fieldName}
                                        </label>
                                        <span className="text-sm text-[#9CA3AF] capitalize">{currentField.type} field</span>
                                    </div>
                                </div>

                                {(currentField.type === 'text' || currentField.type === 'number') && (
                                    <input
                                        type={currentField.type === 'number' ? 'number' : 'text'}
                                        value={formValues[currentField.fieldName!] || ''}
                                        onChange={(e) => onInputChange(currentField.fieldName!, e.target.value)}
                                        className="w-full border-2 border-gray-100 rounded-xl px-5 py-4 text-lg focus:border-[#1A1D26] focus:ring-0 outline-none transition-all bg-gray-50 focus:bg-white"
                                        placeholder={`Enter your ${currentField.fieldName?.toLowerCase()}`}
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
                                            <div className="relative group">
                                                <img
                                                    src={formValues[currentField.fieldName!]}
                                                    alt="Preview"
                                                    className={`w-40 h-40 object-cover shadow-lg border-4 border-white ${currentField.cropShape === 'circle' ? 'rounded-full' :
                                                        currentField.borderRadius ? `rounded-[${currentField.borderRadius}%]` : 'rounded-2xl'
                                                        }`}
                                                    style={currentField.borderRadius && currentField.cropShape !== 'circle' ? {
                                                        borderRadius: `${currentField.borderRadius}%`
                                                    } : undefined}
                                                />
                                                <button
                                                    onClick={() => fileInputRef.current?.click()}
                                                    className="absolute inset-0 bg-[#1A1D26]/70 rounded-2xl opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center"
                                                >
                                                    <span className="text-white font-medium">Change Photo</span>
                                                </button>
                                            </div>
                                        ) : (
                                            <button
                                                onClick={() => fileInputRef.current?.click()}
                                                className="w-full border-2 border-dashed border-gray-200 rounded-2xl p-10 hover:border-[#1A1D26] hover:bg-gray-50 transition-all flex flex-col items-center gap-4"
                                            >
                                                <div className="w-16 h-16 rounded-2xl bg-gray-100 flex items-center justify-center">
                                                    <Image className="w-8 h-8 text-[#6B7280]" />
                                                </div>
                                                <div className="text-center">
                                                    <span className="block text-[#1A1D26] font-semibold mb-1">Upload Photo</span>
                                                    <span className="text-sm text-[#9CA3AF]">Click to select an image</span>
                                                </div>
                                            </button>
                                        )}
                                    </div>
                                )}
                            </>
                        )}
                    </div>

                    {/* Navigation buttons */}
                    <div className="px-8 pb-8 flex gap-3">
                        {currentStep > 0 && (
                            <button
                                onClick={handleBack}
                                className="flex-1 py-4 rounded-xl border-2 border-gray-100 text-[#1A1D26] font-semibold hover:bg-gray-50 transition-all flex items-center justify-center gap-2"
                            >
                                <ArrowLeft className="w-5 h-5" />
                                Back
                            </button>
                        )}
                        <button
                            onClick={handleNext}
                            disabled={isCurrentValueEmpty && currentField?.type !== 'image'}
                            className={`flex-1 py-4 rounded-xl font-semibold transition-all flex items-center justify-center gap-2 ${isCurrentValueEmpty && currentField?.type !== 'image'
                                ? 'bg-gray-100 text-[#9CA3AF] cursor-not-allowed'
                                : 'bg-[#1A1D26] text-white hover:bg-[#2A2D36] shadow-lg hover:shadow-xl'
                                }`}
                        >
                            {isLastStep ? (
                                <>
                                    Generate Image
                                    <Sparkles className="w-5 h-5" />
                                </>
                            ) : (
                                <>
                                    Next
                                    <ArrowRight className="w-5 h-5" />
                                </>
                            )}
                        </button>
                    </div>
                </div>
            </div>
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

    const handleDownload = async () => {
        if (generatedImage) {
            const link = document.createElement('a');
            link.download = `${campaign.name || 'campaign'}-image.png`;
            link.href = generatedImage;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            // Increment download count
            try {
                const docRef = doc(db, "campaigns", campaign.id);
                await updateDoc(docRef, {
                    downloads: increment(1)
                });
            } catch (err) {
                console.log("Could not increment downloads:", err);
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

    return (
        <div className="fixed inset-0 bg-[#FAFBFC] flex items-center justify-center z-50 p-4">
            {/* Background Decorations */}
            <div className="absolute top-20 right-20 w-72 h-72 bg-gradient-to-br from-emerald-100 to-green-50 rounded-full blur-3xl opacity-60"></div>
            <div className="absolute bottom-20 left-20 w-96 h-96 bg-gradient-to-br from-amber-50 to-yellow-100 rounded-full blur-3xl opacity-40"></div>

            <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-lg overflow-hidden border border-gray-100">
                {/* Header */}
                <div className="px-8 pt-8 pb-4 flex items-center gap-4">
                    <div className="w-14 h-14 bg-emerald-100 rounded-2xl flex items-center justify-center">
                        <Check className="w-7 h-7 text-emerald-600" />
                    </div>
                    <div>
                        <h2 className="text-xl font-bold text-[#1A1D26]">Your Image is Ready!</h2>
                        <p className="text-sm text-[#6B7280]">Download or share your creation</p>
                    </div>
                </div>

                {/* Preview */}
                <div className="px-8 py-6">
                    <div className="aspect-[4/5] relative bg-gray-50 rounded-2xl overflow-hidden border border-gray-100">
                        {isGenerating ? (
                            <div className="absolute inset-0 flex flex-col items-center justify-center">
                                <div className="w-16 h-16 border-4 border-gray-200 border-t-[#1A1D26] rounded-full animate-spin mb-4"></div>
                                <p className="text-[#6B7280] font-medium">Creating your image...</p>
                            </div>
                        ) : generatedImage ? (
                            <img
                                src={generatedImage}
                                alt="Generated"
                                className="w-full h-full object-contain"
                            />
                        ) : (
                            <div className="absolute inset-0 flex flex-col items-center justify-center text-[#9CA3AF]">
                                <p>Unable to generate image</p>
                                <button onClick={onRestart} className="mt-2 text-[#1A1D26] underline">Try again</button>
                            </div>
                        )}
                    </div>
                </div>

                {/* Action buttons */}
                <div className="px-8 pb-8">
                    <div className="flex gap-3 mb-4">
                        <button
                            onClick={handleDownload}
                            disabled={isGenerating || !generatedImage}
                            className="flex-1 py-4 rounded-xl bg-[#1A1D26] text-white font-semibold hover:bg-[#2A2D36] transition-all flex items-center justify-center gap-2 disabled:opacity-50 shadow-lg"
                        >
                            <Download className="w-5 h-5" />
                            Download
                        </button>
                        <button
                            onClick={handleShare}
                            disabled={isGenerating || !generatedImage}
                            className="py-4 px-5 rounded-xl border-2 border-gray-100 text-[#1A1D26] font-semibold hover:bg-gray-50 transition-all disabled:opacity-50"
                        >
                            <Share2 className="w-5 h-5" />
                        </button>
                        <button
                            onClick={handleCopy}
                            disabled={isGenerating || !generatedImage}
                            className={`py-4 px-5 rounded-xl border-2 transition-all disabled:opacity-50 ${copied
                                ? 'border-emerald-200 bg-emerald-50 text-emerald-600'
                                : 'border-gray-100 text-[#1A1D26] hover:bg-gray-50'
                                }`}
                        >
                            {copied ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
                        </button>
                    </div>
                    <button
                        onClick={onRestart}
                        className="w-full py-3 rounded-xl text-[#6B7280] font-medium hover:bg-gray-50 hover:text-[#1A1D26] transition-all"
                    >
                        Create Another
                    </button>
                </div>
            </div>
        </div>
    );
}

function PublicPageContent() {
    const searchParams = useSearchParams();
    const id = searchParams.get('id');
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
                const docRef = doc(db, "campaigns", id);
                const docSnap = await getDoc(docRef);

                if (docSnap.exists()) {
                    const data = docSnap.data() as Campaign;
                    if (data.visibility === 'private') {
                        setError("This campaign is private.");
                    } else {
                        setCampaign({ ...data, id: docSnap.id });

                        // Increment view count
                        try {
                            await updateDoc(docRef, {
                                views: increment(1)
                            });
                        } catch (viewErr) {
                            console.log("Could not increment views:", viewErr);
                        }
                    }
                } else {
                    setError("Campaign not found.");
                }
            } catch (err) {
                console.error("Error fetching campaign:", err);
                setError("Failed to load campaign.");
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
            const initialValues: Record<string, string> = {};
            campaign.elements.forEach(el => {
                if (el.fieldName) {
                    initialValues[el.fieldName] = el.value || el.src || '';
                }
            });
            setFormValues(initialValues);
            setElements(campaign.elements);
        }
    }, [campaign]);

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

    const handleImageUpload = (fieldName: string, file: File) => {
        const url = URL.createObjectURL(file);
        handleInputChange(fieldName, url);
    };

    // Capture canvas function
    const captureCanvas = useCallback(() => {
        const canvasContainer = canvasContainerRef.current;
        if (!canvasContainer) {
            console.error('Canvas container not found');
            return null;
        }

        const canvasElement = canvasContainer.querySelector('canvas');
        if (!canvasElement) {
            console.error('Canvas element not found in container');
            return null;
        }

        try {
            const dataUrl = canvasElement.toDataURL('image/png');
            // Check if canvas has actual content (not just blank)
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

        // Wait for elements to update and canvas to render
        let attempts = 0;
        const maxAttempts = 20;

        const tryCapture = () => {
            attempts++;
            const image = captureCanvas();

            if (image) {
                setGeneratedImage(image);
                setIsGenerating(false);
            } else if (attempts < maxAttempts) {
                setTimeout(tryCapture, 300);
            } else {
                console.error('Failed to capture canvas after max attempts');
                setIsGenerating(false);
            }
        };

        // Initial delay to allow canvas to render with updated elements
        setTimeout(tryCapture, 800);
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

    // Loading state
    if (loading) {
        return (
            <div className="min-h-screen bg-[#FAFBFC] flex items-center justify-center">
                <div className="text-center">
                    <div className="w-16 h-16 border-4 border-gray-200 border-t-[#1A1D26] rounded-full animate-spin mx-auto mb-6"></div>
                    <p className="text-[#6B7280] font-medium">Loading campaign...</p>
                </div>
            </div>
        );
    }

    // Error state
    if (error) {
        return (
            <div className="min-h-screen bg-[#FAFBFC] flex items-center justify-center p-4">
                <div className="absolute top-20 left-20 w-72 h-72 bg-gradient-to-br from-red-100 to-pink-50 rounded-full blur-3xl opacity-60"></div>
                <div className="relative bg-white rounded-3xl shadow-xl p-10 text-center max-w-md border border-gray-100">
                    <div className="w-16 h-16 rounded-2xl bg-red-100 flex items-center justify-center mx-auto mb-6">
                        <svg className="w-8 h-8 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                    </div>
                    <h2 className="text-2xl font-bold text-[#1A1D26] mb-3">Oops!</h2>
                    <p className="text-[#6B7280]">{error}</p>
                </div>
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

    // No fields - show preview directly
    if (fields.length === 0) {
        return (
            <div className="min-h-screen bg-[#FAFBFC]">
                {/* Off-screen canvas - always rendered */}
                <div
                    ref={canvasContainerRef}
                    className="fixed"
                    style={{ left: '-9999px', top: '0px', pointerEvents: 'none', opacity: 1 }}
                >
                    <FabricCanvas
                        ref={canvasRef}
                        baseImageUrl={campaign.baseImageUrl}
                        initialElements={elements}
                        onSave={() => { }}
                        onExport={() => { }}
                        readOnly={true}
                    />
                </div>
                <PreviewModal
                    campaign={campaign}
                    generatedImage={generatedImage}
                    isGenerating={isGenerating}
                    onRestart={handleRestart}
                />
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-[#FAFBFC]">
            {/* Off-screen canvas - always rendered to allow generation */}
            <div
                ref={canvasContainerRef}
                className="fixed"
                style={{ left: '-9999px', top: '0px', pointerEvents: 'none', opacity: 1 }}
            >
                <FabricCanvas
                    ref={canvasRef}
                    baseImageUrl={campaign.baseImageUrl}
                    initialElements={elements}
                    onSave={() => { }}
                    onExport={() => { }}
                    readOnly={true}
                />
            </div>

            {showForm && (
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

            {showPreview && (
                <PreviewModal
                    campaign={campaign}
                    generatedImage={generatedImage}
                    isGenerating={isGenerating}
                    onRestart={handleRestart}
                />
            )}
        </div>
    );
}

export default function CampaignPublicPage() {
    return (
        <React.Suspense fallback={
            <div className="min-h-screen bg-[#FAFBFC] flex items-center justify-center">
                <div className="w-16 h-16 border-4 border-gray-200 border-t-[#1A1D26] rounded-full animate-spin"></div>
            </div>
        }>
            <PublicPageContent />
        </React.Suspense>
    );
}
