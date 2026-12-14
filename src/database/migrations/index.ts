import type { SQLiteDBConnection } from '@capacitor-community/sqlite';
import { DEFAULT_CATEGORIES } from '../../utils/constants';

export interface DatabaseMigration {
  version: number;
  name: string;
  up: (db: SQLiteDBConnection) => Promise<void>;
}

export const DATABASE_MIGRATIONS: DatabaseMigration[] = [
  {
    version: 1,
    name: 'initial_schema',
    up: async (db) => {
      await db.execute(
        `
        CREATE TABLE IF NOT EXISTS categories (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL UNIQUE,
          icon TEXT NOT NULL DEFAULT '🍽️',
          color TEXT NOT NULL DEFAULT '#E61C39',
          sort_order INTEGER NOT NULL DEFAULT 0
        );

        CREATE TABLE IF NOT EXISTS places (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          name TEXT NOT NULL,
          address TEXT,
          latitude REAL,
          longitude REAL,
          place_id TEXT,
          phone TEXT,
          cover_photo_path TEXT,
          notes TEXT,
          is_favorite INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
        );

        CREATE TABLE IF NOT EXISTS place_categories (
          place_id INTEGER NOT NULL,
          category_id INTEGER NOT NULL,
          PRIMARY KEY (place_id, category_id),
          FOREIGN KEY (place_id) REFERENCES places(id) ON DELETE CASCADE,
          FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS place_photos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          place_id INTEGER NOT NULL,
          file_path TEXT NOT NULL,
          is_cover INTEGER NOT NULL DEFAULT 0,
          created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
          FOREIGN KEY (place_id) REFERENCES places(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS dishes (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          place_id INTEGER NOT NULL,
          name TEXT NOT NULL,
          price REAL,
          rating INTEGER NOT NULL DEFAULT 5 CHECK (rating >= 1 AND rating <= 5),
          notes TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
          FOREIGN KEY (place_id) REFERENCES places(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS dish_photos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          dish_id INTEGER NOT NULL,
          file_path TEXT NOT NULL,
          created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
          FOREIGN KEY (dish_id) REFERENCES dishes(id) ON DELETE CASCADE
        );

        CREATE TABLE IF NOT EXISTS app_settings (
          key TEXT PRIMARY KEY,
          value TEXT NOT NULL
        );

        CREATE INDEX IF NOT EXISTS idx_places_updated_at ON places(updated_at DESC);
        CREATE INDEX IF NOT EXISTS idx_places_name ON places(name);
        CREATE INDEX IF NOT EXISTS idx_place_categories_category_id ON place_categories(category_id);
        CREATE INDEX IF NOT EXISTS idx_place_photos_place_id ON place_photos(place_id);
        CREATE INDEX IF NOT EXISTS idx_dishes_place_id ON dishes(place_id);
        CREATE INDEX IF NOT EXISTS idx_dish_photos_dish_id ON dish_photos(dish_id);
        `,
        false
      );

      for (const category of DEFAULT_CATEGORIES) {
        await db.run(
          `INSERT OR IGNORE INTO categories (name, icon, color, sort_order) VALUES (?, ?, ?, ?)`,
          [category.name, category.icon, category.color, category.sort_order],
          false
        );
      }

      await db.run(
        `INSERT OR IGNORE INTO app_settings (key, value) VALUES ('app_version', '1.0.0')`,
        [],
        false
      );
    },
  },
  {
    version: 2,
    name: 'allow_zero_rating_and_expand_categories',
    up: async (db) => {
      // Recreate dishes table so rating allows 0..5 with default 0
      await db.execute(
        `
        PRAGMA foreign_keys = OFF;

        CREATE TABLE IF NOT EXISTS dishes_v2 (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          place_id INTEGER NOT NULL,
          name TEXT NOT NULL,
          price REAL,
          rating INTEGER NOT NULL DEFAULT 0 CHECK (rating >= 0 AND rating <= 5),
          notes TEXT,
          created_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
          updated_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime')),
          FOREIGN KEY (place_id) REFERENCES places(id) ON DELETE CASCADE
        );

        INSERT INTO dishes_v2 (id, place_id, name, price, rating, notes, created_at, updated_at)
        SELECT id, place_id, name, price, rating, notes, created_at, updated_at FROM dishes;

        DROP TABLE dishes;
        ALTER TABLE dishes_v2 RENAME TO dishes;
        CREATE INDEX IF NOT EXISTS idx_dishes_place_id ON dishes(place_id);

        PRAGMA foreign_keys = ON;
        `,
        false
      );

      // Seed expanded categories & keep sort_order consistent
      for (const category of DEFAULT_CATEGORIES) {
        await db.run(
          `INSERT OR IGNORE INTO categories (name, icon, color, sort_order) VALUES (?, ?, ?, ?)`,
          [category.name, category.icon, category.color, category.sort_order],
          false
        );
        await db.run(
          `UPDATE categories SET icon = ?, color = ?, sort_order = ? WHERE name = ?`,
          [category.icon, category.color, category.sort_order, category.name],
          false
        );
      }

      await db.run(
        `INSERT OR IGNORE INTO app_settings (key, value) VALUES ('theme', 'dark')`,
        [],
        false
      );
    },
  },
  {
    version: 3,
    name: 'default_light_theme',
    up: async (db) => {
      await db.run(
        `INSERT OR REPLACE INTO app_settings (key, value) VALUES ('theme', 'light')`,
        [],
        false
      );
    },
  },
];

export const LATEST_DB_VERSION = DATABASE_MIGRATIONS[DATABASE_MIGRATIONS.length - 1].version;
