/**
 * Storage Module — Direct Cloudinary Unsigned Upload
 *
 * Uses unsigned upload presets for direct client-to-Cloudinary uploads.
 * No server route needed — the upload preset controls permissions.
 */

const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'dad2eghen';
const UPLOAD_PRESET = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || 'campaigo_uploads';
const CLOUDINARY_FOLDER = 'campaigo';

/**
 * Upload a file directly to Cloudinary using unsigned upload preset.
 * Returns the secure URL of the uploaded asset.
 */
export const uploadImage = async (
  file: File,
  filename: string,
  onProgress?: (progress: number) => void
): Promise<string> => {
  const MAX_RETRIES = 3;
  let attempt = 0;

  const performUpload = async (): Promise<string> => {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('upload_preset', UPLOAD_PRESET);
    formData.append('folder', `${CLOUDINARY_FOLDER}/images`);
    formData.append('public_id', filename.replace(/\.[^.]+$/, '')); // strip extension

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`,
      {
        method: 'POST',
        body: formData,
      }
    );

    if (!response.ok) {
      const errorBody = await response.text();
      console.error('Cloudinary upload error:', errorBody);
      const error: any = new Error(`Upload failed with status ${response.status}`);
      error.status = response.status;
      error.responseBody = errorBody;
      throw error;
    }

    const result = await response.json();
    if (result.error) {
      throw new Error(result.error.message || result.error);
    }

    onProgress?.(100);
    return result.secure_url;
  };

  while (attempt < MAX_RETRIES) {
    try {
      return await performUpload();
    } catch (err: any) {
      const isRateLimit = err.status === 429;

      if (isRateLimit && attempt < MAX_RETRIES - 1) {
        attempt++;
        const delay = 3000 * Math.pow(2, attempt - 1) + Math.random() * 1000;
        console.warn(
          `Upload rate limited. Retrying in ${Math.round(delay)}ms... (Attempt ${attempt}/${MAX_RETRIES})`
        );
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }

      if (isRateLimit) {
        throw new Error(
          'Upload rate limit reached. Please wait a moment before uploading more files.'
        );
      }

      throw new Error('Image upload failed: ' + err.message);
    }
  }

  throw new Error('Image upload failed after max retries');
};

/**
 * Delete an image from Cloudinary.
 * Note: Deletion requires signed requests - logged as warning only.
 */
export const deleteImage = async (publicIdOrUrl: string): Promise<void> => {
  // Unsigned presets can't delete — just log
  console.warn('Image deletion requires signed API access. Skipping delete for:', publicIdOrUrl);
};

/**
 * Extract a Cloudinary public_id from a secure_url.
 * Example: https://res.cloudinary.com/dad2eghen/image/upload/v123/campaigo/images/file.png
 * Returns: campaigo/images/file
 */
const extractPublicIdFromUrl = (url: string): string | null => {
  try {
    if (!url.includes('cloudinary.com')) return null;
    const match = url.match(/\/upload\/v\d+\/(.+?)(?:\.\w+)?$/);
    return match ? match[1] : null;
  } catch {
    return null;
  }
};

/**
 * Extract a key/identifier from a URL.
 * Works with both old technotalim URLs and new Cloudinary URLs.
 */
export const extractKeyFromUrl = (url: string): string | null => {
  try {
    if (url.includes('cloudinary.com')) {
      return extractPublicIdFromUrl(url);
    }

    // Legacy technotalim URLs
    const containerPrefix =
      'https://storage.technotalim.in/55d0f525f33f4a1db5c8f732a0f60fb0:technotalim-public-storage/';
    if (url.startsWith(containerPrefix)) {
      return url.replace(containerPrefix, '');
    }

    return null;
  } catch (err: any) {
    console.warn('Error extracting key from URL:', err.message);
    return null;
  }
};

// Adapter for existing code
export interface UploadResult {
  url: string;
  path: string;
}

/**
 * Upload a file to Cloudinary storage.
 * Images are auto-compressed to <100KB before upload.
 * This is the primary function used across the app.
 */
export const uploadToStorage = async (
  file: File | Blob,
  path: string
): Promise<UploadResult> => {
  let fileToUpload: File;
  if (file instanceof File) {
    fileToUpload = file;
  } else {
    fileToUpload = new File([file], 'blob', { type: file.type });
  }

  // Auto-compress images before uploading. Visitor photos end up in the final printed/shared
  // image, so they get a larger budget than editor assets.
  const targetBytes = path.includes('public-uploads') ? 500 * 1024 : 100 * 1024;
  if (fileToUpload.type.startsWith('image/') && fileToUpload.size > targetBytes) {
    try {
      const { compressImage } = await import('./imageHandler');
      console.log(`Compressing image: ${(fileToUpload.size / 1024).toFixed(1)}KB → target <${targetBytes / 1024}KB`);
      fileToUpload = await compressImage(fileToUpload, targetBytes);
      console.log(`After compression: ${(fileToUpload.size / 1024).toFixed(1)}KB`);
    } catch (err) {
      console.warn('Compression failed, uploading original:', err);
    }
  }

  // Determine the Cloudinary sub-folder from the path
  let folder = CLOUDINARY_FOLDER;
  if (path.includes('templates')) folder = `${CLOUDINARY_FOLDER}/templates`;
  else if (path.includes('fonts')) folder = `${CLOUDINARY_FOLDER}/fonts`;
  else if (path.includes('stickers')) folder = `${CLOUDINARY_FOLDER}/stickers`;
  else if (path.includes('public-uploads')) folder = `${CLOUDINARY_FOLDER}/public-uploads`;
  else if (path.includes('images')) folder = `${CLOUDINARY_FOLDER}/images`;
  else if (path.includes('campaign')) folder = `${CLOUDINARY_FOLDER}/campaigns`;
  else folder = `${CLOUDINARY_FOLDER}/uploads`;

  // Create a unique public_id
  const sanitizedPath = path.replace(/^\/+/, '').replace(/\//g, '-');
  const timestamp = Date.now();
  const publicId = `${sanitizedPath}-${timestamp}`;

  const formData = new FormData();
  formData.append('file', fileToUpload);
  formData.append('upload_preset', UPLOAD_PRESET);
  formData.append('folder', folder);
  formData.append('public_id', publicId);

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`,
    {
      method: 'POST',
      body: formData,
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    console.error('Cloudinary upload failed:', errorText);
    throw new Error(`Upload failed: ${errorText}`);
  }

  const result = await response.json();
  if (result.error) {
    throw new Error(result.error.message || result.error);
  }

  return { url: result.secure_url, path: result.public_id || publicId };
};
