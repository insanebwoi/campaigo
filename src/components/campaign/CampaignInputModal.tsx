"use client";

import React, { useState, useRef, useEffect } from "react";
import { Campaign, CampaignElement } from "@/types";
import { uploadToStorage } from "@/lib/storage";
import { X, Upload, CheckCircle, XCircle, Crop as CropIcon } from "lucide-react";
import toast from "react-hot-toast";
import Cropper from 'react-easy-crop';
import { getCroppedImg } from '@/lib/cropImage';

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

    const handleFileSelect = (id: string, file: File) => {
        setCurrentImageId(id);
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
        try {
            const path = `/campaign-uploads/${campaign.id}/${Date.now()}-${file.name}`;
            const result = await uploadToStorage(file, path);

            setElements((prev) =>
                prev.map((el) => (el.id === id ? { ...el, src: result.url } : el))
            );
            toast.success("Image uploaded!");
        } catch (error) {
            console.error("Upload error:", error);
            toast.error("Failed to upload image");
        } finally {
            setUploading((prev) => ({ ...prev, [id]: false }));
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        onGenerate(elements);
        onClose();
    };

    const editableElements = elements.filter(el => el.type === 'text' || el.type === 'number' || el.type === 'image');

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl flex flex-col relative">

                {isCropping && imagePreview ? (
                    <div className="absolute inset-0 z-20 bg-white flex flex-col">
                        <div className="flex-1 relative bg-gray-900">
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
                        <div className="p-4 bg-white border-t flex justify-end gap-2">
                            <button
                                onClick={() => setIsCropping(false)}
                                className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={handleCropSave}
                                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                            >
                                Apply & Upload
                            </button>
                        </div>
                    </div>
                ) : null}

                <div className="sticky top-0 z-10 bg-white border-b px-6 py-4 flex justify-between items-center rounded-t-2xl">
                    <h2 className="text-xl font-bold text-gray-900">Customize Campaign</h2>
                    <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
                        <X className="w-6 h-6" />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className="p-6 space-y-6 flex-1 overflow-y-auto">
                    {editableElements.length === 0 ? (
                        <p className="text-gray-500 text-center">No editable fields in this campaign.</p>
                    ) : (
                        editableElements.map((el, index) => (
                            <div key={el.id} className="space-y-2">
                                <label className="block text-sm font-medium text-gray-700">
                                    {el.fieldName || (el.type === 'image' ? `Image ${index + 1}` : `Field ${index + 1} (${el.type})`)}
                                </label>

                                {el.type === 'image' ? (
                                    <div className="flex items-center gap-4">
                                        <div
                                            className="w-20 h-20 border bg-gray-50 flex items-center justify-center cursor-pointer hover:bg-gray-100 transition"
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
                                                <Upload className="w-6 h-6 text-gray-400" />
                                            )}
                                        </div>
                                        <div className="flex-1">
                                            <button
                                                type="button"
                                                onClick={() => fileInputRefs.current[el.id]?.click()}
                                                className="text-sm text-blue-600 hover:text-blue-800 font-medium"
                                                disabled={uploading[el.id]}
                                            >
                                                {uploading[el.id] ? "Uploading..." : "Change Image"}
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
                                            <p className="text-xs text-gray-400 mt-1">Supported: JPG, PNG</p>
                                        </div>
                                    </div>
                                ) : (
                                    <input
                                        type={el.type === 'number' ? 'number' : 'text'}
                                        value={el.value || ''}
                                        onChange={(e) => handleTextChange(el.id, e.target.value)}
                                        className="w-full border border-gray-300 rounded-lg px-4 py-2 focus:ring-2 focus:ring-blue-500 focus:border-transparent outline-none transition text-gray-900 placeholder-gray-500"
                                        placeholder={`Enter ${el.type}...`}
                                    />
                                )}
                            </div>
                        ))
                    )}
                </form>

                <div className="border-t px-6 py-4 bg-gray-50 rounded-b-2xl">
                    <button
                        onClick={handleSubmit}
                        className="w-full bg-blue-600 text-white font-bold py-3 rounded-xl hover:bg-blue-700 transition shadow-lg flex items-center justify-center gap-2"
                    >
                        <CheckCircle className="w-5 h-5" />
                        Generate Image
                    </button>
                </div>
            </div>
        </div>
    );
}
