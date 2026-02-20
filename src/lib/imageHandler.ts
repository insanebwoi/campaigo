/**
 * Image Handler - Simple Fallback System
 * 
 * 1. Try to load image locally (base64)
 * 2. If it shows successfully - use it
 * 3. If it fails - upload to storage and use storage URL
 */

import { uploadToStorage } from './storage';

// Configuration
export const IMAGE_CONFIG = {
    MAX_FILE_SIZE: 2 * 1024 * 1024, // 2MB in bytes
    MAX_DIMENSION: 1920,
    COMPRESSION_QUALITY: 0.8,
    ALLOWED_TYPES: ['image/jpeg', 'image/png', 'image/gif', 'image/webp'],
};

/**
 * Validates file type
 */
export const validateImage = (file: File): { valid: boolean; error?: { type: string; message: string } } => {
    if (!IMAGE_CONFIG.ALLOWED_TYPES.includes(file.type)) {
        return {
            valid: false,
            error: {
                type: 'invalid_type',
                message: `File type not supported. Use JPG, PNG, GIF, or WEBP.`,
            },
        };
    }

    if (file.size > IMAGE_CONFIG.MAX_FILE_SIZE) {
        return {
            valid: false,
            error: {
                type: 'size_exceeded',
                message: `File too large. Will be compressed.`,
            },
        };
    }

    return { valid: true };
};

/**
 * Compresses an image
 */
export const compressImage = async (file: File): Promise<File> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const url = URL.createObjectURL(file);

        img.onload = () => {
            try {
                let { width, height } = img;
                const maxDim = IMAGE_CONFIG.MAX_DIMENSION;

                if (width > maxDim || height > maxDim) {
                    const scale = maxDim / Math.max(width, height);
                    width = Math.round(width * scale);
                    height = Math.round(height * scale);
                }

                const canvas = document.createElement('canvas');
                canvas.width = width;
                canvas.height = height;

                const ctx = canvas.getContext('2d');
                if (!ctx) {
                    URL.revokeObjectURL(url);
                    resolve(file); // Return original if can't compress
                    return;
                }

                ctx.drawImage(img, 0, 0, width, height);

                canvas.toBlob(
                    (blob) => {
                        URL.revokeObjectURL(url);
                        if (!blob) {
                            resolve(file);
                            return;
                        }
                        const compressedFile = new File([blob], file.name, { type: 'image/jpeg' });
                        resolve(compressedFile);
                    },
                    'image/jpeg',
                    IMAGE_CONFIG.COMPRESSION_QUALITY
                );
            } catch (err) {
                URL.revokeObjectURL(url);
                resolve(file);
            }
        };

        img.onerror = () => {
            URL.revokeObjectURL(url);
            resolve(file);
        };

        img.src = url;
    });
};

/**
 * Convert file to base64
 */
export const fileToBase64 = (file: File): Promise<string> => {
    return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
    });
};

/**
 * Test if image can be displayed
 */
const canDisplayImage = (src: string): Promise<boolean> => {
    return new Promise((resolve) => {
        const img = new Image();
        const timeout = setTimeout(() => {
            img.src = '';
            resolve(false);
        }, 3000);

        img.onload = () => {
            clearTimeout(timeout);
            resolve(img.width > 0 && img.height > 0);
        };

        img.onerror = () => {
            clearTimeout(timeout);
            resolve(false);
        };

        img.src = src;
    });
};

/**
 * MAIN FUNCTION: Handle image with fallback
 * 
 * - Try local base64 first
 * - If image displays successfully, use it
 * - If not, upload to storage and use storage URL
 */
export const handleImageWithFallback = async (
    file: File,
    storagePath: string,
    options?: {
        onProgress?: (status: string) => void;
    }
): Promise<string> => {
    const { onProgress } = options || {};

    let processedFile = file;

    // Compress if needed
    if (file.size > IMAGE_CONFIG.MAX_FILE_SIZE) {
        onProgress?.('Compressing...');
        processedFile = await compressImage(file);
    }

    // STEP 1: Try local base64
    onProgress?.('Loading...');
    try {
        const base64 = await fileToBase64(processedFile);

        // Check if image can be displayed
        const canShow = await canDisplayImage(base64);

        if (canShow) {
            // SUCCESS - Local image works
            console.log('✓ Image loaded locally');
            return base64;
        }
    } catch (err) {
        console.warn('Local loading failed:', err);
    }

    // STEP 2: Fallback - Upload to storage
    onProgress?.('Uploading...');
    console.log('→ Falling back to storage upload');

    const result = await uploadToStorage(processedFile, storagePath);
    console.log('✓ Image uploaded to storage');

    return result.url;
};

/**
 * Format bytes to readable string
 */
export const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
};

export default {
    handleImageWithFallback,
    compressImage,
    validateImage,
    fileToBase64,
    formatBytes,
    IMAGE_CONFIG,
};
