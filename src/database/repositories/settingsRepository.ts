import { sqliteClient } from '../sqliteClient';

export const settingsRepository = {
  async get(key: string): Promise<string | null> {
    const rows = await sqliteClient.query<{ value: string }>(
      'SELECT value FROM app_settings WHERE key = ?',
      [key]
    );
    return rows[0]?.value ?? null;
  },

  async set(key: string, value: string): Promise<void> {
    await sqliteClient.run(
      'INSERT OR REPLACE INTO app_settings (key, value) VALUES (?, ?)',
      [key, value]
    );
  },
};
