import { sqliteClient } from '../sqliteClient';
import type { Dish, DishFormInput, DishPhoto } from '../../types';

interface RawDishRow {
  id: number;
  place_id: number;
  name: string;
  price: number | null;
  rating: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
  place_name?: string;
}

async function hydrateDishes(rows: RawDishRow[]): Promise<Dish[]> {
  if (rows.length === 0) return [];
  const dishIds = rows.map((r) => r.id);
  const placeholders = dishIds.map(() => '?').join(',');

  const photoRows = await sqliteClient.query<DishPhoto>(
    `SELECT id, dish_id, file_path, created_at
     FROM dish_photos
     WHERE dish_id IN (${placeholders})
     ORDER BY id ASC`,
    dishIds
  );

  const photoMap = new Map<number, DishPhoto[]>();
  for (const p of photoRows) {
    const list = photoMap.get(p.dish_id) ?? [];
    list.push({
      id: Number(p.id),
      dish_id: Number(p.dish_id),
      file_path: p.file_path,
      created_at: p.created_at,
    });
    photoMap.set(p.dish_id, list);
  }

  return rows.map((row) => ({
    id: Number(row.id),
    place_id: Number(row.place_id),
    name: row.name,
    price: row.price !== null && row.price !== undefined ? Number(row.price) : null,
    rating: Number(row.rating),
    notes: row.notes ?? null,
    created_at: row.created_at,
    updated_at: row.updated_at,
    place_name: row.place_name,
    photos: photoMap.get(row.id) ?? [],
  }));
}

export const dishRepository = {
  async getByPlaceId(placeId: number): Promise<Dish[]> {
    const rows = await sqliteClient.query<RawDishRow>(
      `SELECT d.*, p.name AS place_name
       FROM dishes d
       INNER JOIN places p ON p.id = d.place_id
       WHERE d.place_id = ?
       ORDER BY d.created_at DESC, d.id DESC`,
      [placeId]
    );
    return hydrateDishes(rows);
  },

  async getById(id: number): Promise<Dish | null> {
    const rows = await sqliteClient.query<RawDishRow>(
      `SELECT d.*, p.name AS place_name
       FROM dishes d
       INNER JOIN places p ON p.id = d.place_id
       WHERE d.id = ?`,
      [id]
    );
    if (rows.length === 0) return null;
    const hydrated = await hydrateDishes(rows);
    return hydrated[0] ?? null;
  },

  async create(input: DishFormInput): Promise<number> {
    return sqliteClient.withTransaction(async (db) => {
      const res = await db.run(
        `INSERT INTO dishes (place_id, name, price, rating, notes)
         VALUES (?, ?, ?, ?, ?)`,
        [
          input.place_id,
          input.name.trim(),
          input.price,
          input.rating,
          input.notes.trim() || null,
        ],
        false
      );

      const newDishId = Number(res.changes?.lastId ?? 0);
      if (!newDishId) throw new Error('Không thể tạo món mới');

      const uniquePaths = Array.from(new Set(input.photo_paths)).filter(Boolean);
      for (const path of uniquePaths) {
        await db.run(
          'INSERT INTO dish_photos (dish_id, file_path) VALUES (?, ?)',
          [newDishId, path],
          false
        );
      }

      await db.run(
        `UPDATE places SET updated_at = datetime('now', 'localtime') WHERE id = ?`,
        [input.place_id],
        false
      );

      return newDishId;
    });
  },

  async update(id: number, input: DishFormInput): Promise<string[]> {
    return sqliteClient.withTransaction(async (db) => {
      const existingRes = await db.query(
        'SELECT file_path FROM dish_photos WHERE dish_id = ?',
        [id]
      );
      const existingPaths = new Set(
        (existingRes.values ?? []).map((r) => (r as { file_path: string }).file_path)
      );
      const nextPaths = new Set(input.photo_paths.filter(Boolean));
      const removedPaths = Array.from(existingPaths).filter((p) => !nextPaths.has(p));

      await db.run(
        `UPDATE dishes SET
          place_id = ?,
          name = ?,
          price = ?,
          rating = ?,
          notes = ?,
          updated_at = datetime('now', 'localtime')
         WHERE id = ?`,
        [
          input.place_id,
          input.name.trim(),
          input.price,
          input.rating,
          input.notes.trim() || null,
          id,
        ],
        false
      );

      await db.run('DELETE FROM dish_photos WHERE dish_id = ?', [id], false);
      const uniquePaths = Array.from(nextPaths);
      for (const path of uniquePaths) {
        await db.run(
          'INSERT INTO dish_photos (dish_id, file_path) VALUES (?, ?)',
          [id, path],
          false
        );
      }

      await db.run(
        `UPDATE places SET updated_at = datetime('now', 'localtime') WHERE id = ?`,
        [input.place_id],
        false
      );

      return removedPaths;
    });
  },

  async delete(id: number): Promise<string[]> {
    return sqliteClient.withTransaction(async (db) => {
      const existingRes = await db.query(
        'SELECT file_path FROM dish_photos WHERE dish_id = ?',
        [id]
      );
      const removedPaths = (existingRes.values ?? [])
        .map((r) => (r as { file_path: string }).file_path)
        .filter(Boolean);

      await db.run('DELETE FROM dishes WHERE id = ?', [id], false);
      return removedPaths;
    });
  },
};
