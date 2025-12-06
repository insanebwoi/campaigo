const STORAGE_API_KEY = 'techno-storage-key-7b930b9a-ab71-497c-9c49-579e7a45b6cc';
const STORAGE_BASE_URL = 'https://storage2.technotalim.com';
const STORAGE_FOLDER = 'website-files/Campaigo/web/images';

export const uploadImage = async (file: File, filename: string, onProgress?: (progress: number) => void): Promise<string> => {
  const MAX_RETRIES = 5;
  let attempt = 0;

  const performUpload = async () => {
    const formData = new FormData();
    formData.append('file', file, filename);
    formData.append('folder_name', STORAGE_FOLDER);

    // Note: fetch doesn't support upload progress natively in all environments easily without streams,
    // but for compatibility and simplicity we'll stick to basic fetch for now. 
    // If progress is critical, we'd keep XHR, but 429 handling is priority.

    const response = await fetch(`${STORAGE_BASE_URL}/upload`, {
      method: 'POST',
      headers: {
        'X-API-KEY': STORAGE_API_KEY,
      },
      body: formData
    });

    if (!response.ok) {
      const error: any = new Error(`Upload failed with status ${response.status}`);
      error.status = response.status;
      error.retryAfter = response.headers.get('Retry-After');
      error.responseBody = await response.text();
      throw error;
    }

    const result = await response.json();
    if (result.error) {
      throw new Error(result.error);
    }
    return result.url;
  };

  while (attempt < MAX_RETRIES) {
    try {
      return await performUpload();
    } catch (err: any) {
      const isRateLimit = err.status === 429 || (err.message && err.message.includes('429'));

      if (isRateLimit) {
        console.error('Storage API Rate Limit Details:', {
          status: err.status,
          retryAfter: err.retryAfter,
          responseBody: err.responseBody,
          attempt: attempt + 1,
          maxRetries: MAX_RETRIES
        });
      }

      if (isRateLimit && attempt < MAX_RETRIES - 1) {
        attempt++;

        let delay = 5000 * Math.pow(1.5, attempt - 1); // Start at 5s

        if (err.retryAfter) {
          const retrySeconds = parseInt(err.retryAfter, 10);
          if (!isNaN(retrySeconds)) {
            delay = retrySeconds * 1000;
          }
        }

        // Add jitter
        const jitter = Math.random() * 2000;
        delay = Math.min(delay + jitter, 60000); // Cap at 60s

        console.warn(`Upload rate limited (429). Retrying in ${Math.round(delay)}ms... (Attempt ${attempt}/${MAX_RETRIES})`);
        await new Promise(resolve => setTimeout(resolve, delay));
        continue;
      }

      // If we've exhausted retries on a 429, provide a helpful message
      if (isRateLimit) {
        throw new Error('Storage service rate limit reached. Please wait a few minutes before uploading more images. Try reducing image size or waiting before the next upload.');
      }

      throw new Error('Image upload failed: ' + err.message);
    }
  }

  throw new Error('Image upload failed after max retries');
};

export const deleteImage = async (key: string): Promise<void> => {
  const formData = new FormData();
  formData.append('key', key);

  try {
    const response = await fetch(`${STORAGE_BASE_URL}/delete_file`, {
      method: 'POST',
      headers: {
        'X-API-KEY': STORAGE_API_KEY,
      },
      body: formData,
    });

    const result = await response.json();
    if (result.error) {
      throw new Error(result.error);
    }
  } catch (err: any) {
    console.warn('Failed to delete image:', err.message, key);
  }
};

export const extractKeyFromUrl = (url: string): string | null => {
  try {
    const containerPrefix = 'https://storage.technotalim.in/55d0f525f33f4a1db5c8f732a0f60fb0:technotalim-public-storage/';
    if (!url.startsWith(containerPrefix)) {
      return null;
    }
    return url.replace(containerPrefix, '');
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

export const uploadToStorage = async (file: File | Blob, path: string): Promise<UploadResult> => {
  let fileToUpload: File;
  if (file instanceof File) {
    fileToUpload = file;
  } else {
    fileToUpload = new File([file], "blob", { type: file.type });
  }

  // Create a unique filename based on the path to avoid collisions in the single folder
  // Remove leading slashes and replace others with dashes
  const sanitizedPath = path.replace(/^\/+/, '').replace(/\//g, '-');
  const timestamp = Date.now();
  const filename = `${sanitizedPath}-${timestamp}-${fileToUpload.name}`;

  const url = await uploadImage(fileToUpload, filename);
  return { url, path: filename };
};
