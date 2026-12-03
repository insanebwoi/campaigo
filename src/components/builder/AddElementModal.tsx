"use client";

import React, { useState, useEffect, useRef } from 'react';
import { uploadToStorage } from "@/lib/storage";
import { handleImageWithFallback, validateImage, formatBytes, IMAGE_CONFIG } from "@/lib/imageHandler";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import StandardModal from '../common/StandardModal';
import {
    X, Image as ImageIcon, CheckCircle, XCircle, Upload,
    Type, Bold, Italic, Crop as CropIcon, Sticker as StickerIcon,
    Square, Circle, Star, Save, Trash2
} from 'lucide-react';
import ReactCrop, { type Crop, type PixelCrop } from 'react-image-crop';
import 'react-image-crop/dist/ReactCrop.css';
import { getCroppedImg } from '@/lib/cropImage';
import toast from 'react-hot-toast';
import { db } from "@/lib/firebase";
import { collection, addDoc, query, getDocs, orderBy, serverTimestamp } from "firebase/firestore";

interface AddElementModalProps {
    isOpen: boolean;
    onClose: () => void;
    onAddText: (
        text: string,
        color: string,
        fontSize: number,
        fontFamily: string,
        fontWeight: string,
        fontStyle: string,
        fieldName: string,
        fontUrl?: string,
        gradient?: { enabled: boolean; color1: string; color2: string; angle: number }
    ) => void;
    onAddImage: (url: string, fieldName: string, shape?: { cropShape?: 'rectangle' | 'circle' | 'star'; borderRadius?: number }) => void;
    onAddSticker: (url: string) => void;
    initialTab?: 'text' | 'image' | 'sticker';
    initialValues?: TextInitialValues;
}

export interface TextInitialValues {
    text?: string;
    color?: string;
    fontSize?: number;
    fontFamily?: string;
    fontWeight?: string;
    fontStyle?: string;
    fieldName?: string;
    fontUrl?: string;
    gradient?: { enabled: boolean; color1: string; color2: string; angle: number };
}

interface SavedFont {
    id: string;
    name: string;
    url: string;
    fontFamily: string;
}

const GOOGLE_FONTS = [
    "Roboto", "Open Sans", "Lato", "Montserrat", "Poppins", "Oswald", "Raleway",
    "Source Sans Pro", "Inter", "Noto Sans", "Merriweather", "Libre Baskerville",
    "Playfair Display", "PT Sans", "Rubik", "Work Sans", "Nunito Sans",
    "Merriweather Sans", "Source Serif Pro", "Bitter"
];

export default function AddElementModal({ isOpen, onClose, onAddText, onAddImage, onAddSticker, initialTab = 'text', initialValues }: AddElementModalProps) {
    const [activeTab, setActiveTab] = useState<'text' | 'image' | 'sticker'>(initialTab);
    const { user } = useAuth();
    const { isDark, theme } = useTheme();

    // Common State
    const [fieldName, setFieldName] = useState(initialValues?.fieldName || "");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const [uploadProgress, setUploadProgress] = useState<string | null>(null);

    // Text State
    const [textValue, setTextValue] = useState(initialValues?.text || "");
    const [fontSize, setFontSize] = useState(initialValues?.fontSize || 24);
    const [color, setColor] = useState(initialValues?.color || "#000000");
    const [fontFamily, setFontFamily] = useState(initialValues?.fontFamily || "Roboto");
    const [isBold, setIsBold] = useState(initialValues?.fontWeight === 'bold');
    const [isItalic, setIsItalic] = useState(initialValues?.fontStyle === 'italic');

    // Gradient State
    const [useGradient, setUseGradient] = useState(initialValues?.gradient?.enabled || false);
    const [gradientColor1, setGradientColor1] = useState(initialValues?.gradient?.color1 || "#FF6B6B");
    const [gradientColor2, setGradientColor2] = useState(initialValues?.gradient?.color2 || "#4ECDC4");
    const [gradientAngle, setGradientAngle] = useState(initialValues?.gradient?.angle || 45);

    // Custom Font State
    const [customFontFile, setCustomFontFile] = useState<File | null>(null);
    const [customFontName, setCustomFontName] = useState<string>("");
    const [customFontUrl, setCustomFontUrl] = useState<string>("");
    const [customFontLoaded, setCustomFontLoaded] = useState(false);
    const [savedFonts, setSavedFonts] = useState<SavedFont[]>([]);
    const fontFileInputRef = useRef<HTMLInputElement>(null);

    // Image/Sticker State
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string>('');
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Crop State
    const [isCropping, setIsCropping] = useState(false);
    const [crop, setCrop] = useState<Crop>({ unit: '%', width: 90, height: 90, x: 5, y: 5 });
    const [completedCrop, setCompletedCrop] = useState<PixelCrop | null>(null);
    const [cropShape, setCropShape] = useState<'rectangle' | 'circle' | 'star'>('rectangle');
    const [borderRadius, setBorderRadius] = useState(0);
    const [aspect, setAspect] = useState<number | undefined>(undefined);
    const [zoom, setZoom] = useState(1);
    const imgRef = useRef<HTMLImageElement>(null);
    // Shape baked into the cropped file; passed on so the visitor's photo gets the same shape
    const [appliedShape, setAppliedShape] = useState<{ cropShape: 'rectangle' | 'circle' | 'star'; borderRadius: number } | null>(null);

    useEffect(() => {
        if (isOpen) {
            setActiveTab(initialTab);
        }
    }, [isOpen, initialTab]);

    // Reset or populate state when modal opens or tab changes
    useEffect(() => {
        if (isOpen) {
            if (activeTab === 'image' || activeTab === 'sticker') {
                setIsCropping(false);
                setImageFile(null);
                setImagePreview('');
            }

            if (initialValues) {
                setFieldName(initialValues.fieldName || "");
                setTextValue(initialValues.text || "");
                setFontSize(initialValues.fontSize || 24);
                setColor(initialValues.color || "#000000");
                setFontFamily(initialValues.fontFamily || "Roboto");
                setIsBold(initialValues.fontWeight === 'bold');
                setIsItalic(initialValues.fontStyle === 'italic');
                setUseGradient(initialValues.gradient?.enabled || false);
                if (initialValues.gradient) {
                    setGradientColor1(initialValues.gradient.color1 || "#FF6B6B");
                    setGradientColor2(initialValues.gradient.color2 || "#4ECDC4");
                    setGradientAngle(initialValues.gradient.angle || 45);
                }
                if (initialValues.fontUrl) {
                    setCustomFontUrl(initialValues.fontUrl);
                    setCustomFontName(initialValues.fontFamily || "");
                    setCustomFontLoaded(true);
                }
            } else if (activeTab === 'text') {
                // Only reset if NOT in edit mode
                setFieldName("");
                setTextValue("");
                // keep other defaults
            }
        }
    }, [isOpen, activeTab, initialValues]);

    useEffect(() => {
        const fetchFonts = async () => {
            if (!user?.uid) return;
            try {
                const fontRef = collection(db, "users", user.uid, "fonts");
                const q = query(fontRef, orderBy("createdAt", "desc"));
                const querySnapshot = await getDocs(q);
                const fonts: SavedFont[] = [];
                querySnapshot.forEach((doc) => {
                    fonts.push({ id: doc.id, ...doc.data() } as SavedFont);
                });
                setSavedFonts(fonts);
            } catch (error) {
                console.error("Error fetching fonts:", error);
            }
        };

        if (isOpen) {
            fetchFonts();
        }
    }, [isOpen, user]);

    // Font Loading Logic
    const loadCustomFont = async (name: string, url: string) => {
        try {
            const fontFace = new FontFace(name, `url(${url})`);
            await fontFace.load();
            document.fonts.add(fontFace);
        } catch (err) {
            console.error(`Failed to load font: ${name}`, err);
        }
    };

    useEffect(() => {
        if (GOOGLE_FONTS.includes(fontFamily)) {
            const fontName = fontFamily.replace(/\s+/g, '+');
            const linkId = `google-font-${fontName}`;
            if (!document.getElementById(linkId)) {
                const link = document.createElement('link');
                link.id = linkId;
                link.rel = 'stylesheet';
                link.href = `https://fonts.googleapis.com/css2?family=${fontName}:ital,wght@0,400;0,700;1,400;1,700&display=swap`;
                document.head.appendChild(link);
            }
        }

        const savedFont = savedFonts.find(f => f.name === fontFamily);
        if (savedFont) {
            loadCustomFont(savedFont.name, savedFont.url);
        }
    }, [fontFamily, savedFonts]);

    useEffect(() => {
        if (isOpen && initialValues) {
            setFieldName(initialValues.fieldName || "");
            setTextValue(initialValues.text || "");
            setFontSize(initialValues.fontSize || 24);
            setColor(initialValues.color || "#000000");
            setFontFamily(initialValues.fontFamily || "Roboto");
            setIsBold(initialValues.fontWeight === 'bold');
            setIsItalic(initialValues.fontStyle === 'italic');
            if (initialValues.gradient) {
                setUseGradient(initialValues.gradient.enabled);
                setGradientColor1(initialValues.gradient.color1);
                setGradientColor2(initialValues.gradient.color2);
                setGradientAngle(initialValues.gradient.angle);
            } else {
                setUseGradient(false);
            }
        }
    }, [isOpen, initialValues]);

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        if (file) {
            // Validate file before processing
            const validation = validateImage(file);
            if (!validation.valid && validation.error?.type === 'size_exceeded') {
                toast.error(
                    `Image too large (${formatBytes(file.size)}). Max: ${formatBytes(IMAGE_CONFIG.MAX_FILE_SIZE)}. Image will be compressed.`,
                    { duration: 4000 }
                );
            } else if (!validation.valid) {
                toast.error(validation.error?.message || 'Invalid image file');
                return;
            }

            if (imagePreview && !imagePreview.startsWith('http')) {
                URL.revokeObjectURL(imagePreview);
            }
            setImagePreview(URL.createObjectURL(file));
            setIsCropping(true);
            // New image: forget any pixel crop from a previous one
            setCompletedCrop(null);
            setCrop({ unit: '%', width: 90, height: 90, x: 5, y: 5 });
            setAppliedShape(null);
            setZoom(1);
            setAspect(undefined);
            setCropShape('rectangle');
            setBorderRadius(0);
        }
    };

    const handleCropSave = async () => {
        if (!imagePreview || !imgRef.current) return;
        try {
            const image = imgRef.current;
            // ReactCrop only reports a pixel crop after the user touches the selection, so fall
            // back to the (percentage) crop shown on screen.
            const pixelCrop = (completedCrop && completedCrop.width && completedCrop.height)
                ? completedCrop
                : crop.unit === '%'
                    ? {
                        x: (crop.x / 100) * image.width,
                        y: (crop.y / 100) * image.height,
                        width: (crop.width / 100) * image.width,
                        height: (crop.height / 100) * image.height,
                    }
                    : crop;
            const scaleX = image.naturalWidth / image.width;
            const scaleY = image.naturalHeight / image.height;
            const naturalCrop = {
                x: pixelCrop.x * scaleX,
                y: pixelCrop.y * scaleY,
                width: pixelCrop.width * scaleX,
                height: pixelCrop.height * scaleY,
            };
            const croppedBlob = await getCroppedImg(imagePreview, naturalCrop, cropShape, borderRadius);
            const croppedFile = new File([croppedBlob], `cropped-${Date.now()}.png`, { type: "image/png" });
            setImageFile(croppedFile);
            setAppliedShape({ cropShape, borderRadius: cropShape === 'rectangle' ? borderRadius : 0 });
            setIsCropping(false);
            if (imagePreview && !imagePreview.startsWith('http')) { URL.revokeObjectURL(imagePreview); }
            setImagePreview(URL.createObjectURL(croppedFile));
        } catch (e) {
            console.error(e);
            toast.error("Failed to crop image");
        }
    };

    const removeImage = () => {
        if (imagePreview && !imagePreview.startsWith('http')) { URL.revokeObjectURL(imagePreview); }
        setImageFile(null);
        setImagePreview('');
        setIsCropping(false);
        setCompletedCrop(null);
        setAppliedShape(null);
    };

    const handleImageSubmit = async () => {
        if (!imageFile || !user?.uid) return;
        if (!fieldName.trim()) { toast.error("Field name required"); return; }
        setIsSubmitting(true);
        setUploadProgress('Uploading...');

        try {
            const filePath = `users/${user.uid}/images/${Date.now()}-${imageFile.name}`;

            // Always upload to storage for persistent URLs (critical for public links)
            const result = await uploadToStorage(imageFile, filePath);

            onAddImage(result.url, fieldName, appliedShape || undefined);
            toast.success('Image added!');
            onClose();
        } catch (err: any) {
            console.error('Image submit error:', err);
            toast.error(err.message || 'Failed to upload image');
        } finally {
            setIsSubmitting(false);
            setUploadProgress(null);
        }
    };

    const handleStickerSubmit = async () => {
        if (!imageFile || !user?.uid) return;
        setIsSubmitting(true);
        setUploadProgress('Uploading...');

        try {
            const filePath = `users/${user.uid}/stickers/${Date.now()}-${imageFile.name}`;

            // Always upload to storage for persistent URLs
            const result = await uploadToStorage(imageFile, filePath);

            onAddSticker(result.url);
            toast.success('Sticker added!');
            onClose();
        } catch (err: any) {
            console.error('Sticker submit error:', err);
            toast.error(err.message || 'Failed to upload sticker');
        } finally {
            setIsSubmitting(false);
            setUploadProgress(null);
        }
    };

    const handleTextSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!fieldName.trim()) { toast.error("Field name required"); return; }
        const fontWeight = isBold ? 'bold' : 'normal';
        const fontStyle = isItalic ? 'italic' : 'normal';
        const gradient = useGradient ? { enabled: true, color1: gradientColor1, color2: gradientColor2, angle: gradientAngle } : undefined;
        // Custom (uploaded) fonts must carry their URL so the public page can load them.
        // When editing, keep the existing URL if the font wasn't changed.
        const savedFont = savedFonts.find(f => f.name === fontFamily);
        const fontUrl = savedFont?.url
            || (initialValues?.fontUrl && initialValues.fontFamily === fontFamily ? initialValues.fontUrl : undefined);
        onAddText(textValue, color, fontSize, fontFamily, fontWeight, fontStyle, fieldName, fontUrl, gradient);
        onClose();
    };

    return (
        <StandardModal isOpen={isOpen} onClose={onClose} title={isCropping ? "Crop Image" : "Add Element"}>
            {isCropping ? (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Left Side: Controls */}
                        <div className="space-y-6">
                            {activeTab === 'image' && (
                                <div>
                                    <label className={`block text-sm font-medium ${theme.text} mb-2`}>Field Name / Label</label>
                                    <input
                                        type="text"
                                        value={fieldName}
                                        onChange={(e) => setFieldName(e.target.value)}
                                        className={`w-full border ${theme.border} ${theme.input} rounded-xl px-4 py-2.5 ${theme.inputFocus} outline-none transition`}
                                        placeholder="e.g. Profile Image"
                                    />
                                </div>
                            )}

                            <div>
                                <label className={`block text-sm font-medium ${theme.text} mb-2`}>Crop Shape</label>
                                <div className="flex gap-2">
                                    {[
                                        { name: 'Rect', value: 'rectangle', icon: Square },
                                        { name: 'Circle', value: 'circle', icon: Circle },
                                        { name: 'Star', value: 'star', icon: Star },
                                    ].map((shape) => (
                                        <button
                                            key={shape.value}
                                            onClick={() => {
                                                setCropShape(shape.value as any);
                                                if (shape.value === 'circle' || shape.value === 'star') setAspect(1);
                                            }}
                                            className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border transition font-medium ${cropShape === shape.value
                                                ? isDark ? 'bg-amber-500/20 border-amber-500/50 text-amber-400' : 'bg-amber-50 border-amber-500 text-amber-700'
                                                : `${theme.card} ${theme.border} ${theme.textSecondary} hover:${theme.bgSecondary}`
                                                }`}
                                        >
                                            <shape.icon className="w-4 h-4" />
                                            <span className="text-xs">{shape.name}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {cropShape === 'rectangle' && (
                                <div className="space-y-2">
                                    <div className="flex justify-between items-center">
                                        <label className={`text-sm font-medium ${theme.text}`}>Border Radius</label>
                                        <span className={`text-xs ${theme.textMuted}`}>{borderRadius}%</span>
                                    </div>
                                    <input
                                        type="range"
                                        min="0"
                                        max="50"
                                        value={borderRadius}
                                        onChange={(e) => setBorderRadius(Number(e.target.value))}
                                        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-amber-500"
                                    />
                                </div>
                            )}

                            <div>
                                <label className={`block text-sm font-medium ${theme.text} mb-2`}>Aspect Ratio</label>
                                <div className="flex flex-wrap gap-2">
                                    {[
                                        { label: 'Free', value: undefined },
                                        { label: '1:1', value: 1 },
                                        { label: '4:3', value: 4 / 3 },
                                        { label: '16:9', value: 16 / 9 },
                                    ].map((ratio) => (
                                        <button
                                            key={ratio.label}
                                            onClick={() => setAspect(ratio.value)}
                                            disabled={(cropShape === 'circle' || cropShape === 'star') && ratio.value !== 1}
                                            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${(aspect === ratio.value || (ratio.value === 1 && (cropShape === 'circle' || cropShape === 'star')))
                                                ? isDark ? 'bg-amber-500/20 border-amber-500/50 text-amber-400' : 'bg-amber-50 border-amber-500 text-amber-700'
                                                : `${theme.card} ${theme.border} ${theme.textSecondary} disabled:opacity-30`
                                                }`}
                                        >
                                            {ratio.label}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Right Side: Preview */}
                        <div className="space-y-4">
                            <label className={`block text-sm font-medium ${theme.text}`}>Adjust Crop</label>
                            <div className={`p-3 md:p-10 rounded-xl md:rounded-3xl border-2 border-dashed ${theme.border} ${isDark ? 'bg-[#0F0F12]' : 'bg-gray-50/50'} flex items-center justify-center min-h-[140px] md:min-h-[180px] relative overflow-hidden group transition-all duration-300 hover:border-amber-500/30`}>
                                <div className="absolute top-2 left-2 md:top-4 md:left-4 flex items-center gap-1.5 z-20">
                                    <div className="w-1 md:w-2 h-1 md:h-2 rounded-full bg-amber-500 animate-pulse"></div>
                                    <span className={`text-[7px] md:text-[10px] font-bold ${theme.textMuted} uppercase tracking-[0.2em]`}>Live Preview</span>
                                </div>

                                {/* Background Grid Pattern */}
                                <div className={`absolute inset-0 opacity-[0.03] ${isDark ? 'invert' : ''} pointer-events-none`}
                                    style={{
                                        backgroundImage: `url("data:image/svg+xml,%3Csvg width='20' height='20' viewBox='0 0 20 20' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 0h20v20H0V0zm10 10h10v10H10V10zM0 10h10v10H0V10z' fill='%23000' fill-opacity='.1' fill-rule='evenodd'/%3E%3C/svg%3E")`,
                                        backgroundSize: '20px 20px'
                                    }}>
                                </div>

                                {/* Dynamic style to show border radius and shapes in ReactCrop selection area */}
                                <style>{`
                                    .ReactCrop__selection, .ReactCrop__crop-selection {
                                        border-radius: ${cropShape === 'circle' ? '50%' : cropShape === 'star' ? '0' : `${borderRadius}%`} !important;
                                        ${cropShape === 'star' ? 'clip-path: polygon(50% 0%, 61% 35%, 98% 35%, 68% 57%, 79% 91%, 50% 70%, 21% 91%, 32% 57%, 2% 35%, 39% 35%) !important;' : ''}
                                        box-shadow: 0 0 0 9999px rgba(0, 0, 0, 0.5) !important;
                                        overflow: hidden !important;
                                        border: 1px dashed rgba(255,255,255,0.8) !important;
                                    }
                                    .ReactCrop__drag-handle, .ReactCrop__handle {
                                        display: ${cropShape === 'rectangle' ? 'block' : 'none'} !important;
                                    }
                                `}</style>

                                <div style={{ transform: `scale(${zoom})`, transformOrigin: 'center', transition: 'transform 0.1s' }} className="relative z-10 w-full flex justify-center">
                                    <ReactCrop
                                        crop={crop}
                                        onChange={(_, percentCrop) => setCrop(percentCrop)}
                                        onComplete={(c) => setCompletedCrop(c)}
                                        aspect={aspect}
                                        circularCrop={cropShape === 'circle'}
                                    >
                                        <img
                                            ref={imgRef}
                                            src={imagePreview}
                                            className="max-h-[25vh] md:max-h-[40vh] object-contain rounded-sm"
                                            crossOrigin="anonymous"
                                            onLoad={() => {
                                                // Reset crop to center on load
                                                setCrop({ unit: '%', width: 90, height: 90, x: 5, y: 5 });
                                            }}
                                        />
                                    </ReactCrop>
                                </div>
                            </div>

                            {/* Zoom Control */}
                            <div className="flex items-center gap-4">
                                <span className={`text-xs font-medium ${theme.textSecondary}`}>Zoom</span>
                                <input
                                    type="range"
                                    min="0.5"
                                    max="3"
                                    step="0.1"
                                    value={zoom}
                                    onChange={(e) => setZoom(parseFloat(e.target.value))}
                                    className="flex-1 h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-amber-500"
                                />
                                <span className={`text-xs font-mono ${theme.textMuted}`}>{zoom.toFixed(1)}x</span>
                            </div>
                        </div>
                    </div>

                    <div className={`flex justify-end gap-1.5 md:gap-3 pt-3 md:pt-6 border-t ${theme.border}`}>
                        <button
                            onClick={removeImage}
                            className={`px-3 md:px-6 py-1.5 md:py-2.5 ${theme.buttonSecondary} border ${theme.border} ${theme.textSecondary} rounded-lg text-[10px] md:text-base font-medium transition-all`}
                        >
                            Cancel
                        </button>
                        <button
                            onClick={handleCropSave}
                            className={`px-3 md:px-6 py-1.5 md:py-2.5 ${theme.button} ${theme.buttonHover} text-white rounded-lg text-[10px] md:text-base font-semibold shadow-lg transition-all flex items-center gap-1.5 md:gap-2`}
                        >
                            <Save className="w-3 h-3 md:w-4 md:h-4" />
                            Apply Crop
                        </button>
                    </div>
                </div>
            ) : (
                <div className="space-y-3 md:space-y-6">
                    {/* Tabs */}
                    <div className={`flex border ${theme.border} rounded-xl p-0.5 md:p-1 bg-black/5`}>
                        {['text', 'image', 'sticker'].map((tab) => (
                            <button
                                key={tab}
                                onClick={() => setActiveTab(tab as any)}
                                className={`flex-1 py-1 md:py-2 rounded-lg text-[10px] md:text-sm font-medium transition-all capitalize ${activeTab === tab ? 'bg-white shadow-sm text-amber-700' : `${theme.textSecondary}`
                                    }`}
                            >
                                {tab}
                            </button>
                        ))}
                    </div>

                    <div className="min-h-[200px] md:min-h-[300px]">
                        {activeTab === 'text' && (
                            <form onSubmit={handleTextSubmit} className="space-y-3 md:space-y-6">
                                {/* Live Preview Section */}
                                <div className={`p-4 md:p-10 rounded-xl md:rounded-3xl border-2 border-dashed ${theme.border} ${isDark ? 'bg-[#0F0F12]' : 'bg-gray-50/50'} flex items-center justify-center min-h-[120px] md:min-h-[180px] relative overflow-hidden group transition-all duration-300 hover:border-amber-500/30`}>
                                    <div className="absolute top-2 left-2 md:top-4 md:left-4 flex items-center gap-1.5">
                                        <div className="w-1 md:w-2 h-1 md:h-2 rounded-full bg-amber-500 animate-pulse"></div>
                                        <span className={`text-[7px] md:text-[10px] font-bold ${theme.textMuted} uppercase tracking-[0.2em]`}>Live Preview</span>
                                    </div>

                                    {/* Background Grid Pattern */}
                                    <div className={`absolute inset-0 opacity-[0.03] ${isDark ? 'invert' : ''} pointer-events-none`}
                                        style={{
                                            backgroundImage: `url("data:image/svg+xml,%3Csvg width='20' height='20' viewBox='0 0 20 20' xmlns='http://www.w3.org/2000/svg'%3E%3Cpath d='M0 0h20v20H0V0zm10 10h10v10H10V10zM0 10h10v10H0V10z' fill='%23000' fill-opacity='.1' fill-rule='evenodd'/%3E%3Csvg%3E")`,
                                            backgroundSize: '20px 20px'
                                        }}>
                                    </div>

                                    <div
                                        style={{
                                            fontFamily: `'${fontFamily}', sans-serif`,
                                            fontSize: `${Math.min(fontSize, window.innerWidth < 768 ? 40 : 100)}px`,
                                            color: useGradient ? 'transparent' : color,
                                            fontWeight: isBold ? 'bold' : 'normal',
                                            fontStyle: isItalic ? 'italic' : 'normal',
                                            backgroundImage: useGradient ? `linear-gradient(${gradientAngle}deg, ${gradientColor1}, ${gradientColor2})` : 'none',
                                            WebkitBackgroundClip: useGradient ? 'text' : 'none',
                                            backgroundClip: useGradient ? 'text' : 'none',
                                            textAlign: 'center',
                                            maxWidth: '90%',
                                            wordBreak: 'break-word',
                                            lineHeight: 1.2,
                                            transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                                            textShadow: useGradient ? 'none' : '0 2px 10px rgba(0,0,0,0.05)'
                                        }}
                                        className="relative z-10"
                                    >
                                        {textValue || "Enter Text..."}
                                    </div>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    {/* Left Column: Content & Identity */}
                                    <div className="space-y-4">
                                        <div>
                                            <label className={`block text-sm font-medium ${theme.text} mb-1`}>Field Name / Label</label>
                                            <input
                                                type="text"
                                                value={fieldName}
                                                onChange={(e) => setFieldName(e.target.value)}
                                                className={`w-full border ${theme.border} ${theme.input} rounded-xl px-4 py-2.5 ${theme.inputFocus} outline-none transition`}
                                                placeholder="e.g. User Name"
                                            />
                                        </div>
                                        <div>
                                            <label className={`block text-sm font-medium ${theme.text} mb-1`}>Default Text</label>
                                            <textarea
                                                value={textValue}
                                                onChange={(e) => setTextValue(e.target.value)}
                                                className={`w-full border ${theme.border} ${theme.input} rounded-xl px-4 py-2.5 ${theme.inputFocus} outline-none min-h-[120px] transition resize-none`}
                                                placeholder="Enter the text content here..."
                                            />
                                        </div>

                                        <div className="pt-2">
                                            <label className={`block text-sm font-medium ${theme.text} mb-3`}>Custom Fonts</label>
                                            <div className="flex flex-col gap-3">
                                                <div className="flex gap-2">
                                                    <input
                                                        type="text"
                                                        value={customFontName}
                                                        onChange={(e) => setCustomFontName(e.target.value)}
                                                        placeholder="Font Name"
                                                        className={`flex-1 border ${theme.border} ${theme.input} rounded-xl px-3 py-2 text-sm outline-none`}
                                                    />
                                                    <button
                                                        type="button"
                                                        onClick={() => fontFileInputRef.current?.click()}
                                                        className={`px-4 py-2 ${theme.buttonSecondary} border ${theme.border} rounded-xl text-sm font-medium flex items-center gap-2`}
                                                    >
                                                        <Upload className="w-4 h-4" />
                                                        Upload
                                                    </button>
                                                    <input
                                                        type="file"
                                                        ref={fontFileInputRef}
                                                        onChange={async (e) => {
                                                            const file = e.target.files?.[0];
                                                            if (file && customFontName) {
                                                                setIsSubmitting(true);
                                                                try {
                                                                    const path = `fonts/${user?.uid}/${Date.now()}-${file.name}`;
                                                                    const res = await uploadToStorage(file, path);
                                                                    const fontRef = collection(db, "users", user!.uid, "fonts");
                                                                    const fontDoc = await addDoc(fontRef, {
                                                                        name: customFontName,
                                                                        url: res.url,
                                                                        createdAt: serverTimestamp()
                                                                    });
                                                                    // Show the new font right away so it can be selected
                                                                    setSavedFonts(prev => [{ id: fontDoc.id, name: customFontName, url: res.url, fontFamily: customFontName }, ...prev]);
                                                                    toast.success("Font saved!");
                                                                    setCustomFontName("");
                                                                    // Refresh fonts? Or just add to list
                                                                } catch (err) {
                                                                    toast.error("Font upload failed");
                                                                } finally {
                                                                    setIsSubmitting(false);
                                                                }
                                                            } else if (!customFontName) {
                                                                toast.error("Enter font name first");
                                                            }
                                                        }}
                                                        className="hidden"
                                                        accept=".ttf,.otf,.woff,.woff2"
                                                    />
                                                </div>
                                                {savedFonts.length > 0 && (
                                                    <div className="flex flex-wrap gap-2 max-h-32 overflow-y-auto p-1">
                                                        {savedFonts.map((f) => (
                                                            <button
                                                                key={f.id}
                                                                type="button"
                                                                onClick={() => {
                                                                    setFontFamily(f.name);
                                                                    // Logic to load font if not loaded
                                                                }}
                                                                className={`px-3 py-1.5 rounded-lg border text-xs font-medium transition ${fontFamily === f.name ? 'border-amber-500 bg-amber-500/10 text-amber-600' : `${theme.border} ${theme.textSecondary} hover:${theme.bgSecondary}`}`}
                                                            >
                                                                {f.name}
                                                            </button>
                                                        ))}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </div>

                                    {/* Right Column: Styling */}
                                    <div className="space-y-4">
                                        <div className="grid grid-cols-2 gap-4">
                                            <div>
                                                <label className={`block text-sm font-medium ${theme.text} mb-1`}>Font Size</label>
                                                <div className="flex items-center gap-3">
                                                    <input
                                                        type="range"
                                                        min="8"
                                                        max="200"
                                                        value={fontSize}
                                                        onChange={(e) => setFontSize(Number(e.target.value))}
                                                        className="flex-1 accent-amber-500 h-1.5 bg-black/5 dark:bg-white/10 rounded-full appearance-none"
                                                    />
                                                    <span className={`text-sm font-medium ${theme.text} w-10 text-right`}>{fontSize}</span>
                                                </div>
                                            </div>
                                            <div>
                                                <label className={`block text-sm font-medium ${theme.text} mb-1`}>Text Color</label>
                                                <div className="flex items-center gap-2">
                                                    <input
                                                        type="color"
                                                        value={color}
                                                        onChange={(e) => setColor(e.target.value)}
                                                        className="w-10 h-10 rounded-lg border-0 p-0 overflow-hidden cursor-pointer"
                                                    />
                                                    <input
                                                        type="text"
                                                        value={color}
                                                        onChange={(e) => setColor(e.target.value)}
                                                        className={`flex-1 border ${theme.border} ${theme.input} rounded-lg px-2 py-2 text-xs uppercase font-mono`}
                                                    />
                                                </div>
                                            </div>
                                        </div>

                                        <div>
                                            <label className={`block text-sm font-medium ${theme.text} mb-2`}>Font Style</label>
                                            <div className="grid grid-cols-2 gap-3">
                                                <button
                                                    type="button"
                                                    onClick={() => setIsBold(!isBold)}
                                                    className={`py-2.5 rounded-xl border flex items-center justify-center gap-2 transition ${isBold ? 'border-amber-500 bg-amber-500/10 text-amber-600' : `${theme.border} ${theme.textSecondary} hover:${theme.bgSecondary}`}`}
                                                >
                                                    <Bold className="w-4 h-4" />
                                                    Bold
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setIsItalic(!isItalic)}
                                                    className={`py-2.5 rounded-xl border flex items-center justify-center gap-2 transition ${isItalic ? 'border-amber-500 bg-amber-500/10 text-amber-600' : `${theme.border} ${theme.textSecondary} hover:${theme.bgSecondary}`}`}
                                                >
                                                    <Italic className="w-4 h-4" />
                                                    Italic
                                                </button>
                                            </div>
                                        </div>

                                        <div>
                                            <label className={`block text-sm font-medium ${theme.text} mb-2`}>Font Family</label>
                                            <div className={`grid grid-cols-2 sm:grid-cols-3 gap-2 max-h-40 overflow-y-auto ${theme.bgSecondary} p-2 rounded-xl border ${theme.border}`}>
                                                {GOOGLE_FONTS.map(font => (
                                                    <button
                                                        key={font}
                                                        type="button"
                                                        onClick={() => setFontFamily(font)}
                                                        style={{ fontFamily: font }}
                                                        className={`px-2 py-2 rounded-lg text-xs text-left truncate transition ${fontFamily === font ? 'bg-amber-500 text-white' : `${theme.text} hover:${theme.bgTertiary}`}`}
                                                    >
                                                        {font}
                                                    </button>
                                                ))}
                                            </div>
                                        </div>

                                        {/* Gradient Styles */}
                                        <div className={`p-4 rounded-xl border ${theme.border} ${isDark ? 'bg-black/20' : 'bg-gray-50'}`}>
                                            <div className="flex items-center justify-between mb-3">
                                                <span className={`text-sm font-semibold ${theme.text}`}>Gradient Effect</span>
                                                <label className="relative inline-flex items-center cursor-pointer">
                                                    <input type="checkbox" checked={useGradient} onChange={(e) => setUseGradient(e.target.checked)} className="sr-only peer" />
                                                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-500"></div>
                                                </label>
                                            </div>

                                            {useGradient && (
                                                <div className="space-y-4 animate-in fade-in slide-in-from-top-2 duration-200">
                                                    <div className="grid grid-cols-2 gap-3">
                                                        <div className="flex items-center gap-2">
                                                            <input type="color" value={gradientColor1} onChange={(e) => setGradientColor1(e.target.value)} className="w-8 h-8 rounded border-0 p-0" />
                                                            <span className="text-[10px] font-mono text-gray-500 uppercase">{gradientColor1}</span>
                                                        </div>
                                                        <div className="flex items-center gap-2">
                                                            <input type="color" value={gradientColor2} onChange={(e) => setGradientColor2(e.target.value)} className="w-8 h-8 rounded border-0 p-0" />
                                                            <span className="text-[10px] font-mono text-gray-500 uppercase">{gradientColor2}</span>
                                                        </div>
                                                    </div>
                                                    <div className="space-y-1">
                                                        <div className="flex justify-between text-[10px] font-medium text-gray-400">
                                                            <span>Angle</span>
                                                            <span>{gradientAngle}°</span>
                                                        </div>
                                                        <input type="range" min="0" max="360" value={gradientAngle} onChange={(e) => setGradientAngle(Number(e.target.value))} className="w-full h-1.5 accent-amber-500 rounded-full appearance-none bg-black/10" />
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                </div>

                                <div className="flex justify-end pt-6 border-t border-gray-100 dark:border-white/5">
                                    <button
                                        type="submit"
                                        className={`px-10 py-3.5 ${theme.button} ${theme.buttonHover} text-white rounded-xl font-bold shadow-lg shadow-amber-500/20 flex items-center gap-2 transform active:scale-95 transition-all`}
                                    >
                                        <Save className="w-5 h-5" />
                                        {initialValues ? "Update Text" : "Add Text Element"}
                                    </button>
                                </div>
                            </form>
                        )}

                        {(activeTab === 'image' || activeTab === 'sticker') && (
                            <div className="space-y-4">
                                {!imagePreview ? (
                                    <label className={`flex flex-col items-center justify-center w-full h-64 border-2 border-dashed ${theme.border} rounded-2xl cursor-pointer hover:bg-black/5 transition-all`}>
                                        <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                            <Upload className={`w-10 h-10 ${theme.textSecondary} mb-4`} />
                                            <p className="text-sm font-medium">Click to upload image</p>
                                        </div>
                                        <input type="file" className="hidden" accept="image/*" onChange={handleImageChange} />
                                    </label>
                                ) : (
                                    <div className="space-y-4">
                                        <div className="relative rounded-xl overflow-hidden border aspect-video bg-black/5 flex items-center justify-center">
                                            <img src={imagePreview} className="max-h-full object-contain" alt="Preview" />
                                            <button onClick={removeImage} className="absolute top-2 right-2 p-1.5 bg-red-500 text-white rounded-full hover:bg-red-600 transition shadow-lg"><X className="w-4 h-4" /></button>
                                        </div>
                                        {activeTab === 'image' && (
                                            <div>
                                                <label className={`block text-sm font-medium ${theme.text} mb-1`}>Field Name</label>
                                                <input type="text" value={fieldName} onChange={(e) => setFieldName(e.target.value)} className={`w-full border ${theme.border} ${theme.input} rounded-xl px-4 py-2.5 outline-none`} placeholder="e.g. Profile Photo" />
                                            </div>
                                        )}
                                        <div className="flex justify-end pt-4">
                                            <button
                                                onClick={activeTab === 'image' ? handleImageSubmit : handleStickerSubmit}
                                                disabled={isSubmitting}
                                                className={`px-8 py-3 ${theme.button} text-white rounded-xl font-semibold shadow-lg disabled:opacity-50`}
                                            >
                                                {isSubmitting ? "Uploading..." : `Add ${activeTab}`}
                                            </button>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </StandardModal>
    );
}
