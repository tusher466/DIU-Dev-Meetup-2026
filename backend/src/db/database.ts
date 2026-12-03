import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { env } from '../config/env.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Resolve DB path relative to backend root
let dbPath = env.DB_PATH;
if (!path.isAbsolute(dbPath)) {
  dbPath = path.resolve(__dirname, '../../', dbPath);
}

const dir = path.dirname(dbPath);
if (!fs.existsSync(dir)) {
  fs.mkdirSync(dir, { recursive: true });
}

export const db = new Database(dbPath);

db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initSchema() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS islands (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      timezone TEXT NOT NULL,
      timezone_offset INTEGER NOT NULL,
      lat REAL NOT NULL,
      lng REAL NOT NULL,
      battery_percent INTEGER NOT NULL,
      salt_inventory_vsl REAL NOT NULL,
      wind_knots REAL NOT NULL,
      wave_height_m REAL NOT NULL,
      rainfall_mm_hr REAL NOT NULL,
      weather_updated TEXT NOT NULL,
      population INTEGER NOT NULL,
      role TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ledger (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      island_id TEXT NOT NULL,
      destination_island_id TEXT,
      grade TEXT,
      raw_weight_kg REAL NOT NULL,
      vsl_amount REAL NOT NULL,
      memo TEXT,
      receipt_hash TEXT NOT NULL,
      timestamp_utc TEXT NOT NULL,
      timezone TEXT NOT NULL,
      local_timestamp TEXT NOT NULL,
      client_mutation_id TEXT UNIQUE NOT NULL,
      sync_status TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(island_id) REFERENCES islands(id),
      FOREIGN KEY(destination_island_id) REFERENCES islands(id)
    );

    CREATE TABLE IF NOT EXISTS dispatches (
      id TEXT PRIMARY KEY,
      origin_island_id TEXT NOT NULL,
      destination_island_id TEXT NOT NULL,
      cargo_type TEXT NOT NULL,
      weight_kg REAL NOT NULL,
      vessel_name TEXT NOT NULL,
      status TEXT NOT NULL,
      risk_snapshot TEXT NOT NULL,
      corridor_id TEXT NOT NULL,
      override_justification TEXT,
      timestamp_utc TEXT NOT NULL,
      timezone TEXT NOT NULL,
      local_timestamp TEXT NOT NULL,
      client_mutation_id TEXT UNIQUE NOT NULL,
      sync_status TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY(origin_island_id) REFERENCES islands(id),
      FOREIGN KEY(destination_island_id) REFERENCES islands(id)
    );

    CREATE TABLE IF NOT EXISTS sync_logs (
      id TEXT PRIMARY KEY,
      client_mutation_id TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT NOT NULL,
      result TEXT NOT NULL,
      payload_bytes INTEGER NOT NULL,
      timestamp_utc TEXT NOT NULL,
      details TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_ledger_island ON ledger(island_id);
    CREATE INDEX IF NOT EXISTS idx_ledger_client_mutation ON ledger(client_mutation_id);
    CREATE INDEX IF NOT EXISTS idx_dispatch_client_mutation ON dispatches(client_mutation_id);
    CREATE INDEX IF NOT EXISTS idx_sync_logs_client_mutation ON sync_logs(client_mutation_id);
  `);
}

// Initialize on import for server use, but allow explicit control in tests
if (env.NODE_ENV !== 'test') {
  initSchema();
}
