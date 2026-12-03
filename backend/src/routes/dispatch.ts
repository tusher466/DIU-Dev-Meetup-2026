import { Router } from 'express';
import { db } from '../db/database.js';
import { z } from 'zod';
import { validateBody } from '../middleware/validate.js';
import crypto from 'crypto';
import { getAllCorridors, getCorridorByIslands, scoreCorridorRisk } from '../services/monsoonRiskService.js';

const router = Router();

const dispatchSchema = z.object({
  originIslandId: z.string().min(1),
  destinationIslandId: z.string().min(1),
  cargoType: z.enum(['Sea Salt Export', 'Medical Supplies', 'Solar Batteries', 'Fresh Water']),
  weightKg: z.number().positive().max(50000),
  vesselName: z.string().min(2).max(80),
  timestampUtc: z.string().optional(),
  timezone: z.enum(['VWT', 'VCT', 'VET']).optional(),
  localTimestamp: z.string().optional(),
  clientMutationId: z.string().min(1),
  overrideJustification: z.string().optional(),
});

function formatDispatch(r: any) {
  return {
    id: r.id,
    originIslandId: r.origin_island_id,
    destinationIslandId: r.destination_island_id,
    cargoType: r.cargo_type,
    weightKg: r.weight_kg,
    vesselName: r.vessel_name,
    status: r.status,
    riskSnapshot: r.risk_snapshot,
    corridorId: r.corridor_id,
    overrideJustification: r.override_justification || undefined,
    timestampUtc: r.timestamp_utc,
    timezone: r.timezone,
    localTimestamp: r.local_timestamp,
    clientMutationId: r.client_mutation_id,
    syncStatus: r.sync_status,
    createdAt: r.created_at,
  };
}

router.get('/corridors', (_req, res) => {
  const corridors = getAllCorridors();
  // For UI simplicity return unique pairs for map
  const unique = new Map<string, typeof corridors[0]>();
  corridors.forEach(c => {
    const key = [c.originIslandId, c.destinationIslandId].sort().join('-');
    if (!unique.has(key)) unique.set(key, c);
  });
  const all = getAllCorridors();
  res.json({ corridors: all, uniqueCorridors: Array.from(unique.values()), count: all.length });
});

router.get('/', (req, res) => {
  const { islandId, status } = req.query as any;
  let q = 'SELECT * FROM dispatches';
  const conds: string[] = [];
  const params: any[] = [];
  if (islandId) {
    conds.push('(origin_island_id = ? OR destination_island_id = ?)');
    params.push(islandId, islandId);
  }
  if (status) {
    conds.push('status = ?');
    params.push(status);
  }
  if (conds.length) q += ' WHERE ' + conds.join(' AND ');
  q += ' ORDER BY timestamp_utc DESC LIMIT 200';
  const rows = db.prepare(q).all(...params) as any[];
  res.json({ dispatches: rows.map(formatDispatch) });
});

router.post('/', validateBody(dispatchSchema), (req, res) => {
  const {
    originIslandId,
    destinationIslandId,
    cargoType,
    weightKg,
    vesselName,
    timestampUtc,
    timezone,
    localTimestamp,
    clientMutationId,
    overrideJustification,
  } = req.body;

  if (originIslandId === destinationIslandId) {
    return res.status(400).json({ error: 'Origin and destination cannot be same' });
  }

  const existing = db.prepare('SELECT * FROM dispatches WHERE client_mutation_id = ?').get(clientMutationId) as any;
  if (existing) {
    return res.json({ dispatch: formatDispatch(existing), duplicate: true });
  }

  const originIsland = db.prepare('SELECT * FROM islands WHERE id = ?').get(originIslandId) as any;
  const destIsland = db.prepare('SELECT * FROM islands WHERE id = ?').get(destinationIslandId) as any;
  if (!originIsland || !destIsland) {
    return res.status(404).json({ error: 'Island not found' });
  }

  const corridor = getCorridorByIslands(originIslandId, destinationIslandId);
  if (!corridor) {
    return res.status(404).json({ error: 'Corridor not found for island pair' });
  }

  const riskEval = scoreCorridorRisk({
    windKnots: corridor.windKnots,
    waveHeightM: corridor.waveHeightM,
    rainfallMmHr: corridor.rainfallMmHr,
  });

  // Safety guardrail
  if (riskEval.risk === 'LOCKED') {
    const isEmergency = cargoType === 'Medical Supplies' && overrideJustification && overrideJustification.trim().length > 10;
    if (!isEmergency) {
      // Still store as blocked for audit, but return 423 Locked
      const id = crypto.randomUUID();
      const now = new Date().toISOString();
      const utc = timestampUtc || now;
      const tz = timezone || originIsland.timezone;
      const localTs = localTimestamp || utc;

      db.prepare(`
        INSERT INTO dispatches (id, origin_island_id, destination_island_id, cargo_type, weight_kg, vessel_name, status, risk_snapshot, corridor_id, override_justification, timestamp_utc, timezone, local_timestamp, client_mutation_id, sync_status, created_at)
        VALUES (?, ?, ?, ?, ?, ?, 'blocked', ?, ?, ?, ?, ?, ?, ?, 'synced', ?)
      `).run(
        id,
        originIslandId,
        destinationIslandId,
        cargoType,
        weightKg,
        vesselName,
        riskEval.risk,
        corridor.id,
        null,
        utc,
        tz,
        localTs,
        clientMutationId,
        now
      );

      db.prepare(`
        INSERT INTO sync_logs (id, client_mutation_id, entity_type, entity_id, result, payload_bytes, timestamp_utc, details)
        VALUES (?, ?, 'dispatch', ?, 'BLOCKED', ?, ?, ?)
      `).run(crypto.randomUUID(), clientMutationId, id, Buffer.byteLength(JSON.stringify(req.body)), now, `Locked: ${riskEval.reason}`);

      return res.status(423).json({
        error: `Corridor LOCKED – dispatch prevented`,
        reason: riskEval.reason,
        risk: riskEval.risk,
        nextSafeWindow: riskEval.nextSafeWindow,
        dispatch: formatDispatch(db.prepare('SELECT * FROM dispatches WHERE id = ?').get(id) as any),
      });
    }
  }

  const id = crypto.randomUUID();
  const now = new Date().toISOString();
  const utc = timestampUtc || now;
  const tz = timezone || originIsland.timezone;
  const localTs = localTimestamp || utc;

  let status: string = 'pending';
  if (riskEval.risk === 'SAFE') status = 'in_transit';
  else if (riskEval.risk === 'CAUTION') status = 'pending';
  else if (riskEval.risk === 'LOCKED' && cargoType === 'Medical Supplies') status = 'override_approved';

  db.prepare(`
    INSERT INTO dispatches (id, origin_island_id, destination_island_id, cargo_type, weight_kg, vessel_name, status, risk_snapshot, corridor_id, override_justification, timestamp_utc, timezone, local_timestamp, client_mutation_id, sync_status, created_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', ?)
  `).run(
    id,
    originIslandId,
    destinationIslandId,
    cargoType,
    weightKg,
    vesselName,
    status,
    riskEval.risk,
    corridor.id,
    overrideJustification || null,
    utc,
    tz,
    localTs,
    clientMutationId,
    now
  );

  db.prepare(`
    INSERT INTO sync_logs (id, client_mutation_id, entity_type, entity_id, result, payload_bytes, timestamp_utc, details)
    VALUES (?, ?, 'dispatch', ?, 'APPLIED', ?, ?, ?)
  `).run(crypto.randomUUID(), clientMutationId, id, Buffer.byteLength(JSON.stringify(req.body)), now, `Dispatch ${status} via ${riskEval.risk}`);

  const row = db.prepare('SELECT * FROM dispatches WHERE id = ?').get(id) as any;
  res.status(201).json({
    dispatch: formatDispatch(row),
    corridor,
    risk: riskEval,
    payloadBytes: Buffer.byteLength(JSON.stringify(req.body)),
  });
});

export default router;
