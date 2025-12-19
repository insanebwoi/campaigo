import React, { useState, useEffect, useRef } from 'react';
import { uploadToStorage } from "@/lib/storage";
import { useAuth } from "@/context/AuthContext";
import { useTheme } from "@/context/ThemeContext";
import { X, Image as ImageIcon, CheckCircle, XCircle, Upload, Type, Bold, Italic, Crop as CropIcon, Sticker as StickerIcon } from 'lucide-react';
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
    onAddImage: (url: string, fieldName: string) => void;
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

    useEffect(() => {
        if (isOpen) {
            setActiveTab(initialTab);
        }
    }, [isOpen, initialTab]);

    // Common State
    const [fieldName, setFieldName] = useState(initialValues?.fieldName || "");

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

    // Crop State
    const [isCropping, setIsCropping] = useState(false);
    const [crop, setCrop] = useState<Crop>({
        unit: '%',
        width: 90,
        height: 90,
        x: 5,
        y: 5
    });
    const [completedCrop, setCompletedCrop] = useState<PixelCrop | null>(null);
    const [aspect, setAspect] = useState<number | undefined>(undefined);
    const imgRef = useRef<HTMLImageElement>(null);

    // Common State
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const [uploadProgress, setUploadProgress] = useState<string | null>(null);

    const { user } = useAuth();
    const { isDark, theme } = useTheme();
    const fileInputRef = useRef<HTMLInputElement>(null);

    // Cleanup object URLs on unmount
    useEffect(() => {
        return () => {
            if (imagePreview && !imagePreview.startsWith('http')) {
                URL.revokeObjectURL(imagePreview);
            }
        };
    }, [imagePreview]);

    // Reset image state when tab changes or modal opens
    useEffect(() => {
        if (isOpen) {
            setIsCropping(false);
            setImageFile(null);
            setImagePreview('');
            // Only reset field name if no initial values
            if (!initialValues) {
                setFieldName("");
            }
        }
    }, [isOpen, activeTab, initialValues]);

    // Update state when initialValues change or modal opens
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

            if (initialValues.fontUrl) {
                setCustomFontUrl(initialValues.fontUrl);
                setCustomFontLoaded(true);
                // Also set the name if possible, though we might not have the original file name easily
                // We can try to infer or just leave it as is, the font family name is what matters
                setCustomFontName(initialValues.fontFamily || "");
            }
        } else if (isOpen && !initialValues) {
            // Reset to defaults if no initial values (new element)
            setFieldName("");
            setTextValue("");
            setFontSize(24);
            setColor("#000000");
            setFontFamily("Roboto");
            setIsBold(false);
            setIsItalic(false);
            setUseGradient(false);
            setCustomFontLoaded(false);
            setCustomFontName("");
            setCustomFontUrl("");
        }
    }, [isOpen, initialValues]);

    // Fetch saved fonts
    useEffect(() => {
        const fetchFonts = async () => {
            if (!user?.uid) return;

            try {
                const q = query(collection(db, `users/${user.uid}/fonts`), orderBy('createdAt', 'desc'));
                const querySnapshot = await getDocs(q);
                const fonts: SavedFont[] = [];

                for (const doc of querySnapshot.docs) {
                    const data = doc.data();
                    const font: SavedFont = {
                        id: doc.id,
                        name: data.name,
                        url: data.url,
                        fontFamily: data.fontFamily
                    };
                    fonts.push(font);

                    // Load font into document
                    try {
                        const fontFace = new FontFace(font.fontFamily, `url(${font.url})`);
                        await fontFace.load();
                        document.fonts.add(fontFace);
                    } catch (err) {
                        console.error(`Failed to load font ${font.name}:`, err);
                    }
                }
                setSavedFonts(fonts);
            } catch (error) {
                console.error("Error fetching fonts:", error);
            }
        };

        if (isOpen) {
            fetchFonts();
        }
    }, [isOpen, user?.uid]);

    if (!isOpen) return null;

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        if (file) {
            // setImageFile(file); // Don't set yet, wait for crop
            if (imagePreview && !imagePreview.startsWith('http')) {
                URL.revokeObjectURL(imagePreview);
            }
            setImagePreview(URL.createObjectURL(file));
            setIsCropping(true);
        }
    };


    const handleFontFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        if (!file) return;

        // Validate file type
        const validTypes = ['.ttf', '.otf', '.woff', '.woff2'];
        const fileExt = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();

        if (!validTypes.includes(fileExt)) {
            toast.error('Please upload a valid font file (TTF, OTF, WOFF, WOFF2)');
            return;
        }

        const loadingToast = toast.loading('Uploading font...');

        try {
            // Upload font to storage first
            const filePath = `users/${user?.uid}/fonts/${Date.now()}-${file.name}`;
            const uploadResult = await uploadToStorage(file, filePath);

            // Create a unique font family name based on the file name
            const fontName = file.name.replace(/\.[^/.]+$/, "").replace(/[^a-zA-Z0-9]/g, '_');
            const uniqueFontName = `CustomFont_${fontName}_${Date.now()}`;

            // Load the font file for preview using the uploaded URL
            const fontFace = new FontFace(uniqueFontName, `url(${uploadResult.url})`);

            await fontFace.load();
            document.fonts.add(fontFace);

            setCustomFontFile(file);
            setCustomFontName(uniqueFontName);
            setCustomFontUrl(uploadResult.url);
            setCustomFontLoaded(true);
            setFontFamily(uniqueFontName);

            // Save to Firestore
            if (user?.uid) {
                const fontData = {
                    name: file.name,
                    url: uploadResult.url,
                    fontFamily: uniqueFontName,
                    createdAt: serverTimestamp()
                };
                const docRef = await addDoc(collection(db, `users/${user.uid}/fonts`), fontData);

                // Add to local state
                setSavedFonts(prev => [{
                    id: docRef.id,
                    ...fontData,
                    name: file.name, // Ensure string type for local state
                    url: uploadResult.url,
                    fontFamily: uniqueFontName
                } as SavedFont, ...prev]);
            }

            toast.success(`Font "${file.name}" uploaded successfully!`, { id: loadingToast });
        } catch (error) {
            console.error('Error uploading font:', error);
            toast.error('Failed to upload font file', { id: loadingToast });
        }
    };

    const handleCropSave = async () => {
        if (!imagePreview || !completedCrop || !imgRef.current) return;

        try {
            const image = imgRef.current;
            const scaleX = image.naturalWidth / image.width;
            const scaleY = image.naturalHeight / image.height;

            const naturalCrop = {
                x: completedCrop.x * scaleX,
                y: completedCrop.y * scaleY,
                width: completedCrop.width * scaleX,
                height: completedCrop.height * scaleY,
            };

            const croppedBlob = await getCroppedImg(imagePreview, naturalCrop);
            const croppedFile = new File([croppedBlob], `cropped-${Date.now()}.png`, { type: "image/png" });

            setImageFile(croppedFile);
            setIsCropping(false);
            // Update preview to cropped version
            if (imagePreview && !imagePreview.startsWith('http')) {
                URL.revokeObjectURL(imagePreview);
            }
            setImagePreview(URL.createObjectURL(croppedFile));
        } catch (e) {
            console.error(e);
            toast.error("Failed to crop image");
        }
    };

    const removeImage = () => {
        if (imagePreview && !imagePreview.startsWith('http')) {
            URL.revokeObjectURL(imagePreview);
        }
        setImageFile(null);
        setImagePreview('');
        setIsCropping(false);
        setCompletedCrop(null);
        setCrop({
            unit: '%',
            width: 90,
            height: 90,
            x: 5,
            y: 5
        });
        setAspect(undefined);
        if (fileInputRef.current) {
            fileInputRef.current.value = '';
        }
    };

    const handleImageSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!imageFile || !user?.uid) {
            toast.error("No image selected or user not logged in.");
            return;
        }
        if (!fieldName.trim()) {
            toast.error("Please enter a field name for the image.");
            return;
        }

        setIsSubmitting(true);
        setError(null);
        setSuccess(null);
        setUploadProgress(null);

        try {
            const filePath = `users/${user.uid}/images/${Date.now()}-${imageFile.name}`;
            const result = await uploadToStorage(imageFile, filePath);

            onAddImage(result.url, fieldName);
            setSuccess("Image uploaded successfully!");
            onClose();
        } catch (err) {
            console.error("Error uploading image:", err);
            setError("Failed to upload image. Please try again.");
            toast.error("Failed to upload image.");
        } finally {
            setIsSubmitting(false);
            setUploadProgress(null);
        }
    };

    const handleStickerSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!imageFile || !user?.uid) {
            toast.error("No sticker selected or user not logged in.");
            return;
        }

        setIsSubmitting(true);
        setError(null);
        setSuccess(null);
        setUploadProgress(null);

        try {
            const filePath = `users/${user.uid}/stickers/${Date.now()}-${imageFile.name}`;
            const result = await uploadToStorage(imageFile, filePath);

            onAddSticker(result.url);
            setSuccess("Sticker uploaded successfully!");
            onClose();
        } catch (err) {
            console.error("Error uploading sticker:", err);
            setError("Failed to upload sticker. Please try again.");
            toast.error("Failed to upload sticker.");
        } finally {
            setIsSubmitting(false);
            setUploadProgress(null);
        }
    };

    const handleTextSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        if (!fieldName.trim()) {
            toast.error("Please enter a field name for the text.");
            return;
        }

        const fontWeight = isBold ? 'bold' : 'normal';
        const fontStyle = isItalic ? 'italic' : 'normal';

        // Pass font URL if custom font is being used
        let fontUrl = customFontLoaded && fontFamily === customFontName ? customFontUrl : undefined;

        // If not the current upload, check if it's a saved font
        if (!fontUrl) {
            const savedFont = savedFonts.find(f => f.fontFamily === fontFamily);
            if (savedFont) {
                fontUrl = savedFont.url;
            }
        }

        // Pass gradient data if enabled
        const gradient = useGradient ? {
            enabled: true,
            color1: gradientColor1,
            color2: gradientColor2,
            angle: gradientAngle
        } : undefined;

        onAddText(textValue, color, fontSize, fontFamily, fontWeight, fontStyle, fieldName, fontUrl, gradient);
        onClose();
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 md:p-6 bg-black/60 backdrop-blur-sm">
            <div className={`relative ${theme.modal} border ${theme.border} rounded-xl sm:rounded-2xl lg:rounded-3xl shadow-2xl w-full max-w-[95vw] sm:max-w-lg md:max-w-xl max-h-[98vh] sm:max-h-[95vh] md:max-h-[90vh] flex flex-col overflow-hidden`}>

                {isCropping ? (
                    <div className="flex flex-col h-full">
                        <div className={`${theme.modalHeader} border-b ${theme.border} px-3 sm:px-4 md:px-6 py-2.5 sm:py-3 md:py-4 flex-shrink-0`}>
                            <div className="flex justify-between items-center">
                                <h2 className={`text-base sm:text-lg md:text-xl font-bold ${theme.text}`}>
                                    Crop Image
                                </h2>
                                <button
                                    onClick={() => { setIsCropping(false); removeImage(); }}
                                    className={`p-1.5 sm:p-2 rounded-lg ${theme.buttonSecondary} ${theme.textSecondary} hover:${theme.text} transition-colors`}
                                >
                                    <X className="w-4 h-4 sm:w-5 sm:h-5" />
                                </button>
                            </div>
                        </div>
                        <div className="flex-1 relative bg-gray-900 flex items-center justify-center p-2 sm:p-4 overflow-auto">
                            <ReactCrop
                                crop={crop}
                                onChange={(_, percentCrop) => setCrop(percentCrop)}
                                onComplete={(c) => setCompletedCrop(c)}
                                aspect={aspect}
                                className="max-h-full"
                            >
                                <img
                                    ref={imgRef}
                                    src={imagePreview}
                                    alt="Crop me"
                                    className="max-h-[60vh] object-contain"
                                    crossOrigin="anonymous"
                                />
                            </ReactCrop>
                        </div>
                        <div className={`p-3 sm:p-4 ${theme.modal} border-t ${theme.border} space-y-3 sm:space-y-4`}>
                            {/* Aspect Ratio Controls */}
                            <div className="flex gap-2 overflow-x-auto pb-2 -mx-1 px-1">
                                {[
                                    { label: 'Free', value: undefined },
                                    { label: '1:1', value: 1 },
                                    { label: '4:3', value: 4 / 3 },
                                    { label: '3:4', value: 3 / 4 },
                                    { label: '16:9', value: 16 / 9 },
                                    { label: '9:16', value: 9 / 16 },
                                ].map((ratio) => (
                                    <button
                                        key={ratio.label}
                                        onClick={(e) => { e.preventDefault(); setAspect(ratio.value); }}
                                        className={`px-3 py-1.5 rounded-full text-xs font-medium border whitespace-nowrap ${aspect === ratio.value
                                            ? isDark ? 'bg-white/10 border-white/30 text-white' : 'bg-amber-100 border-amber-500 text-amber-700'
                                            : `${theme.buttonSecondary} ${theme.textSecondary}`
                                            }`}
                                    >
                                        {ratio.label}
                                    </button>
                                ))}
                            </div>

                            {/* Field Name Editing during Crop - Only for Image tab */}
                            {activeTab === 'image' && (
                                <div>
                                    <label className={`block text-sm font-medium ${theme.text} mb-1`}>Field Name (Label)</label>
                                    <input
                                        type="text"
                                        value={fieldName}
                                        onChange={(e) => setFieldName(e.target.value)}
                                        className={`w-full border ${theme.border} ${theme.input} rounded-xl py-2.5 px-3 ${theme.inputFocus} outline-none transition`}
                                        placeholder="e.g. Profile Photo"
                                    />
                                </div>
                            )}

                            <div className="flex justify-end gap-2">
                                <button
                                    onClick={() => { setIsCropping(false); removeImage(); }}
                                    className={`px-4 py-2.5 ${theme.buttonSecondary} border ${theme.border} ${theme.textSecondary} rounded-xl font-medium transition`}
                                >
                                    Cancel
                                </button>
                                <button
                                    onClick={handleCropSave}
                                    className={`px-4 py-2.5 ${theme.button} ${theme.buttonHover} rounded-xl font-medium flex items-center gap-2 transition`}
                                >
                                    <CheckCircle className="w-4 h-4" />
                                    Done
                                </button>
                            </div>
                        </div>
                    </div >
                ) : (
                    <>
                        {/* Fixed Header */}
                        <div className={`${theme.modalHeader} border-b ${theme.border} px-3 sm:px-4 md:px-6 py-2.5 sm:py-3 md:py-4 flex-shrink-0`}>
                            <div className="flex justify-between items-center">
                                <h2 className={`text-base sm:text-lg md:text-xl font-bold ${theme.text}`}>
                                    Add Element
                                </h2>
                                <button
                                    onClick={onClose}
                                    className={`p-1.5 sm:p-2 rounded-lg ${theme.buttonSecondary} ${theme.textSecondary} hover:${theme.text} transition-colors`}
                                >
                                    <X className="w-4 h-4 sm:w-5 sm:h-5" />
                                </button>
                            </div>

                            <div className={`flex mt-3 sm:mt-4 border ${theme.border} rounded-lg sm:rounded-xl overflow-hidden`}>
                                <button
                                    className={`flex-1 py-2 sm:py-2.5 font-medium text-center text-xs sm:text-sm transition-colors flex items-center justify-center gap-1.5 sm:gap-2 ${activeTab === 'text'
                                        ? isDark ? 'bg-white/10 text-white' : 'bg-amber-50 text-amber-700'
                                        : `${theme.bgSecondary} ${theme.textSecondary}`
                                        }`}
                                    onClick={() => setActiveTab('text')}
                                >
                                    <Type className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> <span className="hidden xs:inline">Text</span>
                                </button>
                                <div className={`w-px ${theme.divider}`}></div>
                                <button
                                    className={`flex-1 py-2 sm:py-2.5 font-medium text-center text-xs sm:text-sm transition-colors flex items-center justify-center gap-1.5 sm:gap-2 ${activeTab === 'image'
                                        ? isDark ? 'bg-white/10 text-white' : 'bg-amber-50 text-amber-700'
                                        : `${theme.bgSecondary} ${theme.textSecondary}`
                                        }`}
                                    onClick={() => setActiveTab('image')}
                                >
                                    <ImageIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> <span className="hidden xs:inline">Image</span>
                                </button>
                                <div className={`w-px ${theme.divider}`}></div>
                                <button
                                    className={`flex-1 py-2 sm:py-2.5 font-medium text-center text-xs sm:text-sm transition-colors flex items-center justify-center gap-1.5 sm:gap-2 ${activeTab === 'sticker'
                                        ? isDark ? 'bg-white/10 text-white' : 'bg-amber-50 text-amber-700'
                                        : `${theme.bgSecondary} ${theme.textSecondary}`
                                        }`}
                                    onClick={() => setActiveTab('sticker')}
                                >
                                    <StickerIcon className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> <span className="hidden xs:inline">Sticker</span>
                                </button>
                            </div>
                        </div>

                        <div className="p-3 sm:p-4 md:p-6 overflow-y-auto overflow-x-hidden flex-1 max-h-[calc(100vh-200px)]">
                            {activeTab === 'text' ? (
                                <form onSubmit={handleTextSubmit} className="space-y-3 sm:space-y-4">
                                    {/* Field Name */}
                                    <div>
                                        <label className={`block text-xs sm:text-sm font-medium ${theme.text} mb-1`}>Field Name (Label)</label>
                                        <input
                                            type="text"
                                            value={fieldName}
                                            onChange={(e) => setFieldName(e.target.value)}
                                            className={`w-full border ${theme.border} ${theme.input} rounded-lg sm:rounded-xl py-2 sm:py-2.5 px-2.5 sm:px-3 text-sm sm:text-base ${theme.inputFocus} outline-none transition`}
                                            placeholder="e.g. Name, Date, Title"
                                        />
                                        <p className={`text-xs ${theme.textMuted} mt-1`}>This will be the label shown to users when editing.</p>
                                    </div>

                                    {/* Text Content */}
                                    <div>
                                        <label className={`block text-xs sm:text-sm font-medium ${theme.text} mb-1`}>Default Content</label>
                                        <input
                                            type="text"
                                            value={textValue}
                                            onChange={(e) => setTextValue(e.target.value)}
                                            className={`w-full border ${theme.border} ${theme.input} rounded-lg sm:rounded-xl py-2 sm:py-2.5 px-2.5 sm:px-3 text-sm sm:text-base ${theme.inputFocus} outline-none transition`}
                                            placeholder="Enter text or number"
                                        />
                                    </div>

                                    {/* Font Family & Style */}
                                    <div className="space-y-3">
                                        <div className="flex flex-col sm:flex-row gap-3 sm:gap-4">
                                            <div className="flex-[2]">
                                                <label className={`block text-xs sm:text-sm font-medium ${theme.text} mb-1`}>Font Family</label>
                                                <select
                                                    value={fontFamily}
                                                    onChange={(e) => setFontFamily(e.target.value)}
                                                    className={`w-full border ${theme.border} ${theme.input} rounded-lg sm:rounded-xl py-2 sm:py-2.5 px-2.5 sm:px-3 text-sm sm:text-base ${theme.inputFocus} outline-none transition max-h-[200px]`}
                                                    style={{ fontFamily: fontFamily }}
                                                    size={1}
                                                >
                                                    {/* Saved Fonts */}
                                                    {savedFonts.length > 0 && (
                                                        <optgroup label="My Fonts">
                                                            {savedFonts.map((font) => (
                                                                <option key={font.id} value={font.fontFamily} style={{ fontFamily: font.fontFamily }}>
                                                                    {font.name}
                                                                </option>
                                                            ))}
                                                        </optgroup>
                                                    )}

                                                    {/* Current Upload (if not saved yet) */}
                                                    {customFontLoaded && !savedFonts.find(f => f.fontFamily === customFontName) && (
                                                        <option value={customFontName} style={{ fontFamily: customFontName }}>
                                                            Custom Font ({customFontFile?.name})
                                                        </option>
                                                    )}

                                                    <optgroup label="Google Fonts">
                                                        {GOOGLE_FONTS.map((font) => (
                                                            <option key={font} value={font} style={{ fontFamily: font }}>
                                                                {font}
                                                            </option>
                                                        ))}
                                                    </optgroup>
                                                </select>
                                            </div>
                                            <div className="flex-1 flex items-end gap-2">
                                                <button
                                                    type="button"
                                                    onClick={() => setIsBold(!isBold)}
                                                    className={`p-2.5 rounded-xl border transition-colors ${isBold ? isDark ? 'bg-white/10 border-white/30 text-white' : 'bg-amber-100 border-amber-500 text-amber-700' : `${theme.buttonSecondary} ${theme.textSecondary}`}`}
                                                    title="Bold"
                                                >
                                                    <Bold className="w-5 h-5" />
                                                </button>
                                                <button
                                                    type="button"
                                                    onClick={() => setIsItalic(!isItalic)}
                                                    className={`p-2.5 rounded-xl border transition-colors ${isItalic ? isDark ? 'bg-white/10 border-white/30 text-white' : 'bg-amber-100 border-amber-500 text-amber-700' : `${theme.buttonSecondary} ${theme.textSecondary}`}`}
                                                    title="Italic"
                                                >
                                                    <Italic className="w-5 h-5" />
                                                </button>
                                            </div>
                                        </div>

                                        {/* Custom Font Upload */}
                                        <div>
                                            <label className="block text-sm font-medium text-gray-900 mb-2">Upload Custom Font</label>
                                            <div className="flex items-center gap-2">
                                                <input
                                                    type="file"
                                                    ref={fontFileInputRef}
                                                    accept=".ttf,.otf,.woff,.woff2"
                                                    onChange={handleFontFileChange}
                                                    className="hidden"
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => fontFileInputRef.current?.click()}
                                                    className="flex items-center gap-2 px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition border border-gray-300"
                                                >
                                                    <Upload className="w-4 h-4" />
                                                    {customFontLoaded ? 'Change Font' : 'Upload Font'}
                                                </button>
                                                {customFontLoaded && (
                                                    <span className="text-sm text-green-600 flex items-center gap-1">
                                                        <CheckCircle className="w-4 h-4" />
                                                        {customFontFile?.name}
                                                    </span>
                                                )}
                                            </div>
                                            <p className="text-xs text-gray-500 mt-1">Supports TTF, OTF, WOFF, WOFF2 formats</p>
                                        </div>
                                    </div>

                                    <div className="flex gap-4">
                                        <div className="flex-1">
                                            <label className="block text-sm font-medium text-gray-900 mb-1">Size</label>
                                            <input
                                                type="number"
                                                value={fontSize}
                                                onChange={(e) => setFontSize(Number(e.target.value))}
                                                className="w-full border border-gray-300 rounded-lg py-2 px-3 focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                                                min="8"
                                                max="200"
                                            />
                                        </div>
                                        <div className="flex-1">
                                            <label className="block text-sm font-medium text-gray-900 mb-1">Color</label>
                                            <div className="flex items-center border border-gray-300 rounded-lg p-1 h-[42px]">
                                                <input
                                                    type="color"
                                                    value={color}
                                                    onChange={(e) => setColor(e.target.value)}
                                                    className="w-full h-full rounded cursor-pointer border-none p-0 bg-transparent"
                                                    disabled={useGradient}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    {/* Gradient Options */}
                                    <div className="space-y-3 border-t border-gray-200 pt-3">
                                        <div className="flex items-center justify-between">
                                            <label className="text-sm font-medium text-gray-900">Use Gradient</label>
                                            <button
                                                type="button"
                                                onClick={() => setUseGradient(!useGradient)}
                                                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${useGradient ? 'bg-blue-600' : 'bg-gray-300'
                                                    }`}
                                            >
                                                <span
                                                    className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${useGradient ? 'translate-x-6' : 'translate-x-1'
                                                        }`}
                                                />
                                            </button>
                                        </div>

                                        {useGradient && (
                                            <div className="space-y-3 pl-4 border-l-2 border-blue-200">
                                                <div className="flex gap-4">
                                                    <div className="flex-1">
                                                        <label className="block text-sm font-medium text-gray-700 mb-1">Color 1</label>
                                                        <div className="flex items-center border border-gray-300 rounded-lg p-1 h-[42px]">
                                                            <input
                                                                type="color"
                                                                value={gradientColor1}
                                                                onChange={(e) => setGradientColor1(e.target.value)}
                                                                className="w-full h-full rounded cursor-pointer border-none p-0 bg-transparent"
                                                            />
                                                        </div>
                                                    </div>
                                                    <div className="flex-1">
                                                        <label className="block text-sm font-medium text-gray-700 mb-1">Color 2</label>
                                                        <div className="flex items-center border border-gray-300 rounded-lg p-1 h-[42px]">
                                                            <input
                                                                type="color"
                                                                value={gradientColor2}
                                                                onChange={(e) => setGradientColor2(e.target.value)}
                                                                className="w-full h-full rounded cursor-pointer border-none p-0 bg-transparent"
                                                            />
                                                        </div>
                                                    </div>
                                                </div>
                                                <div>
                                                    <label className="block text-sm font-medium text-gray-700 mb-1">
                                                        Angle: {gradientAngle}°
                                                    </label>
                                                    <input
                                                        type="range"
                                                        min="0"
                                                        max="360"
                                                        value={gradientAngle}
                                                        onChange={(e) => setGradientAngle(Number(e.target.value))}
                                                        className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-blue-600"
                                                    />
                                                </div>
                                            </div>
                                        )}
                                    </div>

                                    {/* Preview */}
                                    <div className="mt-4 p-4 border rounded-lg bg-gray-50 flex items-center justify-center min-h-[100px] overflow-hidden">
                                        <p
                                            style={{
                                                fontFamily: fontFamily,
                                                fontSize: `${Math.min(fontSize, 40)}px`, // Cap preview size
                                                color: useGradient ? 'transparent' : color,
                                                backgroundImage: useGradient
                                                    ? `linear-gradient(${gradientAngle}deg, ${gradientColor1}, ${gradientColor2})`
                                                    : 'none',
                                                WebkitBackgroundClip: useGradient ? 'text' : 'unset',
                                                backgroundClip: useGradient ? 'text' : 'unset',
                                                fontWeight: isBold ? 'bold' : 'normal',
                                                fontStyle: isItalic ? 'italic' : 'normal',
                                                textAlign: 'center',
                                                wordBreak: 'break-word'
                                            }}
                                        >
                                            {textValue || "Preview Text"}
                                        </p>
                                    </div>

                                    {success && (
                                        <div className="bg-green-100 text-green-700 p-3 rounded-lg flex items-center space-x-2">
                                            <CheckCircle className="w-4 h-4" />
                                            <span className="text-sm">{success}</span>
                                        </div>
                                    )}

                                    <div className="flex justify-end pt-2">
                                        <button
                                            type="submit"
                                            disabled={!textValue.trim()}
                                            className={`w-full px-4 py-3 ${theme.button} ${theme.buttonHover} rounded-xl font-medium transition-colors disabled:opacity-50`}
                                        >
                                            Add Text
                                        </button>
                                    </div>
                                </form>
                            ) : activeTab === 'image' ? (
                                <form onSubmit={handleImageSubmit} className="space-y-4">
                                    {/* Field Name */}
                                    <div>
                                        <label className={`block text-sm font-medium ${theme.text} mb-1`}>Field Name (Label)</label>
                                        <input
                                            type="text"
                                            value={fieldName}
                                            onChange={(e) => setFieldName(e.target.value)}
                                            className={`w-full border ${theme.border} ${theme.input} rounded-xl py-2.5 px-3 ${theme.inputFocus} outline-none transition`}
                                            placeholder="e.g. Profile Photo, Logo"
                                        />
                                        <p className={`text-xs ${theme.textMuted} mt-1`}>This will be the label shown to users when editing.</p>
                                    </div>

                                    {/* Image Upload */}
                                    <div>
                                        <label className={`block text-sm font-medium ${theme.text} mb-2`}>Upload Image</label>
                                        <div className="flex items-center justify-center w-full">
                                            <label className={`flex flex-col items-center justify-center w-full h-48 border-2 border-dashed ${isDark ? 'border-amber-500/30 bg-amber-500/5 hover:bg-amber-500/10' : 'border-amber-400/50 bg-amber-50 hover:bg-amber-100'} rounded-xl cursor-pointer transition-colors`}>
                                                {imagePreview ? (
                                                    <div className="relative w-full h-full p-2">
                                                        <img
                                                            src={imagePreview}
                                                            alt="Preview"
                                                            className="w-full h-full object-contain"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={(e) => { e.preventDefault(); removeImage(); }}
                                                            className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 shadow-md hover:bg-red-600 transition"
                                                        >
                                                            <X className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                                        <Upload className={`w-8 h-8 ${isDark ? 'text-amber-400' : 'text-amber-500'} mb-2`} />
                                                        <p className={`mb-2 text-sm ${theme.text}`}>
                                                            <span className="font-semibold">Click to upload</span>
                                                        </p>
                                                        <p className={`text-xs ${theme.textMuted}`}>PNG, JPG up to 5MB</p>
                                                    </div>
                                                )}
                                                <input
                                                    type="file"
                                                    ref={fileInputRef}
                                                    accept="image/*"
                                                    onChange={handleImageChange}
                                                    className="hidden"
                                                />
                                            </label>
                                        </div>
                                    </div>

                                    {/* Feedback */}
                                    {error && (
                                        <div className="bg-red-100 text-red-700 p-3 rounded-lg flex items-center space-x-2">
                                            <XCircle className="w-4 h-4" />
                                            <span className="text-sm">{error}</span>
                                        </div>
                                    )}
                                    {success && (
                                        <div className="bg-green-100 text-green-700 p-3 rounded-lg flex items-center space-x-2">
                                            <CheckCircle className="w-4 h-4" />
                                            <span className="text-sm">{success}</span>
                                        </div>
                                    )}
                                    {uploadProgress && (
                                        <div className="bg-blue-100 text-blue-700 p-3 rounded-lg">
                                            <span className="text-sm">{uploadProgress}</span>
                                        </div>
                                    )}

                                    <div className="flex justify-end pt-2">
                                        <button
                                            type="submit"
                                            disabled={isSubmitting || !imageFile}
                                            className={`w-full px-4 py-3 ${theme.button} ${theme.buttonHover} rounded-xl font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2`}
                                        >
                                            {isSubmitting ? (
                                                <>
                                                    <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-current"></div>
                                                    <span>Uploading...</span>
                                                </>
                                            ) : (
                                                <span>Add Image</span>
                                            )}
                                        </button>
                                    </div>
                                </form>
                            ) : (
                                <form onSubmit={handleStickerSubmit} className="space-y-4">
                                    <div className={`${isDark ? 'bg-amber-500/10 border-amber-500/20' : 'bg-amber-50 border-amber-100'} border rounded-xl p-3 mb-4`}>
                                        <p className={`text-sm ${isDark ? 'text-amber-400' : 'text-amber-800'} flex items-start gap-2`}>
                                            <StickerIcon className="w-4 h-4 mt-0.5" />
                                            Stickers are decorative overlays that sit on top of other elements. They don't have field names because they aren't meant to be edited by users.
                                        </p>
                                    </div>

                                    {/* Sticker Upload */}
                                    <div>
                                        <label className={`block text-sm font-medium ${theme.text} mb-2`}>Upload Sticker</label>
                                        <div className="flex items-center justify-center w-full">
                                            <label className={`flex flex-col items-center justify-center w-full h-48 border-2 border-dashed ${isDark ? 'border-amber-500/30 bg-amber-500/5 hover:bg-amber-500/10' : 'border-amber-400/50 bg-amber-50 hover:bg-amber-100'} rounded-xl cursor-pointer transition-colors`}>
                                                {imagePreview ? (
                                                    <div className="relative w-full h-full p-2">
                                                        <img
                                                            src={imagePreview}
                                                            alt="Preview"
                                                            className="w-full h-full object-contain"
                                                        />
                                                        <button
                                                            type="button"
                                                            onClick={(e) => { e.preventDefault(); removeImage(); }}
                                                            className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 shadow-md hover:bg-red-600 transition"
                                                        >
                                                            <X className="w-4 h-4" />
                                                        </button>
                                                    </div>
                                                ) : (
                                                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                                        <Upload className={`w-8 h-8 ${isDark ? 'text-amber-400' : 'text-amber-500'} mb-2`} />
                                                        <p className={`mb-2 text-sm ${theme.text}`}>
                                                            <span className="font-semibold">Click to upload sticker</span>
                                                        </p>
                                                        <p className={`text-xs ${theme.textMuted}`}>PNG (transparent) recommended</p>
                                                    </div>
                                                )}
                                                <input
                                                    type="file"
                                                    ref={fileInputRef}
                                                    accept="image/*"
                                                    onChange={handleImageChange}
                                                    className="hidden"
                                                />
                                            </label>
                                        </div>
                                    </div>

                                    {/* Feedback */}
                                    {error && (
                                        <div className="bg-red-500/10 text-red-500 p-3 rounded-xl flex items-center space-x-2">
                                            <XCircle className="w-4 h-4" />
                                            <span className="text-sm">{error}</span>
                                        </div>
                                    )}
                                    {success && (
                                        <div className="bg-green-500/10 text-green-500 p-3 rounded-xl flex items-center space-x-2">
                                            <CheckCircle className="w-4 h-4" />
                                            <span className="text-sm">{success}</span>
                                        </div>
                                    )}
                                    {uploadProgress && (
                                        <div className={`${isDark ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-100 text-amber-700'} p-3 rounded-xl`}>
                                            <span className="text-sm">{uploadProgress}</span>
                                        </div>
                                    )}

                                    <div className="flex justify-end pt-2">
                                        <button
                                            type="submit"
                                            disabled={isSubmitting || !imageFile}
                                            className={`w-full px-4 py-3 ${theme.button} ${theme.buttonHover} rounded-xl font-medium transition-colors disabled:opacity-50 flex items-center justify-center gap-2`}
                                        >
                                            {isSubmitting ? (
                                                <>
                                                    <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-current"></div>
                                                    <span>Uploading...</span>
                                                </>
                                            ) : (
                                                <span>Add Sticker</span>
                                            )}
                                        </button>
                                    </div>
                                </form>
                            )}
                        </div>
                    </>
                )}
            </div>
        </div >
    );
}
