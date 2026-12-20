import {
  deleteObject,
  getDownloadURL,
  ref,
  uploadBytesResumable,
} from 'firebase/storage';
import { storage } from '../firebase';

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024; // 5 MB
export const MAX_ATTACHMENT_BYTES = 15 * 1024 * 1024; // 15 MB

export const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
];

export const ALLOWED_ATTACHMENT_TYPES = [
  ...ALLOWED_IMAGE_TYPES,
  'application/pdf',
  'application/zip',
  'application/x-zip-compressed',
  'text/plain',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
];

export interface UploadResult {
  url: string;
  path: string;
  fileName: string;
  sizeLabel: string;
  contentType: string;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const kb = bytes / 1024;
  if (kb < 1024) return `${Math.max(1, Math.round(kb))} KB`;
  return `${(kb / 1024).toFixed(1)} MB`;
}

export function sanitizeFileName(name: string): string {
  return name.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80);
}

export function validateUploadFile(
  file: File,
  kind: 'image' | 'attachment',
): string | null {
  if (kind === 'image') {
    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      return 'Please select a valid image (JPG, PNG, WebP, or GIF).';
    }
    if (file.size > MAX_IMAGE_BYTES) {
      return `Image must be under 5 MB (selected: ${formatBytes(file.size)}).`;
    }
    return null;
  }

  if (!ALLOWED_ATTACHMENT_TYPES.includes(file.type)) {
    return 'Allowed formats: images, PDF, ZIP, DOCX, or TXT.';
  }
  if (file.size > MAX_ATTACHMENT_BYTES) {
    return `Attachment must be under 15 MB (selected: ${formatBytes(file.size)}).`;
  }
  return null;
}

async function compressImageIfNeeded(file: File, maxDimension = 1280): Promise<Blob> {
  if (!ALLOWED_IMAGE_TYPES.includes(file.type) || file.type === 'image/gif') {
    return file;
  }
  // Skip re-encoding already tiny images
  if (file.size < 180 * 1024) {
    return file;
  }

  return new Promise((resolve) => {
    const img = new Image();
    const objectUrl = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      let { width, height } = img;
      if (width <= maxDimension && height <= maxDimension) {
        resolve(file);
        return;
      }
      if (width > height) {
        height = Math.round((height * maxDimension) / width);
        width = maxDimension;
      } else {
        width = Math.round((width * maxDimension) / height);
        height = maxDimension;
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => resolve(blob || file),
        file.type === 'image/png' ? 'image/png' : 'image/webp',
        0.82,
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(file);
    };
    img.src = objectUrl;
  });
}

function mapStorageError(err: unknown): string {
  const code = (err as { code?: string })?.code || '';
  if (code === 'storage/unauthorized') {
    return 'Upload blocked by Storage permissions. Make sure you are signed in and Firebase Storage rules are deployed.';
  }
  if (code === 'storage/canceled') {
    return 'Upload was cancelled.';
  }
  if (code === 'storage/quota-exceeded') {
    return 'Firebase Storage quota reached. Try again later or remove unused files.';
  }
  if (code === 'storage/unknown' || code === 'storage/bucket-not-found') {
    return 'Firebase Storage bucket is not active yet. Enable Storage in the Firebase Console and deploy storage.rules.';
  }
  return err instanceof Error ? err.message : 'Upload failed. Please try again.';
}

export async function uploadFileWithProgress(params: {
  file: File;
  storagePath: string;
  kind: 'image' | 'attachment';
  onProgress?: (percent: number) => void;
}): Promise<UploadResult> {
  const { file, storagePath, kind, onProgress } = params;
  const validationError = validateUploadFile(file, kind);
  if (validationError) {
    throw new Error(validationError);
  }

  const payload =
    kind === 'image' ? await compressImageIfNeeded(file) : file;
  const contentType =
    payload instanceof File ? payload.type : payload.type || file.type;

  const storageRef = ref(storage, storagePath);
  return new Promise((resolve, reject) => {
    const task = uploadBytesResumable(storageRef, payload, { contentType });

    task.on(
      'state_changed',
      (snapshot) => {
        const pct = snapshot.totalBytes
          ? Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100)
          : 0;
        onProgress?.(pct);
      },
      (error) => reject(new Error(mapStorageError(error))),
      async () => {
        try {
          const url = await getDownloadURL(task.snapshot.ref);
          resolve({
            url,
            path: storagePath,
            fileName: file.name,
            sizeLabel: formatBytes(payload.size),
            contentType,
          });
        } catch (err) {
          reject(new Error(mapStorageError(err)));
        }
      },
    );
  });
}

export async function deleteStorageFile(path?: string | null): Promise<void> {
  if (!path) return;
  try {
    await deleteObject(ref(storage, path));
  } catch (err) {
    const code = (err as { code?: string })?.code || '';
    // Ignore missing files during replace/cleanup
    if (code === 'storage/object-not-found') return;
    console.warn('Could not delete old file from Storage:', err);
  }
}
