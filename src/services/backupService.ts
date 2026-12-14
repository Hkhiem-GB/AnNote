import { Capacitor } from '@capacitor/core';
import { Directory, Filesystem } from '@capacitor/filesystem';
import { Share } from '@capacitor/share';
import JSZip from 'jszip';
import { placeRepository } from '../database/repositories/placeRepository';
import { sqliteClient } from '../database/sqliteClient';
import type { BackupManifest } from '../types';
import { APP_INFO } from '../utils/constants';
import { extractFileName } from '../utils/format';
import { imageService } from './imageService';

interface DatabaseDump {
  categories: Array<Record<string, unknown>>;
  places: Array<Record<string, unknown>>;
  place_categories: Array<Record<string, unknown>>;
  place_photos: Array<Record<string, unknown>>;
  dishes: Array<Record<string, unknown>>;
  dish_photos: Array<Record<string, unknown>>;
  app_settings: Array<Record<string, unknown>>;
}

export interface BackupExportResult {
  fileName: string;
  imageCount: number;
  missingImageCount: number;
  shared: boolean;
}

export interface BackupRestoreResult {
  placeCount: number;
  dishCount: number;
  restoredImageCount: number;
  missingImageFiles: string[];
}

export interface BackupPreviewInfo {
  manifest: BackupManifest;
  missingImagesInArchive: string[];
}

function uint8ArrayToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = '';
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

function formatBackupTimestamp(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`;
}

function sanitizeBackupImageName(rawPath: string): string {
  const base = extractFileName(rawPath).trim();
  if (
    !base ||
    base === '.' ||
    base === '..' ||
    base.includes('..') ||
    base.includes('/') ||
    base.includes('\\')
  ) {
    throw new Error('Tên file ảnh trong bản sao lưu không hợp lệ.');
  }
  const safe = base.replace(/[^a-zA-Z0-9._-]/g, '_');
  if (!/\.(jpe?g|png|webp)$/i.test(safe)) {
    throw new Error(`Định dạng ảnh không được hỗ trợ trong bản sao lưu: ${safe}`);
  }
  return safe;
}

function isSupportedImageBase64(base64: string): boolean {
  if (!base64) return false;
  // JPEG (/9j/), PNG (iVBOR), WEBP (UklGR)
  return (
    base64.startsWith('/9j/') ||
    base64.startsWith('iVBOR') ||
    base64.startsWith('UklGR')
  );
}

function collectReferencedImagePaths(dump: DatabaseDump): string[] {
  const paths = new Set<string>();
  for (const place of dump.places) {
    const cover = place.cover_photo_path;
    if (typeof cover === 'string' && cover.trim()) paths.add(cover);
  }
  for (const p of dump.place_photos) {
    if (typeof p.file_path === 'string' && p.file_path.trim()) paths.add(p.file_path);
  }
  for (const d of dump.dish_photos) {
    if (typeof d.file_path === 'string' && d.file_path.trim()) paths.add(d.file_path);
  }
  return Array.from(paths);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isFiniteId(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function validateDatabaseDump(raw: unknown): raw is DatabaseDump {
  if (!raw || typeof raw !== 'object') return false;
  const obj = raw as Record<string, unknown>;
  const requiredTables = [
    'categories',
    'places',
    'place_categories',
    'place_photos',
    'dishes',
    'dish_photos',
  ];
  if (!requiredTables.every((key) => Array.isArray(obj[key]))) {
    return false;
  }

  for (const row of obj.places as Array<Record<string, unknown>>) {
    if (!row || typeof row !== 'object' || !isFiniteId(row.id) || !isNonEmptyString(row.name)) {
      return false;
    }
  }
  for (const row of obj.dishes as Array<Record<string, unknown>>) {
    if (
      !row ||
      typeof row !== 'object' ||
      !isFiniteId(row.id) ||
      !isFiniteId(row.place_id) ||
      !isNonEmptyString(row.name)
    ) {
      return false;
    }
  }
  for (const row of obj.place_categories as Array<Record<string, unknown>>) {
    if (!row || typeof row !== 'object' || !isFiniteId(row.place_id) || !isFiniteId(row.category_id)) {
      return false;
    }
  }
  return true;
}

export const backupService = {
  async createBackupZip(): Promise<BackupExportResult> {
    const [categories, places, placeCategories, placePhotos, dishes, dishPhotos, appSettings] =
      await Promise.all([
        sqliteClient.query('SELECT * FROM categories'),
        sqliteClient.query('SELECT * FROM places'),
        sqliteClient.query('SELECT * FROM place_categories'),
        sqliteClient.query('SELECT * FROM place_photos'),
        sqliteClient.query('SELECT * FROM dishes'),
        sqliteClient.query('SELECT * FROM dish_photos'),
        sqliteClient.query('SELECT * FROM app_settings'),
      ]);

    const dump: DatabaseDump = {
      categories,
      places,
      place_categories: placeCategories,
      place_photos: placePhotos,
      dishes,
      dish_photos: dishPhotos,
      app_settings: appSettings,
    };

    const zip = new JSZip();
    const imagesFolder = zip.folder('images');
    const referencedPaths = collectReferencedImagePaths(dump);

    let packagedImageCount = 0;
    let missingImageCount = 0;

    for (const storedPath of referencedPaths) {
      if (storedPath.startsWith('http://') || storedPath.startsWith('https://')) {
        continue;
      }
      const base64 = await imageService.readBase64(storedPath);
      if (base64 && imagesFolder) {
        imagesFolder.file(extractFileName(storedPath), base64, { base64: true });
        packagedImageCount += 1;
      } else {
        missingImageCount += 1;
      }
    }

    const manifest: BackupManifest = {
      appId: APP_INFO.appId,
      appName: APP_INFO.appName,
      appVersion: APP_INFO.version,
      backupFormatVersion: APP_INFO.backupFormatVersion,
      exportedAt: new Date().toISOString(),
      counts: {
        categories: categories.length,
        places: places.length,
        place_categories: placeCategories.length,
        place_photos: placePhotos.length,
        dishes: dishes.length,
        dish_photos: dishPhotos.length,
        images: packagedImageCount,
      },
    };

    zip.file('manifest.json', JSON.stringify(manifest, null, 2));
    zip.file('database.json', JSON.stringify(dump, null, 2));

    const fileName = `annote-backup-${formatBackupTimestamp(new Date())}.zip`;

    if (Capacitor.isNativePlatform()) {
      const zipBytes = await zip.generateAsync({ type: 'uint8array', compression: 'DEFLATE' });
      const base64Zip = uint8ArrayToBase64(zipBytes);
      const cachePath = `${APP_INFO.backupDirectory}/${fileName}`;

      await Filesystem.writeFile({
        path: cachePath,
        data: base64Zip,
        directory: Directory.Cache,
        recursive: true,
      });

      const uriResult = await Filesystem.getUri({
        path: cachePath,
        directory: Directory.Cache,
      });

      await Share.share({
        title: 'Sao lưu ĂnNote',
        text: `File sao lưu dữ liệu ĂnNote (${places.length} quán, ${dishes.length} món, ${packagedImageCount} ảnh)`,
        url: uriResult.uri,
        dialogTitle: 'Lưu hoặc chia sẻ bản sao lưu ĂnNote',
      });

      return {
        fileName,
        imageCount: packagedImageCount,
        missingImageCount,
        shared: true,
      };
    }

    const blob = await zip.generateAsync({ type: 'blob', compression: 'DEFLATE' });
    const objectUrl = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);

    return {
      fileName,
      imageCount: packagedImageCount,
      missingImageCount,
      shared: false,
    };
  },

  async inspectBackupFile(file: File): Promise<BackupPreviewInfo> {
    const buffer = await file.arrayBuffer();
    const zip = await JSZip.loadAsync(buffer);

    const manifestFile = zip.file('manifest.json');
    const databaseFile = zip.file('database.json');

    if (!manifestFile || !databaseFile) {
      throw new Error('File ZIP không đúng định dạng sao lưu ĂnNote (thiếu manifest.json hoặc database.json).');
    }

    let manifest: BackupManifest;
    try {
      manifest = JSON.parse(await manifestFile.async('string')) as BackupManifest;
    } catch {
      throw new Error('Không thể đọc manifest.json trong file sao lưu.');
    }

    if (manifest.appId !== APP_INFO.appId) {
      throw new Error('File sao lưu này không thuộc ứng dụng ĂnNote.');
    }

    if (
      typeof manifest.backupFormatVersion !== 'number' ||
      manifest.backupFormatVersion > APP_INFO.backupFormatVersion
    ) {
      throw new Error(
        `Phiên bản sao lưu (${String(manifest.backupFormatVersion)}) không tương thích với phiên bản ứng dụng hiện tại.`
      );
    }

    let dump: unknown;
    try {
      dump = JSON.parse(await databaseFile.async('string'));
    } catch {
      throw new Error('Không thể đọc dữ liệu database.json trong file sao lưu.');
    }

    if (!validateDatabaseDump(dump)) {
      throw new Error('Cấu trúc dữ liệu trong file sao lưu bị lỗi hoặc không đầy đủ.');
    }

    const referencedPaths = collectReferencedImagePaths(dump);
    const missingImagesInArchive: string[] = [];
    for (const refPath of referencedPaths) {
      if (refPath.startsWith('http://') || refPath.startsWith('https://')) continue;
      const safeName = sanitizeBackupImageName(refPath);
      const entry = zip.file(`images/${extractFileName(refPath)}`) ?? zip.file(`images/${safeName}`);
      if (!entry) {
        missingImagesInArchive.push(safeName);
      }
    }

    return { manifest, missingImagesInArchive };
  },

  async restoreFromZip(file: File): Promise<BackupRestoreResult> {
    const buffer = await file.arrayBuffer();
    const zip = await JSZip.loadAsync(buffer);

    const manifestFile = zip.file('manifest.json');
    const databaseFile = zip.file('database.json');
    if (!manifestFile || !databaseFile) {
      throw new Error('File ZIP không hợp lệ (thiếu manifest.json hoặc database.json).');
    }

    const manifest = JSON.parse(await manifestFile.async('string')) as BackupManifest;
    if (manifest.appId !== APP_INFO.appId) {
      throw new Error('File sao lưu không thuộc ĂnNote.');
    }
    if (
      typeof manifest.backupFormatVersion !== 'number' ||
      manifest.backupFormatVersion > APP_INFO.backupFormatVersion
    ) {
      throw new Error('Phiên bản sao lưu không được hỗ trợ.');
    }

    const rawDump: unknown = JSON.parse(await databaseFile.async('string'));
    if (!validateDatabaseDump(rawDump)) {
      throw new Error('Dữ liệu database.json trong file sao lưu không hợp lệ.');
    }
    const dump = rawDump;

    // Step 1: Validate & write images one by one to keep memory usage low for large backups
    const referencedPaths = collectReferencedImagePaths(dump);
    let restoredImageCount = 0;
    const missingImageFiles: string[] = [];

    for (const refPath of referencedPaths) {
      if (refPath.startsWith('http://') || refPath.startsWith('https://')) continue;
      const fileName = sanitizeBackupImageName(refPath);
      const entry = zip.file(`images/${extractFileName(refPath)}`) ?? zip.file(`images/${fileName}`);
      if (!entry) {
        missingImageFiles.push(fileName);
        continue;
      }
      const base64 = await entry.async('base64');
      if (!isSupportedImageBase64(base64)) {
        missingImageFiles.push(fileName);
        continue;
      }
      await imageService.writeBase64(`${APP_INFO.imageDirectory}/${fileName}`, base64);
      restoredImageCount += 1;
    }

    // Step 2: Restore SQLite atomically inside a transaction.
    // If anything fails here, SQLite rolls back and existing user data remains intact!
    await sqliteClient.withTransaction(async (db) => {
      await db.execute('PRAGMA foreign_keys = OFF;', false);
      try {
        await db.run('DELETE FROM dish_photos', [], false);
        await db.run('DELETE FROM dishes', [], false);
        await db.run('DELETE FROM place_photos', [], false);
        await db.run('DELETE FROM place_categories', [], false);
        await db.run('DELETE FROM places', [], false);

        if (dump.categories.length > 0) {
          for (const c of dump.categories) {
            await db.run(
              `INSERT OR IGNORE INTO categories (id, name, icon, color, sort_order)
               VALUES (?, ?, ?, ?, ?)`,
              [c.id ?? null, c.name, c.icon ?? '🍽️', c.color ?? '#E61C39', c.sort_order ?? 0],
              false
            );
          }
        }

        for (const p of dump.places) {
          const coverPath =
            typeof p.cover_photo_path === 'string' && p.cover_photo_path
              ? p.cover_photo_path.startsWith('http')
                ? p.cover_photo_path
                : `${APP_INFO.imageDirectory}/${sanitizeBackupImageName(p.cover_photo_path)}`
              : null;

          await db.run(
            `INSERT INTO places (
              id, name, address, latitude, longitude, place_id, phone,
              cover_photo_path, notes, is_favorite, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              p.id,
              p.name,
              p.address ?? null,
              p.latitude ?? null,
              p.longitude ?? null,
              p.place_id ?? null,
              p.phone ?? null,
              coverPath,
              p.notes ?? null,
              p.is_favorite ? 1 : 0,
              p.created_at ?? new Date().toISOString(),
              p.updated_at ?? new Date().toISOString(),
            ],
            false
          );
        }

        for (const pc of dump.place_categories) {
          await db.run(
            `INSERT OR IGNORE INTO place_categories (place_id, category_id) VALUES (?, ?)`,
            [pc.place_id, pc.category_id],
            false
          );
        }

        for (const pp of dump.place_photos) {
          if (typeof pp.file_path !== 'string' || !pp.file_path) continue;
          const filePath = pp.file_path.startsWith('http')
            ? pp.file_path
            : `${APP_INFO.imageDirectory}/${sanitizeBackupImageName(pp.file_path)}`;
          await db.run(
            `INSERT INTO place_photos (id, place_id, file_path, is_cover, created_at)
             VALUES (?, ?, ?, ?, ?)`,
            [
              pp.id,
              pp.place_id,
              filePath,
              pp.is_cover ? 1 : 0,
              pp.created_at ?? new Date().toISOString(),
            ],
            false
          );
        }

        for (const d of dump.dishes) {
          await db.run(
            `INSERT INTO dishes (
              id, place_id, name, price, rating, notes, created_at, updated_at
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              d.id,
              d.place_id,
              d.name,
              d.price ?? null,
              d.rating ?? 0,
              d.notes ?? null,
              d.created_at ?? new Date().toISOString(),
              d.updated_at ?? new Date().toISOString(),
            ],
            false
          );
        }

        for (const dp of dump.dish_photos) {
          if (typeof dp.file_path !== 'string' || !dp.file_path) continue;
          const filePath = dp.file_path.startsWith('http')
            ? dp.file_path
            : `${APP_INFO.imageDirectory}/${sanitizeBackupImageName(dp.file_path)}`;
          await db.run(
            `INSERT INTO dish_photos (id, dish_id, file_path, created_at)
             VALUES (?, ?, ?, ?)`,
            [dp.id, dp.dish_id, filePath, dp.created_at ?? new Date().toISOString()],
            false
          );
        }

        for (const setting of dump.app_settings ?? []) {
          if (typeof setting.key === 'string' && typeof setting.value === 'string') {
            await db.run(
              'INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)',
              [setting.key, setting.value],
              false
            );
          }
        }
      } finally {
        await db.execute('PRAGMA foreign_keys = ON;', false);
      }
    });

    // Step 3: Clean up any old image files no longer referenced after restore
    const currentRefs = await placeRepository.getAllReferencedPhotoPaths();
    await imageService.cleanupOrphanedImages(currentRefs);

    return {
      placeCount: dump.places.length,
      dishCount: dump.dishes.length,
      restoredImageCount,
      missingImageFiles,
    };
  },

  async clearAllData(): Promise<void> {
    const paths = await placeRepository.getAllReferencedPhotoPaths();
    await sqliteClient.withTransaction(async (db) => {
      await db.run('DELETE FROM dish_photos', [], false);
      await db.run('DELETE FROM dishes', [], false);
      await db.run('DELETE FROM place_photos', [], false);
      await db.run('DELETE FROM place_categories', [], false);
      await db.run('DELETE FROM places', [], false);
    });
    await imageService.deleteImages(paths);
    await imageService.cleanupOrphanedImages([]);
  },
};
