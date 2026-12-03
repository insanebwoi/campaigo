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
    MAX_FILE_SIZE: 100 * 1024, // 100KB target for Cloudinary
    MAX_DIMENSION: 1200,
    COMPRESSION_QUALITY: 0.7,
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
 * Compresses an image to target size (default: 100KB)
 * Iteratively reduces quality and dimensions until under target.
 */
export const compressImage = async (file: File, targetBytes: number = IMAGE_CONFIG.MAX_FILE_SIZE): Promise<File> => {
    // Skip compression for non-image files (fonts, etc.) and animated/vector formats
    if (!file.type.startsWith('image/') || file.type === 'image/gif' || file.type === 'image/svg+xml') return file;

    // PNG/WebP may be transparent (e.g. circle/star crops). JPEG has no alpha and turns
    // transparent areas black, so keep transparency by encoding to WebP instead.
    const keepAlpha = file.type === 'image/png' || file.type === 'image/webp';
    const outType = keepAlpha ? 'image/webp' : 'image/jpeg';
    const outName = file.name.replace(/\.[^.]+$/, keepAlpha ? '.webp' : '.jpg');

    // If already under target, just resize dimensions if needed
    const img = await loadImage(file);
    let { width, height } = { width: img.naturalWidth, height: img.naturalHeight };
    const maxDim = IMAGE_CONFIG.MAX_DIMENSION;

    if (width > maxDim || height > maxDim) {
        const scale = maxDim / Math.max(width, height);
        width = Math.round(width * scale);
        height = Math.round(height * scale);
    }

    // Try progressively lower quality levels
    const qualities = [0.7, 0.5, 0.35, 0.2, 0.1];
    let scaleFactor = 1;

    for (const quality of qualities) {
        const w = Math.round(width * scaleFactor);
        const h = Math.round(height * scaleFactor);
        const blob = await compressToBlob(img, w, h, quality, outType);

        if (blob && blob.size <= targetBytes) {
            console.log(`✓ Compressed to ${(blob.size / 1024).toFixed(1)}KB (quality=${quality}, ${w}x${h})`);
            return new File([blob], outName, { type: blob.type || outType });
        }
    }

    // If still too large, also reduce dimensions
    for (const dimScale of [0.75, 0.5, 0.35]) {
        const w = Math.round(width * dimScale);
        const h = Math.round(height * dimScale);
        const blob = await compressToBlob(img, w, h, 0.15, outType);

        if (blob && blob.size <= targetBytes) {
            console.log(`✓ Compressed to ${(blob.size / 1024).toFixed(1)}KB (scaled=${dimScale}, ${w}x${h})`);
            return new File([blob], outName, { type: blob.type || outType });
        }
    }

    // Final fallback: aggressive resize + minimum quality
    const finalW = Math.min(width, 600);
    const finalH = Math.round(finalW * (height / width));
    const blob = await compressToBlob(img, finalW, finalH, 0.1, outType);
    if (blob) {
        console.log(`✓ Final compress: ${(blob.size / 1024).toFixed(1)}KB (${finalW}x${finalH})`);
        return new File([blob], outName, { type: blob.type || outType });
    }

    return file; // Give up, return original
};

/** Helper: load an image element from a File */
const loadImage = (file: File): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
        const img = new Image();
        const url = URL.createObjectURL(file);
        img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
        img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Failed to load image')); };
        img.src = url;
    });
};

/** Helper: compress via canvas and return a Blob */
const compressToBlob = (img: HTMLImageElement, width: number, height: number, quality: number, type: string = 'image/jpeg'): Promise<Blob | null> => {
    return new Promise((resolve) => {
        try {
            const canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            const ctx = canvas.getContext('2d');
            if (!ctx) { resolve(null); return; }
            ctx.drawImage(img, 0, 0, width, height);
            canvas.toBlob((blob) => resolve(blob), type, quality);
        } catch {
            resolve(null);
        }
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
