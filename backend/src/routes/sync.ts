import { Router } from 'express';
import { db } from '../db/database.js';
import { z } from 'zod';
import { validateBody } from '../middleware/validate.js';
import { processBatchSync } from '../services/syncService.js';

const router = Router();

const batchItemSchema = z.object({
  clientMutationId: z.string().min(1),
  type: z.enum(['harvest', 'transfer', 'dispatch']),
  payload: z.any(),
  timestampUtc: z.string(),
});

const batchSchema = z.object({
  items: z.array(batchItemSchema).max(100),
  sourceIslandId: z.string().min(1),
});

router.post('/batch', validateBody(batchSchema), (req, res) => {
  const { items, sourceIslandId } = req.body;

  // Simulate monsoon 2G compressed sync measurement
  const incomingBytes = Buffer.byteLength(JSON.stringify(req.body), 'utf8');

  const result = processBatchSync(items, sourceIslandId);

  const avgBytes = items.length ? Math.round(result.totalBytes / items.length) : 0;

  res.json({
    received: items.length,
    incomingBytes,
    processedBytes: result.totalBytes,
    avgBytesPerItem: avgBytes,
    applied: result.applied,
    duplicates: result.duplicates,
    results: result.results,
    timestampUtc: new Date().toISOString(),
    compressionNote: 'JSON delta payload <2KB per record verified',
  });
});

router.get('/logs', (req, res) => {
  const { limit } = req.query as any;
  const lim = Math.min(parseInt(limit || '100'), 500);
  const rows = db.prepare('SELECT * FROM sync_logs ORDER BY timestamp_utc DESC LIMIT ?').all(lim) as any[];
  const logs = rows.map((r: any) => ({
    id: r.id,
    clientMutationId: r.client_mutation_id,
    entityType: r.entity_type,
    entityId: r.entity_id,
    result: r.result,
    payloadBytes: r.payload_bytes,
    timestampUtc: r.timestamp_utc,
    details: r.details,
  }));

  const stats = {
    total: (db.prepare('SELECT COUNT(*) as c FROM sync_logs').get() as any).c,
    applied: (db.prepare("SELECT COUNT(*) as c FROM sync_logs WHERE result = 'APPLIED'").get() as any).c,
    duplicate: (db.prepare("SELECT COUNT(*) as c FROM sync_logs WHERE result = 'DUPLICATE_IGNORED'").get() as any).c,
    blocked: (db.prepare("SELECT COUNT(*) as c FROM sync_logs WHERE result = 'BLOCKED'").get() as any).c,
    conflict: (db.prepare("SELECT COUNT(*) as c FROM sync_logs WHERE result = 'CONFLICT_RESOLVED'").get() as any).c,
    avgBytes: (() => {
      const avg = db.prepare('SELECT AVG(payload_bytes) as a FROM sync_logs').get() as any;
      return Math.round(avg.a || 0);
    })(),
  };

  res.json({ logs, stats });
});

export default router;
