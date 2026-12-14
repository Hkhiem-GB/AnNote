import { Capacitor } from '@capacitor/core';
import { CapacitorSQLite, SQLiteConnection, type SQLiteDBConnection } from '@capacitor-community/sqlite';
import { APP_INFO } from '../utils/constants';
import { DATABASE_MIGRATIONS, LATEST_DB_VERSION } from './migrations';

class SqliteClient {
  private sqlite: SQLiteConnection;
  private db: SQLiteDBConnection | null = null;
  private initPromise: Promise<void> | null = null;
  private initialized = false;
  private txLock: Promise<void> = Promise.resolve();

  constructor() {
    this.sqlite = new SQLiteConnection(CapacitorSQLite);
  }

  async init(): Promise<void> {
    if (this.initialized && this.db) return;
    if (this.initPromise) return this.initPromise;

    this.initPromise = Promise.race([
      this.performInit(),
      new Promise<never>((_, reject) =>
        window.setTimeout(
          () => reject(new Error('Khởi tạo cơ sở dữ liệu SQLite quá thời gian chờ.')),
          10000
        )
      ),
    ]);
    try {
      await this.initPromise;
    } catch (error) {
      this.initPromise = null;
      throw error;
    }
  }

  private async performInit(): Promise<void> {
    const platform = Capacitor.getPlatform();

    if (platform === 'web') {
      const { defineCustomElements: jeepSqliteDefine } = await import('jeep-sqlite/loader');
      jeepSqliteDefine(window);
      if (!document.querySelector('jeep-sqlite')) {
        const jeepEl = document.createElement('jeep-sqlite');
        document.body.appendChild(jeepEl);
      }
      await customElements.whenDefined('jeep-sqlite');
      await Promise.race([
        this.sqlite.initWebStore(),
        new Promise<never>((_, reject) =>
          window.setTimeout(
            () => reject(new Error('Khởi tạo SQLite WebAssembly quá thời gian chờ.')),
            8000
          )
        ),
      ]);
    }

    const retCC = (await this.sqlite.checkConnectionsConsistency()).result;
    const isConn = (await this.sqlite.isConnection(APP_INFO.dbName, false)).result;

    if (retCC && isConn) {
      this.db = await this.sqlite.retrieveConnection(APP_INFO.dbName, false);
    } else {
      this.db = await this.sqlite.createConnection(
        APP_INFO.dbName,
        false,
        'no-encryption',
        LATEST_DB_VERSION,
        false
      );
    }

    await this.db.open();
    await this.db.execute('PRAGMA foreign_keys = ON;', false);
    await this.runMigrations();
    await this.persistWebStore();

    this.initialized = true;
  }

  private async runMigrations(): Promise<void> {
    if (!this.db) throw new Error('Database connection not opened');

    await this.db.execute(
      `CREATE TABLE IF NOT EXISTS schema_migrations (
        version INTEGER PRIMARY KEY,
        name TEXT NOT NULL,
        applied_at TEXT NOT NULL DEFAULT (datetime('now', 'localtime'))
      );`,
      false
    );

    const rows = await this.db.query('SELECT version FROM schema_migrations ORDER BY version ASC');
    const appliedVersions = new Set<number>(
      (rows.values ?? []).map((row) => Number((row as { version: number }).version))
    );

    for (const migration of DATABASE_MIGRATIONS) {
      if (appliedVersions.has(migration.version)) continue;
      await this.db.beginTransaction();
      try {
        await migration.up(this.db);
        await this.db.run(
          'INSERT INTO schema_migrations (version, name) VALUES (?, ?)',
          [migration.version, migration.name],
          false
        );
        await this.db.commitTransaction();
      } catch (error) {
        await this.db.rollbackTransaction().catch(() => {});
        throw error;
      }
    }
  }

  async persistWebStore(): Promise<void> {
    if (Capacitor.getPlatform() === 'web') {
      await this.sqlite.saveToStore(APP_INFO.dbName);
    }
  }

  async query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
    await this.init();
    if (!this.db) throw new Error('Database not initialized');
    const res = await this.db.query(sql, params);
    return (res.values ?? []) as T[];
  }

  async run(
    sql: string,
    params: unknown[] = [],
    autoPersist = true
  ): Promise<{ lastId: number; changes: number }> {
    await this.init();
    if (!this.db) throw new Error('Database not initialized');
    const res = await this.db.run(sql, params, false);
    if (autoPersist) {
      await this.persistWebStore();
    }
    return {
      lastId: res.changes?.lastId ?? 0,
      changes: res.changes?.changes ?? 0,
    };
  }

  async execute(statements: string, autoPersist = true): Promise<void> {
    await this.init();
    if (!this.db) throw new Error('Database not initialized');
    await this.db.execute(statements, false);
    if (autoPersist) {
      await this.persistWebStore();
    }
  }

  async withTransaction<T>(fn: (db: SQLiteDBConnection) => Promise<T>): Promise<T> {
    await this.init();
    const runTask = async (): Promise<T> => {
      if (!this.db) throw new Error('Database not initialized');
      await this.db.beginTransaction();
      try {
        const result = await fn(this.db);
        await this.db.commitTransaction();
        await this.persistWebStore();
        return result;
      } catch (error) {
        await this.db.rollbackTransaction().catch(() => {});
        throw error;
      }
    };

    const next = this.txLock.then(runTask, runTask);
    this.txLock = next.then(
      () => undefined,
      () => undefined
    );
    return next;
  }

  async getCurrentDbVersion(): Promise<number> {
    const rows = await this.query<{ version: number }>(
      'SELECT COALESCE(MAX(version), 0) AS version FROM schema_migrations'
    );
    return Number(rows[0]?.version ?? 0);
  }
}

export const sqliteClient = new SqliteClient();
