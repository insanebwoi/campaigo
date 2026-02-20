import React, { useState, useRef, useEffect } from "react";
import { Campaign, CampaignElement } from "@/types";
import { uploadToStorage } from "@/lib/storage";
import { validateImage, formatBytes, IMAGE_CONFIG } from "@/lib/imageHandler";
import { X, Upload, CheckCircle, XCircle, Crop as CropIcon, AlertCircle } from "lucide-react";
import toast from "react-hot-toast";
import Cropper from 'react-easy-crop';
import { getCroppedImg } from '@/lib/cropImage';
import { useTheme } from "@/context/ThemeContext";
import StandardModal from "../common/StandardModal";

interface CampaignInputModalProps {
    isOpen: boolean;
    onClose: () => void;
    campaign: Campaign;
    onGenerate: (updatedElements: CampaignElement[]) => void;
}

export default function CampaignInputModal({ isOpen, onClose, campaign, onGenerate }: CampaignInputModalProps) {
    const [elements, setElements] = useState<CampaignElement[]>(JSON.parse(JSON.stringify(campaign.elements)));
    const [uploading, setUploading] = useState<{ [key: string]: boolean }>({});
    const fileInputRefs = useRef<{ [key: string]: HTMLInputElement | null }>({});

    // Crop State
    const [isCropping, setIsCropping] = useState(false);
    const [currentImageId, setCurrentImageId] = useState<string | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [crop, setCrop] = useState({ x: 0, y: 0 });
    const [zoom, setZoom] = useState(1);
    const [croppedAreaPixels, setCroppedAreaPixels] = useState(null);

    useEffect(() => {
        return () => {
            if (imagePreview && !imagePreview.startsWith('http')) {
                URL.revokeObjectURL(imagePreview);
            }
        };
    }, [imagePreview]);

    if (!isOpen) return null;

    const handleTextChange = (id: string, value: string) => {
        setElements((prev) =>
            prev.map((el) => (el.id === id ? { ...el, value } : el))
        );
    };

    const [currentFile, setCurrentFile] = useState<File | null>(null);
    const [uploadStatus, setUploadStatus] = useState<string | null>(null);

    const handleFileSelect = (id: string, file: File) => {
        // Validate file size upfront
        const validation = validateImage(file);
        if (!validation.valid && validation.error?.type === 'size_exceeded') {
            toast.error(
                `Image too large (${formatBytes(file.size)}). Maximum size is ${formatBytes(IMAGE_CONFIG.MAX_FILE_SIZE)}. The image will be compressed.`,
                { duration: 4000 }
            );
        } else if (!validation.valid) {
            toast.error(validation.error?.message || 'Invalid image file');
            return;
        }

        setCurrentImageId(id);
        setCurrentFile(file);
        if (imagePreview && !imagePreview.startsWith('http')) {
            URL.revokeObjectURL(imagePreview);
        }
        setImagePreview(URL.createObjectURL(file));
        setIsCropping(true);
    };

    const onCropComplete = (croppedArea: any, croppedAreaPixels: any) => {
        setCroppedAreaPixels(croppedAreaPixels);
    };

    const handleCropSave = async () => {
        if (!currentImageId || !imagePreview || !croppedAreaPixels) return;

        const currentElement = elements.find(el => el.id === currentImageId);
        const cropShape = currentElement?.cropShape || 'rectangle';
        const borderRadius = currentElement?.borderRadius || 0;

        try {
            const croppedBlob = await getCroppedImg(
                imagePreview,
                croppedAreaPixels,
                cropShape,
                borderRadius
            );

            // Always use PNG to preserve transparency
            const fileType = 'image/png';
            const fileExt = 'png';

            const croppedFile = new File([croppedBlob], `cropped-${Date.now()}.${fileExt}`, { type: fileType });

            // Upload
            await handleImageUpload(currentImageId, croppedFile);

            setIsCropping(false);
            setCurrentImageId(null);
            setImagePreview(null);
        } catch (e) {
            console.error(e);
            toast.error("Failed to crop image");
        }
    };

    const handleImageUpload = async (id: string, file: File) => {
        setUploading((prev) => ({ ...prev, [id]: true }));
        setUploadStatus('Uploading...');

        try {
            const path = `/campaign-uploads/${campaign.id}/${Date.now()}-${file.name}`;

            // Always upload to storage for persistent URLs
            const result = await uploadToStorage(file, path);

            setElements((prev) =>
                prev.map((el) => (el.id === id ? { ...el, src: result.url } : el))
            );

            toast.success("Image uploaded!");
        } catch (error: any) {
            console.error("Image upload error:", error);
            toast.error(error.message || 'Failed to upload image.');
        } finally {
            setUploading((prev) => ({ ...prev, [id]: false }));
            setUploadStatus(null);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onGenerate(elements);
        onClose();
    };

    const editableElements = elements.filter(el => el.type === 'text' || el.type === 'number' || el.type === 'image');

    const { theme, isDark } = useTheme();

    return (
        <StandardModal
            isOpen={isOpen}
            onClose={onClose}
            title="Customize Campaign"
        >
            <div className="relative">
                {isCropping && imagePreview ? (
                    <div className="absolute inset-0 z-20 bg-black flex flex-col rounded-xl overflow-hidden min-h-[400px]">
                        <div className="flex-1 relative">
                            <Cropper
                                image={imagePreview}
                                crop={crop}
                                zoom={zoom}
                                aspect={
                                    (() => {
                                        const el = elements.find(e => e.id === currentImageId);
                                        return (el && el.width && el.height) ? el.width / el.height : undefined;
                                    })()
                                }
                                onCropChange={setCrop}
                                onCropComplete={onCropComplete}
                                onZoomChange={setZoom}
                            />
                        </div>
                        <div className={`p-4 ${theme.cardSolid} border-t ${theme.border} flex justify-end gap-2`}>
                            <button
                                onClick={() => setIsCropping(false)}
                                className={`px-4 py-2 ${theme.buttonSecondary} border ${theme.border} ${theme.text} rounded-lg`}
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleCropSave}
                                className={`px-4 py-2 ${theme.button} ${theme.buttonHover} rounded-lg`}
                            >
                                Apply & Upload
                            </button>
                        </div>
                    </div>
                ) : null}

                <form onSubmit={handleSubmit} className="space-y-6">
                    {editableElements.length === 0 ? (
                        <p className={`${theme.textMuted} text-center py-8`}>No editable fields in this campaign.</p>
                    ) : (
                        editableElements.map((el, index) => (
                            <div key={el.id} className="space-y-2">
                                <label className={`block text-sm font-medium ${theme.text}`}>
                                    {el.fieldName || (el.type === 'image' ? `Image ${index + 1}` : `Field ${index + 1} (${el.type})`)}
                                </label>

                                {el.type === 'image' ? (
                                    <div className="flex items-center gap-4">
                                        <div
                                            className={`w-20 h-20 border ${theme.border} ${theme.card} flex items-center justify-center cursor-pointer hover:${theme.cardHover} transition rounded-xl overflow-hidden`}
                                            onClick={() => fileInputRefs.current[el.id]?.click()}
                                        >
                                            {el.src ? (
                                                <img
                                                    src={el.src}
                                                    alt="Preview"
                                                    className="w-full h-full object-cover"
                                                    style={{
                                                        borderRadius: el.borderRadius ? `${el.borderRadius}%` : undefined,
                                                        clipPath: el.cropShape === 'circle'
                                                            ? 'circle(50% at 50% 50%)'
                                                            : el.cropShape === 'star'
                                                                ? 'polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%)'
                                                                : undefined
                                                    }}
                                                />
                                            ) : (
                                                <Upload className={`w-6 h-6 ${theme.textMuted}`} />
                                            )}
                                        </div>
                                        <div className="flex-1">
                                            <button
                                                type="button"
                                                onClick={() => fileInputRefs.current[el.id]?.click()}
                                                className={`text-sm ${isDark ? 'text-amber-400' : 'text-amber-600'} hover:underline font-medium`}
                                                disabled={uploading[el.id]}
                                            >
                                                {uploading[el.id]
                                                    ? (uploadStatus || "Processing...")
                                                    : "Change Image"
                                                }
                                            </button>
                                            <input
                                                type="file"
                                                ref={(ref) => { fileInputRefs.current[el.id] = ref; }}
                                                className="hidden"
                                                accept="image/*"
                                                onChange={(e) => {
                                                    const file = e.target.files?.[0];
                                                    if (file) handleFileSelect(el.id, file);
                                                }}
                                            />
                                            <p className={`text-xs ${theme.textMuted} mt-1`}>
                                                JPG, PNG • Max {formatBytes(IMAGE_CONFIG.MAX_FILE_SIZE)}
                                            </p>
                                            {uploading[el.id] && uploadStatus && (
                                                <p className={`text-xs ${isDark ? 'text-amber-400' : 'text-amber-600'} mt-1 animate-pulse`}>
                                                    {uploadStatus}
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                ) : (
                                    <input
                                        type={el.type === 'number' ? 'number' : 'text'}
                                        value={el.value || ''}
                                        onChange={(e) => handleTextChange(el.id, e.target.value)}
                                        className={`w-full border ${theme.border} ${theme.input} rounded-xl px-4 py-2.5 ${theme.inputFocus} outline-none transition`}
                                        placeholder={`Enter ${el.type}...`}
                                    />
                                )}
                            </div>
                        ))
                    )}

                    <div className="pt-4 border-t border-gray-100 dark:border-gray-800">
                        <button
                            type="submit"
                            className={`w-full ${theme.button} ${theme.buttonHover} font-bold py-3.5 rounded-xl transition shadow-lg flex items-center justify-center gap-2`}
                        >
                            <CheckCircle className="w-5 h-5" />
                            Generate Image
                        </button>
                    </div>
                </form>
            </div>
        </StandardModal>
    );
}
