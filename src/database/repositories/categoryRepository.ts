import { sqliteClient } from '../sqliteClient';
import type { Category } from '../../types';

export const categoryRepository = {
  async getAll(): Promise<Category[]> {
    return sqliteClient.query<Category>(
      'SELECT id, name, icon, color, sort_order FROM categories ORDER BY sort_order ASC, id ASC'
    );
  },

  async getByPlaceId(placeId: number): Promise<Category[]> {
    return sqliteClient.query<Category>(
      `SELECT c.id, c.name, c.icon, c.color, c.sort_order
       FROM categories c
       INNER JOIN place_categories pc ON pc.category_id = c.id
       WHERE pc.place_id = ?
       ORDER BY c.sort_order ASC, c.id ASC`,
      [placeId]
    );
  },
};
