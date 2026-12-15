import { sqliteClient } from '../sqliteClient';
import { matchesVietnameseQuery } from '../../utils/format';
import type { Category, JournalStats, Place, PlaceFormInput, PlacePhoto } from '../../types';

interface RawPlaceRow {
  id: number;
  name: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  place_id: string | null;
  phone: string | null;
  cover_photo_path: string | null;
  notes: string | null;
  is_favorite: number;
  created_at: string;
  updated_at: string;
  dish_count: number;
  average_rating: number | null;
}

interface RawPlaceCategoryJoin {
  place_id: number;
  id: number;
  name: string;
  icon: string;
  color: string;
  sort_order: number;
}

interface RawPlacePhotoRow {
  id: number;
  place_id: number;
  file_path: string;
  is_cover: number;
  created_at: string;
}

function mapPlacePhoto(row: RawPlacePhotoRow): PlacePhoto {
  return {
    id: Number(row.id),
    place_id: Number(row.place_id),
    file_path: row.file_path,
    is_cover: Boolean(row.is_cover),
    created_at: row.created_at,
  };
}

async function hydratePlaces(rows: RawPlaceRow[]): Promise<Place[]> {
  if (rows.length === 0) return [];

  const placeIds = rows.map((r) => r.id);
  const placeholders = placeIds.map(() => '?').join(',');

  const [catRows, photoRows] = await Promise.all([
    sqliteClient.query<RawPlaceCategoryJoin>(
      `SELECT pc.place_id, c.id, c.name, c.icon, c.color, c.sort_order
       FROM place_categories pc
       INNER JOIN categories c ON c.id = pc.category_id
       WHERE pc.place_id IN (${placeholders})
       ORDER BY c.sort_order ASC, c.id ASC`,
      placeIds
    ),
    sqliteClient.query<RawPlacePhotoRow>(
      `SELECT id, place_id, file_path, is_cover, created_at
       FROM place_photos
       WHERE place_id IN (${placeholders})
       ORDER BY is_cover DESC, id ASC`,
      placeIds
    ),
  ]);

  const catMap = new Map<number, Category[]>();
  for (const row of catRows) {
    const list = catMap.get(row.place_id) ?? [];
    list.push({
      id: Number(row.id),
      name: row.name,
      icon: row.icon,
      color: row.color,
      sort_order: Number(row.sort_order),
    });
    catMap.set(row.place_id, list);
  }

  const photoMap = new Map<number, PlacePhoto[]>();
  for (const row of photoRows) {
    const list = photoMap.get(row.place_id) ?? [];
    list.push(mapPlacePhoto(row));
    photoMap.set(row.place_id, list);
  }

  return rows.map((row) => ({
    id: Number(row.id),
    name: row.name,
    address: row.address ?? null,
    latitude: row.latitude !== null && row.latitude !== undefined ? Number(row.latitude) : null,
    longitude: row.longitude !== null && row.longitude !== undefined ? Number(row.longitude) : null,
    place_id: row.place_id ?? null,
    phone: row.phone ?? null,
    cover_photo_path: row.cover_photo_path ?? null,
    notes: row.notes ?? null,
    is_favorite: Boolean(row.is_favorite),
    created_at: row.created_at,
    updated_at: row.updated_at,
    categories: catMap.get(row.id) ?? [],
    photos: photoMap.get(row.id) ?? [],
    dish_count: Number(row.dish_count ?? 0),
    average_rating:
      row.average_rating !== null && row.average_rating !== undefined
        ? Number(Number(row.average_rating).toFixed(1))
        : null,
  }));
}

export interface PlaceQueryFilters {
  search?: string;
  categoryIds?: number[];
  favoritesOnly?: boolean;
  withCoordinatesOnly?: boolean;
}

export const placeRepository = {
  async list(filters: PlaceQueryFilters = {}): Promise<Place[]> {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (filters.categoryIds && filters.categoryIds.length > 0) {
      const catPlaceholders = filters.categoryIds.map(() => '?').join(',');
      conditions.push(
        `EXISTS (
          SELECT 1 FROM place_categories pc
          WHERE pc.place_id = p.id AND pc.category_id IN (${catPlaceholders})
        )`
      );
      params.push(...filters.categoryIds);
    }

    if (filters.favoritesOnly) {
      conditions.push('p.is_favorite = 1');
    }

    if (filters.withCoordinatesOnly) {
      conditions.push('p.latitude IS NOT NULL AND p.longitude IS NOT NULL');
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

    const rows = await sqliteClient.query<RawPlaceRow>(
      `SELECT p.*,
        (SELECT COUNT(*) FROM dishes d WHERE d.place_id = p.id) AS dish_count,
        (SELECT AVG(CASE WHEN d.rating > 0 THEN d.rating END) FROM dishes d WHERE d.place_id = p.id) AS average_rating
       FROM places p
       ${whereClause}
       ORDER BY p.is_favorite DESC, p.updated_at DESC, p.id DESC`,
      params
    );

    const searchQuery = filters.search?.trim() ?? '';
    if (!searchQuery) {
      return hydratePlaces(rows);
    }

    if (rows.length === 0) {
      return [];
    }

    const placeIds = rows.map((r) => r.id);
    const placeholders = placeIds.map(() => '?').join(',');
    const dishRows = await sqliteClient.query<{ place_id: number; name: string }>(
      `SELECT place_id, name FROM dishes WHERE place_id IN (${placeholders})`,
      placeIds
    );
    const dishesByPlace = new Map<number, string[]>();
    for (const dish of dishRows) {
      const list = dishesByPlace.get(dish.place_id) ?? [];
      list.push(dish.name);
      dishesByPlace.set(dish.place_id, list);
    }

    const filteredRows = rows.filter((row) =>
      matchesVietnameseQuery(
        [row.name, row.address, row.notes, ...(dishesByPlace.get(row.id) ?? [])],
        searchQuery
      )
    );

    return hydratePlaces(filteredRows);
  },

  async getById(id: number): Promise<Place | null> {
    const rows = await sqliteClient.query<RawPlaceRow>(
      `SELECT p.*,
        (SELECT COUNT(*) FROM dishes d WHERE d.place_id = p.id) AS dish_count,
        (SELECT AVG(CASE WHEN d.rating > 0 THEN d.rating END) FROM dishes d WHERE d.place_id = p.id) AS average_rating
       FROM places p
       WHERE p.id = ?`,
      [id]
    );
    if (rows.length === 0) return null;
    const hydrated = await hydratePlaces(rows);
    return hydrated[0] ?? null;
  },

  async create(input: PlaceFormInput): Promise<number> {
    return sqliteClient.withTransaction(async (db) => {
      const res = await db.run(
        `INSERT INTO places (
          name, address, latitude, longitude, place_id, phone,
          cover_photo_path, notes, is_favorite
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          input.name.trim(),
          input.address.trim() || null,
          input.latitude,
          input.longitude,
          input.place_id || null,
          input.phone.trim() || null,
          input.cover_photo_path || null,
          input.notes.trim() || null,
          input.is_favorite ? 1 : 0,
        ],
        false
      );

      const newPlaceId = Number(res.changes?.lastId ?? 0);
      if (!newPlaceId) throw new Error('Không thể tạo địa điểm mới');

      for (const categoryId of input.category_ids) {
        await db.run(
          'INSERT OR IGNORE INTO place_categories (place_id, category_id) VALUES (?, ?)',
          [newPlaceId, categoryId],
          false
        );
      }

      if (input.cover_photo_path) {
        await db.run(
          'INSERT INTO place_photos (place_id, file_path, is_cover) VALUES (?, ?, 1)',
          [newPlaceId, input.cover_photo_path],
          false
        );
      }

      const uniqueExtras = Array.from(new Set(input.extra_photo_paths)).filter(
        (path) => path && path !== input.cover_photo_path
      );
      for (const path of uniqueExtras) {
        await db.run(
          'INSERT INTO place_photos (place_id, file_path, is_cover) VALUES (?, ?, 0)',
          [newPlaceId, path],
          false
        );
      }

      return newPlaceId;
    });
  },

  async update(id: number, input: PlaceFormInput): Promise<string[]> {
    return sqliteClient.withTransaction(async (db) => {
      const existingPhotosRes = await db.query(
        'SELECT file_path FROM place_photos WHERE place_id = ?',
        [id]
      );
      const existingPaths = new Set(
        (existingPhotosRes.values ?? []).map((r) => (r as { file_path: string }).file_path)
      );

      const nextPaths = new Set<string>();
      if (input.cover_photo_path) nextPaths.add(input.cover_photo_path);
      for (const p of input.extra_photo_paths) {
        if (p) nextPaths.add(p);
      }

      const removedPaths = Array.from(existingPaths).filter((p) => !nextPaths.has(p));

      await db.run(
        `UPDATE places SET
          name = ?,
          address = ?,
          latitude = ?,
          longitude = ?,
          place_id = ?,
          phone = ?,
          cover_photo_path = ?,
          notes = ?,
          is_favorite = ?,
          updated_at = datetime('now', 'localtime')
         WHERE id = ?`,
        [
          input.name.trim(),
          input.address.trim() || null,
          input.latitude,
          input.longitude,
          input.place_id || null,
          input.phone.trim() || null,
          input.cover_photo_path || null,
          input.notes.trim() || null,
          input.is_favorite ? 1 : 0,
          id,
        ],
        false
      );

      await db.run('DELETE FROM place_categories WHERE place_id = ?', [id], false);
      for (const categoryId of input.category_ids) {
        await db.run(
          'INSERT OR IGNORE INTO place_categories (place_id, category_id) VALUES (?, ?)',
          [id, categoryId],
          false
        );
      }

      await db.run('DELETE FROM place_photos WHERE place_id = ?', [id], false);
      if (input.cover_photo_path) {
        await db.run(
          'INSERT INTO place_photos (place_id, file_path, is_cover) VALUES (?, ?, 1)',
          [id, input.cover_photo_path],
          false
        );
      }
      const uniqueExtras = Array.from(new Set(input.extra_photo_paths)).filter(
        (path) => path && path !== input.cover_photo_path
      );
      for (const path of uniqueExtras) {
        await db.run(
          'INSERT INTO place_photos (place_id, file_path, is_cover) VALUES (?, ?, 0)',
          [id, path],
          false
        );
      }

      return removedPaths;
    });
  },

  async toggleFavorite(id: number): Promise<boolean> {
    const rows = await sqliteClient.query<{ is_favorite: number }>(
      'SELECT is_favorite FROM places WHERE id = ?',
      [id]
    );
    if (rows.length === 0) return false;
    const nextValue = rows[0].is_favorite ? 0 : 1;
    await sqliteClient.run(
      `UPDATE places SET is_favorite = ?, updated_at = datetime('now', 'localtime') WHERE id = ?`,
      [nextValue, id]
    );
    return Boolean(nextValue);
  },

  async delete(id: number): Promise<string[]> {
    return sqliteClient.withTransaction(async (db) => {
      const [placeRes, placePhotosRes, dishPhotosRes] = await Promise.all([
        db.query('SELECT cover_photo_path FROM places WHERE id = ?', [id]),
        db.query('SELECT file_path FROM place_photos WHERE place_id = ?', [id]),
        db.query(
          `SELECT dp.file_path
           FROM dish_photos dp
           INNER JOIN dishes d ON d.id = dp.dish_id
           WHERE d.place_id = ?`,
          [id]
        ),
      ]);

      const pathsToRemove = new Set<string>();
      for (const r of placeRes.values ?? []) {
        const p = (r as { cover_photo_path: string | null }).cover_photo_path;
        if (p) pathsToRemove.add(p);
      }
      for (const r of placePhotosRes.values ?? []) {
        const p = (r as { file_path: string }).file_path;
        if (p) pathsToRemove.add(p);
      }
      for (const r of dishPhotosRes.values ?? []) {
        const p = (r as { file_path: string }).file_path;
        if (p) pathsToRemove.add(p);
      }

      await db.run('DELETE FROM places WHERE id = ?', [id], false);
      return Array.from(pathsToRemove);
    });
  },

  async getStats(): Promise<JournalStats> {
    const [placesRows, dishesRows, photoRows] = await Promise.all([
      sqliteClient.query<{ count: number }>('SELECT COUNT(*) AS count FROM places'),
      sqliteClient.query<{ count: number }>('SELECT COUNT(*) AS count FROM dishes'),
      sqliteClient.query<{ count: number }>(
        `SELECT COUNT(*) AS count FROM (
          SELECT file_path FROM place_photos
          UNION
          SELECT file_path FROM dish_photos
          UNION
          SELECT cover_photo_path AS file_path FROM places WHERE cover_photo_path IS NOT NULL
        )`
      ),
    ]);

    return {
      placeCount: Number(placesRows[0]?.count ?? 0),
      dishCount: Number(dishesRows[0]?.count ?? 0),
      photoCount: Number(photoRows[0]?.count ?? 0),
    };
  },

  async getAllReferencedPhotoPaths(): Promise<string[]> {
    const rows = await sqliteClient.query<{ file_path: string }>(
      `SELECT file_path FROM place_photos
       UNION
       SELECT file_path FROM dish_photos
       UNION
       SELECT cover_photo_path AS file_path FROM places WHERE cover_photo_path IS NOT NULL`
    );
    return rows.map((r) => r.file_path).filter(Boolean);
  },
};
