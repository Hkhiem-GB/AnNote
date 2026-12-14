import { sqliteClient } from '../sqliteClient';
import type { GalleryItem } from '../../types';

interface RawPlaceGalleryRow {
  id: number;
  file_path: string;
  place_id: number;
  place_name: string;
  created_at: string;
}

interface RawDishGalleryRow {
  id: number;
  file_path: string;
  place_id: number;
  place_name: string;
  dish_id: number;
  dish_name: string;
  created_at: string;
}

export const galleryRepository = {
  async getPlacePhotos(): Promise<GalleryItem[]> {
    const rows = await sqliteClient.query<RawPlaceGalleryRow>(
      `SELECT pp.id, pp.file_path, pp.place_id, p.name AS place_name, pp.created_at
       FROM place_photos pp
       INNER JOIN places p ON p.id = pp.place_id
       ORDER BY pp.created_at DESC, pp.id DESC`
    );

    return rows.map((row) => ({
      id: `place-${row.id}`,
      type: 'place',
      file_path: row.file_path,
      place_id: Number(row.place_id),
      place_name: row.place_name,
      created_at: row.created_at,
    }));
  },

  async getDishPhotos(): Promise<GalleryItem[]> {
    const rows = await sqliteClient.query<RawDishGalleryRow>(
      `SELECT dp.id, dp.file_path, d.place_id, p.name AS place_name,
              d.id AS dish_id, d.name AS dish_name, dp.created_at
       FROM dish_photos dp
       INNER JOIN dishes d ON d.id = dp.dish_id
       INNER JOIN places p ON p.id = d.place_id
       ORDER BY dp.created_at DESC, dp.id DESC`
    );

    return rows.map((row) => ({
      id: `dish-${row.id}`,
      type: 'dish',
      file_path: row.file_path,
      place_id: Number(row.place_id),
      place_name: row.place_name,
      dish_id: Number(row.dish_id),
      dish_name: row.dish_name,
      created_at: row.created_at,
    }));
  },

  async getAllPhotos(): Promise<GalleryItem[]> {
    const [placeItems, dishItems] = await Promise.all([
      galleryRepository.getPlacePhotos(),
      galleryRepository.getDishPhotos(),
    ]);

    return [...placeItems, ...dishItems].sort((a, b) =>
      b.created_at.localeCompare(a.created_at)
    );
  },
};
