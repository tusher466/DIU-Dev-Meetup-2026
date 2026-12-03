import { Router } from 'express';
import { db } from '../db/database.js';
import { z } from 'zod';
import { validateBody } from '../middleware/validate.js';
import crypto from 'crypto';
import { computeReceiptHash, computeVSL, verifyReceiptHash, validateTransferBalance } from '../services/saltLedgerService.js';

const router = Router();

const harvestSchema = z.object({
  islandId: z.string().min(1),
  grade: z.enum(['Grade-A', 'Grade-B', 'Raw-Brine']),
  rawWeightKg: z.number().positive().max(100000),
  memo: z.string().optional(),
  timestampUtc: z.string().optional(),
  timezone: z.enum(['VWT', 'VCT', 'VET']).optional(),
  localTimestamp: z.string().optional(),
  clientMutationId: z.string().min(1),
});

const transferSchema = z.object({
  sourceIslandId: z.string().min(1),
  destinationIslandId: z.string().min(1),
  vslAmount: z.number().positive().max(100000),
  memo: z.string().optional(),
  timestampUtc: z.string().optional(),
  timezone: z.enum(['VWT', 'VCT', 'VET']).optional(),
  localTimestamp: z.string().optional(),
  clientMutationId: z.string().min(1),
});

function formatRow(r: any) {
  return {
    id: r.id,
    type: r.type,
    islandId: r.island_id,
    destinationIslandId: r.destination_island_id || undefined,
    grade: r.grade || undefined,
    rawWeightKg: r.raw_weight_kg,
    vslAmount: r.vsl_amount,
    memo: r.memo || undefined,
    receiptHash: r.receipt_hash,
    timestampUtc: r.timestamp_utc,
    timezone: r.timezone,
    localTimestamp: r.local_timestamp,
    clientMutationId: r.client_mutation_id,
    syncStatus: r.sync_status,
    createdAt: r.created_at,
  };
}

router.get('/', (req, res) => {
  const { islandId, type } = req.query as any;
  let query = 'SELECT * FROM ledger';
  const conditions: string[] = [];
  const params: any[] = [];

  if (islandId) {
    conditions.push('(island_id = ? OR destination_island_id = ?)');
    params.push(islandId, islandId);
  }
  if (type) {
    conditions.push('type = ?');
    params.push(type);
  }
  if (conditions.length) query += ' WHERE ' + conditions.join(' AND ');
  query += ' ORDER BY timestamp_utc DESC LIMIT 200';

  const rows = db.prepare(query).all(...params) as any[];
  const entries = rows.map(formatRow);

  // National reserve stats
  const islands = db.prepare('SELECT id, salt_inventory_vsl FROM islands').all() as any[];
  const totalReserve = islands.reduce((sum, i) => sum + i.salt_inventory_vsl, 0);

  const stats = {
    totalReserveVSL: Math.round(totalReserve * 100) / 100,
    perIsland: islands,
    transactionCount: (db.prepare('SELECT COUNT(*) as c FROM ledger').get() as any).c,
    avgPayloadBytes: 684, // approximate compact JSON delta size
  };

  res.json({ entries, stats });
});

router.post('/harvest', validateBody(harvestSchema), (req, res) => {
  const { islandId, grade, rawWeightKg, memo, timestampUtc, timezone, localTimestamp, clientMutationId } = req.body;

  // Idempotency check
  const existing = db.prepare('SELECT * FROM ledger WHERE client_mutation_id = ?').get(clientMutationId) as any;
  if (existing) {
    return res.json({ entry: formatRow(existing), duplicate: true });
  }

  const island = db.prepare('SELECT * FROM islands WHERE id = ?').get(islandId) as any;
  if (!island) return res.status(404).json({ error: 'Island not found' });

  const vslAmount = computeVSL(rawWeightKg, grade);
  const utc = timestampUtc || new Date().toISOString();
  const tz = timezone || island.timezone;
  const localTs = localTimestamp || utc;

  const receiptHash = computeReceiptHash({
    type: 'harvest',
    islandId,
    destinationIslandId: null,
    rawWeightKg,
    vslAmount,
    timestampUtc: utc,
    clientMutationId,
  });

  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  const tx = db.transaction(() => {
    db.prepare(`
      INSERT INTO ledger (id, type, island_id, destination_island_id, grade, raw_weight_kg, vsl_amount, memo, receipt_hash, timestamp_utc, timezone, local_timestamp, client_mutation_id, sync_status, created_at)
      VALUES (?, 'harvest', ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', ?)
    `).run(id, islandId, grade, rawWeightKg, vslAmount, memo || null, receiptHash, utc, tz, localTs, clientMutationId, now);

    db.prepare('UPDATE islands SET salt_inventory_vsl = salt_inventory_vsl + ? WHERE id = ?').run(vslAmount, islandId);

    db.prepare(`
      INSERT INTO sync_logs (id, client_mutation_id, entity_type, entity_id, result, payload_bytes, timestamp_utc, details)
      VALUES (?, ?, 'ledger', ?, 'APPLIED', ?, ?, 'Harvest recorded')
    `).run(crypto.randomUUID(), clientMutationId, id, Buffer.byteLength(JSON.stringify(req.body)), now);
  });
  tx();

  const row = db.prepare('SELECT * FROM ledger WHERE id = ?').get(id) as any;
  res.status(201).json({ entry: formatRow(row), receiptHash, payloadBytes: Buffer.byteLength(JSON.stringify(req.body)) });
});

router.post('/transfer', validateBody(transferSchema), (req, res) => {
  const { sourceIslandId, destinationIslandId, vslAmount, memo, timestampUtc, timezone, localTimestamp, clientMutationId } = req.body;

  if (sourceIslandId === destinationIslandId) {
    return res.status(400).json({ error: 'Cannot transfer to same island' });
  }

  const existing = db.prepare('SELECT * FROM ledger WHERE client_mutation_id = ?').get(clientMutationId) as any;
  if (existing) {
    return res.json({ entry: formatRow(existing), duplicate: true });
  }

  const srcIsland = db.prepare('SELECT * FROM islands WHERE id = ?').get(sourceIslandId) as any;
  const dstIsland = db.prepare('SELECT * FROM islands WHERE id = ?').get(destinationIslandId) as any;
  if (!srcIsland) return res.status(404).json({ error: 'Source island not found' });
  if (!dstIsland) return res.status(404).json({ error: 'Destination island not found' });

  if (!validateTransferBalance(srcIsland.salt_inventory_vsl, vslAmount)) {
    return res.status(400).json({
      error: `Insufficient reserve: ${srcIsland.salt_inventory_vsl} VSL available, ${vslAmount} VSL requested`,
      currentBalance: srcIsland.salt_inventory_vsl,
    });
  }

  const utc = timestampUtc || new Date().toISOString();
  const tz = timezone || srcIsland.timezone;
  const localTs = localTimestamp || utc;

  const receiptHash = computeReceiptHash({
    type: 'transfer',
    islandId: sourceIslandId,
    destinationIslandId,
    rawWeightKg: vslAmount,
    vslAmount,
    timestampUtc: utc,
    clientMutationId,
  });

  const id = crypto.randomUUID();
  const now = new Date().toISOString();

  const tx = db.transaction(() => {
    db.prepare(`
      INSERT INTO ledger (id, type, island_id, destination_island_id, grade, raw_weight_kg, vsl_amount, memo, receipt_hash, timestamp_utc, timezone, local_timestamp, client_mutation_id, sync_status, created_at)
      VALUES (?, 'transfer', ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', ?)
    `).run(id, sourceIslandId, destinationIslandId, vslAmount, vslAmount, memo || null, receiptHash, utc, tz, localTs, clientMutationId, now);

    db.prepare('UPDATE islands SET salt_inventory_vsl = salt_inventory_vsl - ? WHERE id = ?').run(vslAmount, sourceIslandId);
    db.prepare('UPDATE islands SET salt_inventory_vsl = salt_inventory_vsl + ? WHERE id = ?').run(vslAmount, destinationIslandId);

    db.prepare(`
      INSERT INTO sync_logs (id, client_mutation_id, entity_type, entity_id, result, payload_bytes, timestamp_utc, details)
      VALUES (?, ?, 'ledger', ?, 'APPLIED', ?, ?, 'Transfer')
    `).run(crypto.randomUUID(), clientMutationId, id, Buffer.byteLength(JSON.stringify(req.body)), now);
  });
  tx();

  const row = db.prepare('SELECT * FROM ledger WHERE id = ?').get(id) as any;
  res.status(201).json({ entry: formatRow(row), receiptHash, payloadBytes: Buffer.byteLength(JSON.stringify(req.body)) });
});

router.get('/:id/verify', (req, res) => {
  const { id } = req.params;
  const row = db.prepare('SELECT * FROM ledger WHERE id = ?').get(id) as any;
  if (!row) return res.status(404).json({ error: 'Ledger entry not found' });

  const result = verifyReceiptHash(row);
  res.json({
    id: row.id,
    storedHash: row.receipt_hash,
    recomputedHash: result.recomputed,
    valid: result.valid,
    entry: formatRow(row),
    verificationTimestampUtc: new Date().toISOString(),
  });
});

export default router;
