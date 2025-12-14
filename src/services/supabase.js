// Supabase configuration and file upload utilities
import { createClient } from '@supabase/supabase-js';
import { Platform } from 'react-native';
import { decode } from 'base64-arraybuffer';

// Supabase configuration - Using your API keys from screenshots
const supabaseUrl = 'https://poragfjzktnjdgtqbuko.supabase.co';
const supabaseKey = 'sb_publishable_VwP2YskF5UBGWK3Yx1z0gA_pT88v1g5';

export const supabase = createClient(supabaseUrl, supabaseKey);

// Storage bucket names - matching your Supabase buckets
export const BUCKETS = {
    AVATARS: 'profileImages',
    CHAT_IMAGES: 'descussions_pictures',
    VOICE_MESSAGES: 'voice_messages',
    FILES: 'chat_files',
};

/**
 * Read file as base64 on mobile using expo-file-system/legacy
 * Used only for file and voice uploads (not images - images use ImagePicker's base64)
 * @param {string} uri - Local file URI
 * @returns {Promise<string>} - Base64 string
 */
async function readFileAsBase64Mobile(uri) {
    // Dynamic import of legacy API to avoid triggering deprecation in newer code paths
    const FileSystem = await import('expo-file-system/legacy');
    const base64 = await FileSystem.readAsStringAsync(uri, {
        encoding: FileSystem.EncodingType.Base64,
    });
    return base64;
}


/**
 * Upload an image to Supabase storage
 * Works on both web (fetch+blob) and mobile (base64 from ImagePicker)
 * @param {string} uriOrBase64 - Local URI (web) or base64 string (mobile)
 * @param {string} bucket - Bucket name
 * @param {string} fileName - Desired filename
 * @param {function} onProgress - Progress callback (0-100)
 * @param {boolean} isBase64 - Whether the input is base64 string (true for mobile)
 * @returns {Promise<{url: string|null, error: Error|null}>}
 */
export async function uploadImage(uriOrBase64, bucket, fileName, onProgress = null, isBase64 = false) {
    try {
        const fileNameWithExt = fileName.includes('.') ? fileName : `${fileName}.jpg`;

        if (onProgress) {
            onProgress(10);
        }

        let uploadData;
        let contentType = 'image/jpeg';

        if (isBase64) {
            // Mobile: base64 string provided directly from ImagePicker
            if (onProgress) {
                onProgress(30);
            }
            // Convert base64 to ArrayBuffer for Supabase upload
            uploadData = decode(uriOrBase64);
            if (onProgress) {
                onProgress(60);
            }
        } else {
            // Web: Use fetch + blob approach
            const response = await fetch(uriOrBase64);
            if (!response.ok) {
                throw new Error('Failed to fetch image');
            }
            if (onProgress) {
                onProgress(40);
            }
            uploadData = await response.blob();
            contentType = uploadData.type || 'image/jpeg';
            if (onProgress) {
                onProgress(60);
            }
        }

        // Upload to Supabase storage
        const { error: uploadError } = await supabase.storage
            .from(bucket)
            .upload(fileNameWithExt, uploadData, {
                contentType: contentType,
                upsert: true,
            });

        if (uploadError) {
            throw uploadError;
        }

        if (onProgress) {
            onProgress(90);
        }

        // Get public URL with cache busting
        const { data } = supabase.storage.from(bucket).getPublicUrl(fileNameWithExt);
        const publicUrl = `${data.publicUrl}?t=${Date.now()}`;

        if (onProgress) {
            onProgress(100);
        }

        return { url: publicUrl, error: null };
    } catch (error) {
        console.error('Error uploading image:', error);
        return { url: null, error: error };
    }
}

/**
 * Upload a file (PDF, document, etc.) to Supabase storage
 * Works on both web (fetch+blob) and mobile (expo-file-system File + base64)
 */
export async function uploadFile(uri, bucket, fileName, mimeType, onProgress = null) {
    try {
        if (onProgress) {
            onProgress(10);
        }

        let uploadData;
        let contentType = mimeType || 'application/octet-stream';

        if (Platform.OS === 'web') {
            // Web: Use fetch + blob approach
            const response = await fetch(uri);
            if (!response.ok) {
                throw new Error('Failed to fetch file');
            }
            if (onProgress) {
                onProgress(40);
            }
            uploadData = await response.blob();
            contentType = mimeType || uploadData.type || 'application/octet-stream';
        } else {
            // Mobile (iOS/Android): Use new expo-file-system File class
            if (onProgress) {
                onProgress(20);
            }
            const base64 = await readFileAsBase64Mobile(uri);
            if (onProgress) {
                onProgress(40);
            }
            // Convert base64 to ArrayBuffer for Supabase upload
            uploadData = decode(base64);
        }

        if (onProgress) {
            onProgress(60);
        }

        const { error: uploadError } = await supabase.storage
            .from(bucket)
            .upload(fileName, uploadData, {
                contentType: contentType,
                upsert: true,
            });

        if (uploadError) {
            throw uploadError;
        }

        if (onProgress) {
            onProgress(90);
        }

        const { data } = supabase.storage.from(bucket).getPublicUrl(fileName);
        const publicUrl = `${data.publicUrl}?t=${Date.now()}`;

        if (onProgress) {
            onProgress(100);
        }

        return { url: publicUrl, error: null };
    } catch (error) {
        console.error('Error uploading file:', error);
        return { url: null, error: error };
    }
}

/**
 * Upload voice message to Supabase storage
 * Works on both web (fetch+blob) and mobile (expo-file-system File + base64)
 */
export async function uploadVoiceMessage(uri, fileName, onProgress = null) {
    try {
        if (onProgress) {
            onProgress(10);
        }

        let uploadData;
        const contentType = 'audio/m4a';

        if (Platform.OS === 'web') {
            // Web: Use fetch + blob approach
            const response = await fetch(uri);
            if (!response.ok) {
                throw new Error('Failed to fetch audio file');
            }
            if (onProgress) {
                onProgress(40);
            }
            uploadData = await response.blob();
        } else {
            // Mobile (iOS/Android): Use new expo-file-system File class
            if (onProgress) {
                onProgress(20);
            }
            const base64 = await readFileAsBase64Mobile(uri);
            if (onProgress) {
                onProgress(40);
            }
            // Convert base64 to ArrayBuffer for Supabase upload
            uploadData = decode(base64);
        }

        if (onProgress) {
            onProgress(60);
        }

        const { error: uploadError } = await supabase.storage
            .from(BUCKETS.VOICE_MESSAGES)
            .upload(fileName, uploadData, {
                contentType: contentType,
                upsert: true,
            });

        if (uploadError) {
            throw uploadError;
        }

        if (onProgress) {
            onProgress(90);
        }

        const { data } = supabase.storage
            .from(BUCKETS.VOICE_MESSAGES)
            .getPublicUrl(fileName);

        if (onProgress) {
            onProgress(100);
        }

        return { url: `${data.publicUrl}?t=${Date.now()}`, error: null };
    } catch (error) {
        console.error('Error uploading voice message:', error);
        return { url: null, error: error };
    }
}

/**
 * Delete a file from Supabase storage
 */
export async function deleteFile(bucket, fileName) {
    try {
        const { error } = await supabase.storage.from(bucket).remove([fileName]);
        if (error) {
            throw error;
        }
        return { success: true, error: null };
    } catch (error) {
        console.error('Error deleting file:', error);
        return { success: false, error: error };
    }
}

/**
 * Get a signed URL for private files
 */
export async function getSignedUrl(bucket, fileName) {
    try {
        const { data, error } = await supabase.storage
            .from(bucket)
            .createSignedUrl(fileName, 3600); // 1 hour

        if (error) {
            throw error;
        }

        return { url: data.signedUrl, error: null };
    } catch (error) {
        console.error('Error getting signed URL:', error);
        return { url: null, error: error };
    }
}
