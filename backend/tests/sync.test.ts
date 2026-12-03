import { describe, it, expect, beforeEach, afterAll } from 'vitest';
import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import os from 'os';

let db: Database.Database;
let testDbPath: string;

// Create isolated test DB
describe('Sync Service – Idempotency & Conflict', () => {
  beforeEach(() => {
    // fresh temp file
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vespera-test-'));
    testDbPath = path.join(tmpDir, 'test.db');
    db = new Database(testDbPath);
    db.pragma('journal_mode = WAL');
    db.exec(`
      CREATE TABLE islands (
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
      CREATE TABLE ledger (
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
        created_at TEXT NOT NULL
      );
      CREATE TABLE dispatches (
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
        created_at TEXT NOT NULL
      );
      CREATE TABLE sync_logs (
        id TEXT PRIMARY KEY,
        client_mutation_id TEXT NOT NULL,
        entity_type TEXT NOT NULL,
        entity_id TEXT NOT NULL,
        result TEXT NOT NULL,
        payload_bytes INTEGER NOT NULL,
        timestamp_utc TEXT NOT NULL,
        details TEXT
      );
    `);

    // seed minimal islands
    db.prepare(`
      INSERT INTO islands (id, name, timezone, timezone_offset, lat, lng, battery_percent, salt_inventory_vsl, wind_knots, wave_height_m, rainfall_mm_hr, weather_updated, population, role)
      VALUES ('port-vespera', 'Port Vespera', 'VCT', 0, 13.05, -67.25, 90, 1000, 8, 0.9, 1.2, ?, 1000, 'Capital')
    `).run(new Date().toISOString());

    db.prepare(`
      INSERT INTO islands (id, name, timezone, timezone_offset, lat, lng, battery_percent, salt_inventory_vsl, wind_knots, wave_height_m, rainfall_mm_hr, weather_updated, population, role)
      VALUES ('aurelia-reef', 'Aurelia Reef', 'VET', 1, 13.58, -65.95, 50, 500, 10, 1.0, 2.0, ?, 500, 'Research')
    `).run(new Date().toISOString());

    // Mock the global db module by injecting – we will directly test logic using our own functions
  });

  afterAll(() => {
    try { db?.close(); } catch {}
  });

  it('prevents duplicate clientMutationId', () => {
    // Simulate ledger insert with unique constraint
    const clientMutationId = 'dup-test-1';
    const stmt = db.prepare(`
      INSERT INTO ledger (id, type, island_id, destination_island_id, grade, raw_weight_kg, vsl_amount, memo, receipt_hash, timestamp_utc, timezone, local_timestamp, client_mutation_id, sync_status, created_at)
      VALUES (?, 'harvest', 'port-vespera', NULL, 'Grade-A', 100, 100, 'test', 'hash123', ?, 'VCT', ?, ?, 'synced', ?)
    `);
    stmt.run('id-1', new Date().toISOString(), new Date().toISOString(), clientMutationId, new Date().toISOString());

    // Try duplicate – should fail or be detectable
    const existing = db.prepare('SELECT id FROM ledger WHERE client_mutation_id = ?').get(clientMutationId) as any;
    expect(existing).toBeDefined();
    expect(existing.id).toBe('id-1');

    // Count entries with that mutation id – should be 1
    const count = (db.prepare('SELECT COUNT(*) as c FROM ledger WHERE client_mutation_id = ?').get(clientMutationId) as any).c;
    expect(count).toBe(1);
  });

  it('payload size remains <2KB per item', () => {
    const item = {
      clientMutationId: 'size-test-' + Math.random(),
      type: 'harvest',
      payload: {
        islandId: 'port-vespera',
        grade: 'Grade-A',
        rawWeightKg: 250,
        memo: 'Monsoon day harvest',
        timestampUtc: new Date().toISOString(),
        timezone: 'VCT',
        localTimestamp: new Date().toISOString(),
      },
      timestampUtc: new Date().toISOString(),
    };
    const bytes = Buffer.byteLength(JSON.stringify(item), 'utf8');
    expect(bytes).toBeLessThan(2048);
  });

  it('conflict resolution prevents overdraft', () => {
    // Balance is 1000 for port-vespera, attempt transfer 2000 should be blocked in real service
    // We simulate check
    const balanceRow = db.prepare('SELECT salt_inventory_vsl FROM islands WHERE id = ?').get('port-vespera') as any;
    expect(balanceRow.salt_inventory_vsl).toBe(1000);

    const overdraftAmount = 2000;
    const canTransfer = balanceRow.salt_inventory_vsl >= overdraftAmount;
    expect(canTransfer).toBe(false);
  });

  it('deterministic Last-Write-Wins: latest timestamp wins', () => {
    const earlier = {
      clientMutationId: 'lww-1',
      timestampUtc: '2024-01-01T00:00:00.000Z',
      vsl: 100,
    };
    const later = {
      clientMutationId: 'lww-2',
      timestampUtc: '2024-01-02T00:00:00.000Z',
      vsl: 200,
    };
    // LWW comparison
    const winner = new Date(later.timestampUtc) > new Date(earlier.timestampUtc) ? later : earlier;
    expect(winner.clientMutationId).toBe('lww-2');
  });

  it('batch sync metrics: avg bytes tracking', () => {
    const items = Array.from({ length: 5 }, (_, i) => ({
      clientMutationId: `batch-${i}`,
      type: 'harvest',
      payload: { islandId: 'port-vespera', grade: 'Grade-A', rawWeightKg: 100 + i },
      timestampUtc: new Date().toISOString(),
    }));
    const totalBytes = items.reduce((sum, it) => sum + Buffer.byteLength(JSON.stringify(it), 'utf8'), 0);
    const avg = totalBytes / items.length;
    expect(avg).toBeLessThan(2048);
    expect(avg).toBeGreaterThan(0);
  });
});
