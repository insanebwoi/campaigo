"use client";

import React, { useState, useEffect } from 'react';
import { uploadToStorage } from '@/lib/storage';
import { addDoc, collection } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { X, Image as ImageIcon, CheckCircle, XCircle, Upload } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

interface ImageUploadFormProps {
    onSubmit: () => void;
    onCancel: () => void;
}

const ImageUploadForm: React.FC<ImageUploadFormProps> = ({ onSubmit, onCancel }) => {
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    // New state variables for Page Name and Section Name
    const [pageName, setPageName] = useState('');
    const [sectionName, setSectionName] = useState('');
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imagePreview, setImagePreview] = useState<string>('');
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState<string | null>(null);
    const [uploadProgress, setUploadProgress] = useState<string | null>(null);
    const { user } = useAuth();

    // Cleanup object URLs on unmount
    useEffect(() => {
        return () => {
            if (imagePreview && !imagePreview.startsWith('http')) {
                URL.revokeObjectURL(imagePreview);
            }
        };
    }, [imagePreview]);

    const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0] || null;
        setImageFile(file);
        if (file) {
            if (imagePreview && !imagePreview.startsWith('http')) {
                URL.revokeObjectURL(imagePreview);
            }
            setImagePreview(URL.createObjectURL(file));
        } else {
            setImagePreview('');
        }
    };

    const removeImage = () => {
        setImageFile(null);
        if (imagePreview && !imagePreview.startsWith('http')) {
            URL.revokeObjectURL(imagePreview);
        }
        setImagePreview('');
    };

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setError(null);
        setSuccess(null);
        setUploadProgress(null);

        try {
            // Validate required fields - only title is required now
            if (!title) throw new Error('Title is required.');

            setIsSubmitting(true);
            const timestamp = Date.now();

            let imageUrl = '';

            // Upload image if provided
            if (imageFile) {
                setUploadProgress('Uploading image...');
                // Use uploadToStorage from lib
                // Path: /gallery-uploads/{timestamp}-{filename}
                const path = `/gallery-uploads/${timestamp}-${imageFile.name}`;
                const result = await uploadToStorage(imageFile, path);
                imageUrl = result.url;
            }

            // Save to Firestore
            setUploadProgress('Saving image details...');
            await addDoc(collection(db, 'images'), {
                title,
                description,
                imageUrl, // Will be empty string if no image was uploaded
                // Add the new fields to the Firestore document
                pageName,
                sectionName,
                createdAt: new Date(),
                updatedAt: new Date(),
                uploadedBy: user?.uid || 'anonymous'
            });

            setSuccess('Image uploaded successfully!');

            // Reset form after success
            setTimeout(() => {
                onSubmit();
            }, 1500);

        } catch (err: any) {
            setError(err.message);
        } finally {
            setIsSubmitting(false);
            setUploadProgress(null);
        }
    };

    return (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-2 sm:p-4 overflow-y-auto">
            <div className="bg-white rounded-2xl sm:rounded-3xl max-w-full w-full max-h-[90vh] overflow-y-auto relative">
                {/* Fixed Header */}
                <div className="sticky top-0 z-10 bg-white border-b border-gray-200 px-4 sm:px-6 py-3 sm:py-4 rounded-t-2xl sm:rounded-t-3xl">
                    <div className="flex justify-between items-center">
                        <h2 className="text-xl sm:text-2xl md:text-3xl font-bold text-[#0046A3]">
                            Upload New Image
                        </h2>
                        <button
                            onClick={onCancel}
                            className="text-[#0046A3] hover:text-[#F57C00] transition-colors"
                        >
                            <X className="w-6 h-6 sm:w-8 sm:h-8" />
                        </button>
                    </div>
                </div>

                <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6 p-4 sm:p-6 md:p-8">
                    {/* Title */}
                    <div className="mb-4 sm:mb-6">
                        <label className="block text-sm font-medium text-[#0046A3] mb-1 sm:mb-2">Title *</label>
                        <input
                            type="text"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            className="w-full border border-gray-300 rounded-lg sm:rounded-xl py-2 sm:py-3 px-3 sm:px-5 focus:outline-none focus:ring-2 focus:ring-[#F57C00]"
                            placeholder="Enter image title"
                            required
                        />
                    </div>

                    {/* Page Name */}
                    <div className="mb-4 sm:mb-6">
                        <label className="block text-sm font-medium text-[#0046A3] mb-1 sm:mb-2">Page Name</label>
                        <input
                            type="text"
                            value={pageName}
                            onChange={(e) => setPageName(e.target.value)}
                            className="w-full border border-gray-300 rounded-lg sm:rounded-xl py-2 sm:py-3 px-3 sm:px-5 focus:outline-none focus:ring-2 focus:ring-[#F57C00]"
                            placeholder="e.g., Home, About Us, Contact"
                        />
                    </div>

                    {/* Section Name */}
                    <div className="mb-4 sm:mb-6">
                        <label className="block text-sm font-medium text-[#0046A3] mb-1 sm:mb-2">Section Name</label>
                        <input
                            type="text"
                            value={sectionName}
                            onChange={(e) => setSectionName(e.target.value)}
                            className="w-full border border-gray-300 rounded-lg sm:rounded-xl py-2 sm:py-3 px-3 sm:px-5 focus:outline-none focus:ring-2 focus:ring-[#F57C00]"
                            placeholder="e.g., Hero Section, Gallery, Testimonials"
                        />
                    </div>

                    {/* Description */}
                    <div className="mb-4 sm:mb-6">
                        <label className="block text-sm font-medium text-[#0046A3] mb-1 sm:mb-2">Description</label>
                        <textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="w-full border border-gray-300 rounded-lg sm:rounded-xl py-2 sm:py-3 px-3 sm:px-5 focus:outline-none focus:ring-2 focus:ring-[#F57C00]"
                            rows={3}
                            placeholder="Enter image description"
                        />
                    </div>

                    {/* Image Upload */}
                    <div className="mb-4 sm:mb-6">
                        <label className="block text-sm font-medium text-[#0046A3] mb-1 sm:mb-2">Image</label>
                        <div className="flex items-center justify-center w-full">
                            <label className="flex flex-col items-center justify-center w-full h-48 sm:h-64 border-2 border-dashed border-gray-300 rounded-lg sm:rounded-xl cursor-pointer bg-gray-50 hover:bg-gray-100">
                                {imagePreview ? (
                                    <div className="relative w-full h-full">
                                        <img
                                            src={imagePreview}
                                            alt="Preview"
                                            className="w-full h-full object-contain p-2"
                                        />
                                        <button
                                            type="button"
                                            onClick={removeImage}
                                            className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 opacity-80 hover:opacity-100"
                                        >
                                            <X className="w-4 h-4" />
                                        </button>
                                    </div>
                                ) : (
                                    <div className="flex flex-col items-center justify-center pt-5 pb-6">
                                        <Upload className="w-8 h-8 sm:w-10 sm:h-10 text-gray-400 mb-2" />
                                        <p className="mb-2 text-sm text-gray-500">
                                            <span className="font-semibold">Click to upload</span> or drag and drop
                                        </p>
                                        <p className="text-xs text-gray-500">PNG, JPG, GIF up to 10MB (optional)</p>
                                    </div>
                                )}
                                <input
                                    type="file"
                                    accept="image/*"
                                    onChange={handleImageChange}
                                    className="hidden"
                                />
                            </label>
                        </div>
                    </div>

                    {/* Form Feedback */}
                    {error && (
                        <div className="bg-red-100 text-red-700 p-3 sm:p-4 rounded-lg sm:rounded-xl flex items-center space-x-2">
                            <XCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                            <span className="text-sm">{error}</span>
                        </div>
                    )}
                    {success && (
                        <div className="bg-green-100 text-green-700 p-3 sm:p-4 rounded-lg sm:rounded-xl flex items-center space-x-2">
                            <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5" />
                            <span className="text-sm">{success}</span>
                        </div>
                    )}
                    {uploadProgress && (
                        <div className="bg-blue-100 text-blue-700 p-3 sm:p-4 rounded-lg sm:rounded-xl">
                            <span className="text-sm">{uploadProgress}</span>
                        </div>
                    )}

                    {/* Form Actions */}
                    <div className="flex justify-end space-x-3 sm:space-x-4 pt-4">
                        <button
                            type="button"
                            onClick={onCancel}
                            className="px-4 sm:px-6 py-2 sm:py-3 border border-gray-300 rounded-lg sm:rounded-xl text-[#0046A3] hover:bg-gray-50 transition-colors text-sm"
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="px-4 sm:px-6 py-2 sm:py-3 bg-gradient-to-r from-[#F57C00] to-[#FFA726] text-white rounded-lg sm:rounded-xl hover:from-[#E65100] hover:to-[#FF9800] transition-all flex items-center space-x-2 disabled:opacity-50 text-sm"
                        >
                            {isSubmitting ? (
                                <>
                                    <div className="animate-spin rounded-full h-4 w-4 border-t-2 border-white"></div>
                                    <span>Saving...</span>
                                </>
                            ) : (
                                <span>Save Details</span>
                            )}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default ImageUploadForm;
