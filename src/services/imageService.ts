import { Capacitor } from '@capacitor/core';
import { Camera, MediaTypeSelection } from '@capacitor/camera';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { APP_INFO } from '../utils/constants';
import { extractFileName } from '../utils/format';

const resolvedUrlCache = new Map<string, string>();

async function ensureImageDirectory(): Promise<void> {
  try {
    await Filesystem.mkdir({
      path: APP_INFO.imageDirectory,
      directory: Directory.Data,
      recursive: true,
    });
  } catch {
    // Directory already exists
  }
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = reader.result;
      if (typeof result !== 'string') {
        reject(new Error('Không thể đọc dữ liệu ảnh'));
        return;
      }
      const commaIndex = result.indexOf(',');
      resolve(commaIndex >= 0 ? result.slice(commaIndex + 1) : result);
    };
    reader.onerror = () => reject(reader.error ?? new Error('Lỗi đọc file ảnh'));
    reader.readAsDataURL(blob);
  });
}

function guessMimeType(path: string): string {
  const lower = path.toLowerCase();
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

function normalizeStoredPath(filePath: string): string {
  if (filePath.startsWith(`${APP_INFO.imageDirectory}/`)) {
    return filePath;
  }
  return `${APP_INFO.imageDirectory}/${extractFileName(filePath)}`;
}

async function compressImageBlobIfNeeded(blob: Blob): Promise<{ base64: string; ext: string }> {
  // For standard images, resize client-side if huge (>1.5MB or >1600px) so SQLite/storage stays snappy
  if (typeof createImageBitmap === 'function' && blob.size > 400 * 1024) {
    try {
      const bitmap = await createImageBitmap(blob);
      const maxDim = 1600;
      const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
      const targetWidth = Math.max(1, Math.round(bitmap.width * scale));
      const targetHeight = Math.max(1, Math.round(bitmap.height * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetWidth;
      canvas.height = targetHeight;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(bitmap, 0, 0, targetWidth, targetHeight);
        bitmap.close();
        const compressed = await new Promise<Blob | null>((resolve) =>
          canvas.toBlob(resolve, 'image/jpeg', 0.85)
        );
        if (compressed) {
          return { base64: await blobToBase64(compressed), ext: 'jpg' };
        }
      }
      bitmap.close();
    } catch {
      // Fallback to original blob
    }
  }

  const ext = blob.type.includes('png') ? 'png' : blob.type.includes('webp') ? 'webp' : 'jpg';
  return { base64: await blobToBase64(blob), ext };
}

async function persistFromWebPath(webPath: string, prefix: 'place' | 'dish'): Promise<string> {
  await ensureImageDirectory();
  const response = await fetch(webPath);
  const blob = await response.blob();
  const { base64, ext } = await compressImageBlobIfNeeded(blob);
  const fileName = `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
  const storedPath = `${APP_INFO.imageDirectory}/${fileName}`;

  await Filesystem.writeFile({
    path: storedPath,
    data: base64,
    directory: Directory.Data,
    recursive: true,
  });

  return storedPath;
}

async function persistFromNativeResult(
  webPath: string | undefined,
  uri: string | undefined,
  prefix: 'place' | 'dish'
): Promise<string | null> {
  const source = webPath || (uri ? Capacitor.convertFileSrc(uri) : undefined);
  if (source) {
    return persistFromWebPath(source, prefix);
  }
  return null;
}

export const imageService = {
  async ensurePermissions(): Promise<boolean> {
    if (!Capacitor.isNativePlatform()) return true;
    try {
      const status = await Camera.checkPermissions();
      if (status.camera === 'granted' && status.photos === 'granted') {
        return true;
      }
      const req = await Camera.requestPermissions({ permissions: ['camera', 'photos'] });
      return req.camera !== 'denied' || req.photos !== 'denied';
    } catch {
      return true;
    }
  },

  async takePhoto(prefix: 'place' | 'dish'): Promise<string | null> {
    await imageService.ensurePermissions();
    try {
      const result = await Camera.takePhoto({
        quality: 85,
        targetWidth: 1600,
        targetHeight: 1600,
        correctOrientation: true,
        saveToGallery: false,
        webUseInput: true,
      });
      return persistFromNativeResult(result.webPath, result.uri, prefix);
    } catch (error) {
      const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
      if (msg.includes('cancel') || msg.includes('user')) return null;
      throw error;
    }
  },

  async pickFromGallery(
    prefix: 'place' | 'dish',
    allowMultiple = true,
    limit = 10
  ): Promise<string[]> {
    await imageService.ensurePermissions();
    try {
      const result = await Camera.chooseFromGallery({
        mediaType: MediaTypeSelection.Photo,
        allowMultipleSelection: allowMultiple,
        limit: allowMultiple ? limit : 1,
        quality: 85,
        targetWidth: 1600,
        targetHeight: 1600,
        correctOrientation: true,
        webUseInput: true,
      });

      const savedPaths: string[] = [];
      for (const media of result.results) {
        const saved = await persistFromNativeResult(media.webPath, media.uri, prefix);
        if (saved) savedPaths.push(saved);
      }
      return savedPaths;
    } catch (error) {
      const msg = error instanceof Error ? error.message.toLowerCase() : String(error).toLowerCase();
      if (msg.includes('cancel') || msg.includes('user')) return [];
      throw error;
    }
  },

  async saveFilesFromInput(files: FileList, prefix: 'place' | 'dish'): Promise<string[]> {
    await ensureImageDirectory();
    const savedPaths: string[] = [];
    for (const file of Array.from(files)) {
      if (!file.type.startsWith('image/')) continue;
      const { base64, ext } = await compressImageBlobIfNeeded(file);
      const fileName = `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}.${ext}`;
      const storedPath = `${APP_INFO.imageDirectory}/${fileName}`;
      await Filesystem.writeFile({
        path: storedPath,
        data: base64,
        directory: Directory.Data,
        recursive: true,
      });
      savedPaths.push(storedPath);
    }
    return savedPaths;
  },

  async resolveDisplayUrl(storedPath: string | null | undefined): Promise<string> {
    if (!storedPath) return '';

    if (
      storedPath.startsWith('http://') ||
      storedPath.startsWith('https://') ||
      storedPath.startsWith('data:')
    ) {
      return storedPath;
    }

    const cached = resolvedUrlCache.get(storedPath);
    if (cached) return cached;

    try {
      if (Capacitor.isNativePlatform()) {
        const uriRes = await Filesystem.getUri({
          path: storedPath,
          directory: Directory.Data,
        });
        const converted = Capacitor.convertFileSrc(uriRes.uri);
        resolvedUrlCache.set(storedPath, converted);
        return converted;
      }

      const fileData = await Filesystem.readFile({
        path: storedPath,
        directory: Directory.Data,
      });

      let url: string;
      if (typeof fileData.data === 'string') {
        url = `data:${guessMimeType(storedPath)};base64,${fileData.data}`;
      } else {
        url = URL.createObjectURL(fileData.data);
      }
      resolvedUrlCache.set(storedPath, url);
      return url;
    } catch {
      return '';
    }
  },

  async readBase64(storedPath: string): Promise<string | null> {
    try {
      const res = await Filesystem.readFile({
        path: storedPath,
        directory: Directory.Data,
      });
      if (typeof res.data === 'string') {
        return res.data;
      }
      return await blobToBase64(res.data);
    } catch {
      return null;
    }
  },

  async writeBase64(storedPath: string, base64Data: string): Promise<string> {
    await ensureImageDirectory();
    const targetPath = normalizeStoredPath(storedPath);
    await Filesystem.writeFile({
      path: targetPath,
      data: base64Data,
      directory: Directory.Data,
      recursive: true,
    });
    resolvedUrlCache.delete(targetPath);
    return targetPath;
  },

  async fileExists(storedPath: string): Promise<boolean> {
    try {
      await Filesystem.stat({
        path: storedPath,
        directory: Directory.Data,
      });
      return true;
    } catch {
      return false;
    }
  },

  async deleteImages(paths: string[]): Promise<void> {
    for (const p of paths) {
      if (!p || p.startsWith('http://') || p.startsWith('https://')) continue;
      resolvedUrlCache.delete(p);
      try {
        await Filesystem.deleteFile({
          path: p,
          directory: Directory.Data,
        });
      } catch {
        // File might already be removed
      }
    }
  },

  async getStorageUsage(): Promise<{ fileCount: number; totalBytes: number }> {
    try {
      const res = await Filesystem.readdir({
        path: APP_INFO.imageDirectory,
        directory: Directory.Data,
      });
      let totalBytes = 0;
      for (const file of res.files) {
        totalBytes += Number(file.size ?? 0);
      }
      return {
        fileCount: res.files.length,
        totalBytes,
      };
    } catch {
      return { fileCount: 0, totalBytes: 0 };
    }
  },

  async cleanupOrphanedImages(referencedPaths: string[]): Promise<number> {
    const referencedNames = new Set(referencedPaths.map((p) => extractFileName(p)));
    let removedCount = 0;

    try {
      const res = await Filesystem.readdir({
        path: APP_INFO.imageDirectory,
        directory: Directory.Data,
      });
      for (const entry of res.files) {
        if (!referencedNames.has(entry.name)) {
          const fullPath = `${APP_INFO.imageDirectory}/${entry.name}`;
          await imageService.deleteImages([fullPath]);
          removedCount += 1;
        }
      }
    } catch {
      // Directory might not exist yet
    }

    return removedCount;
  },
};
