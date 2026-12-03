import { db } from '../db/database.js';
import crypto from 'crypto';
import { computeReceiptHash, computeVSL } from './saltLedgerService.js';
import { scoreCorridorRisk, getCorridorByIslands } from './monsoonRiskService.js';
import type { BatchSyncItem, BatchSyncResultItem, SaltGrade } from '../models/types.js';

export function processBatchSync(items: BatchSyncItem[], sourceIslandId: string): {
  results: BatchSyncResultItem[];
  totalBytes: number;
  applied: number;
  duplicates: number;
} {
  const results: BatchSyncResultItem[] = [];
  let totalBytes = 0;
  let applied = 0;
  let duplicates = 0;

  const tx = db.transaction(() => {
    for (const item of items) {
      const payloadBytes = Buffer.byteLength(JSON.stringify(item), 'utf8');
      totalBytes += payloadBytes;

      // Idempotency check
      const existingLedger = db.prepare('SELECT id FROM ledger WHERE client_mutation_id = ?').get(item.clientMutationId) as { id: string } | undefined;
      const existingDispatch = db.prepare('SELECT id FROM dispatches WHERE client_mutation_id = ?').get(item.clientMutationId) as { id: string } | undefined;

      if (existingLedger || existingDispatch) {
        // duplicate
        const entityId = existingLedger?.id || existingDispatch?.id || 'unknown';
        db.prepare(`
          INSERT OR IGNORE INTO sync_logs (id, client_mutation_id, entity_type, entity_id, result, payload_bytes, timestamp_utc, details)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?)
        `).run(
          crypto.randomUUID(),
          item.clientMutationId,
          existingLedger ? 'ledger' : 'dispatch',
          entityId,
          'DUPLICATE_IGNORED',
          payloadBytes,
          new Date().toISOString(),
          'Duplicate idempotency key ignored'
        );
        results.push({
          clientMutationId: item.clientMutationId,
          status: 'DUPLICATE_IGNORED',
          entityId,
          bytes: payloadBytes,
          message: 'Already applied',
        });
        duplicates++;
        continue;
      }

      try {
        if (item.type === 'harvest') {
          const { islandId, grade, rawWeightKg, memo, timestampUtc, timezone, localTimestamp } = item.payload;
          const vslAmount = computeVSL(rawWeightKg, grade as SaltGrade);
          const receiptHash = computeReceiptHash({
            type: 'harvest',
            islandId,
            destinationIslandId: null,
            rawWeightKg,
            vslAmount,
            timestampUtc,
            clientMutationId: item.clientMutationId,
          });

          const id = crypto.randomUUID();
          db.prepare(`
            INSERT INTO ledger (id, type, island_id, destination_island_id, grade, raw_weight_kg, vsl_amount, memo, receipt_hash, timestamp_utc, timezone, local_timestamp, client_mutation_id, sync_status, created_at)
            VALUES (?, 'harvest', ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', ?)
          `).run(
            id,
            islandId,
            grade,
            rawWeightKg,
            vslAmount,
            memo || null,
            receiptHash,
            timestampUtc,
            timezone,
            localTimestamp,
            item.clientMutationId,
            new Date().toISOString()
          );

          db.prepare('UPDATE islands SET salt_inventory_vsl = salt_inventory_vsl + ? WHERE id = ?').run(vslAmount, islandId);

          db.prepare(`
            INSERT INTO sync_logs (id, client_mutation_id, entity_type, entity_id, result, payload_bytes, timestamp_utc, details)
            VALUES (?, ?, 'ledger', ?, 'APPLIED', ?, ?, 'Harvest applied via sync')
          `).run(crypto.randomUUID(), item.clientMutationId, id, payloadBytes, new Date().toISOString());

          results.push({
            clientMutationId: item.clientMutationId,
            status: 'APPLIED',
            entityId: id,
            receiptHash,
            bytes: payloadBytes,
          });
          applied++;
        } else if (item.type === 'transfer') {
          const { sourceIslandId: src, destinationIslandId, vslAmount, memo, timestampUtc, timezone, localTimestamp, rawWeightKg } = item.payload;
          const origin = db.prepare('SELECT salt_inventory_vsl FROM islands WHERE id = ?').get(src) as { salt_inventory_vsl: number } | undefined;
          if (!origin) {
            results.push({ clientMutationId: item.clientMutationId, status: 'ERROR', bytes: payloadBytes, message: 'Source island not found' });
            continue;
          }
          if (origin.salt_inventory_vsl < vslAmount) {
            // Conflict resolution: Last-Write-Wins fails if overdraft, we log CONFLICT_RESOLVED with adjusted? For spec, we prevent overdraft -> BLOCKED but logged as conflict resolved with partial? Simpler: BLOCKED result
            db.prepare(`
              INSERT INTO sync_logs (id, client_mutation_id, entity_type, entity_id, result, payload_bytes, timestamp_utc, details)
              VALUES (?, ?, 'ledger', 'n/a', 'CONFLICT_RESOLVED', ?, ?, ?)
            `).run(crypto.randomUUID(), item.clientMutationId, payloadBytes, new Date().toISOString(), `Overdraft prevented: balance ${origin.salt_inventory_vsl} < ${vslAmount}`);

            results.push({
              clientMutationId: item.clientMutationId,
              status: 'BLOCKED',
              bytes: payloadBytes,
              message: `Insufficient balance: ${origin.salt_inventory_vsl} VSL available`,
            });
            continue;
          }

          const receiptHash = computeReceiptHash({
            type: 'transfer',
            islandId: src,
            destinationIslandId,
            rawWeightKg: rawWeightKg || vslAmount,
            vslAmount,
            timestampUtc,
            clientMutationId: item.clientMutationId,
          });

          const id = crypto.randomUUID();
          db.prepare(`
            INSERT INTO ledger (id, type, island_id, destination_island_id, grade, raw_weight_kg, vsl_amount, memo, receipt_hash, timestamp_utc, timezone, local_timestamp, client_mutation_id, sync_status, created_at)
            VALUES (?, 'transfer', ?, ?, NULL, ?, ?, ?, ?, ?, ?, ?, ?, 'synced', ?)
          `).run(
            id,
            src,
            destinationIslandId,
            rawWeightKg || vslAmount,
            vslAmount,
            memo || null,
            receiptHash,
            timestampUtc,
            timezone,
            localTimestamp,
            item.clientMutationId,
            new Date().toISOString()
          );

          db.prepare('UPDATE islands SET salt_inventory_vsl = salt_inventory_vsl - ? WHERE id = ?').run(vslAmount, src);
          db.prepare('UPDATE islands SET salt_inventory_vsl = salt_inventory_vsl + ? WHERE id = ?').run(vslAmount, destinationIslandId);

          db.prepare(`
            INSERT INTO sync_logs (id, client_mutation_id, entity_type, entity_id, result, payload_bytes, timestamp_utc, details)
            VALUES (?, ?, 'ledger', ?, 'APPLIED', ?, ?, 'Transfer applied')
          `).run(crypto.randomUUID(), item.clientMutationId, id, payloadBytes, new Date().toISOString());

          results.push({
            clientMutationId: item.clientMutationId,
            status: 'APPLIED',
            entityId: id,
            receiptHash,
            bytes: payloadBytes,
          });
          applied++;
        } else if (item.type === 'dispatch') {
          const {
            originIslandId,
            destinationIslandId,
            cargoType,
            weightKg,
            vesselName,
            timestampUtc,
            timezone,
            localTimestamp,
            overrideJustification,
          } = item.payload;

          const corridor = getCorridorByIslands(originIslandId, destinationIslandId);
          if (!corridor) {
            results.push({ clientMutationId: item.clientMutationId, status: 'ERROR', bytes: payloadBytes, message: 'Corridor not found' });
            continue;
          }

          const riskScore = scoreCorridorRisk({
            windKnots: corridor.windKnots,
            waveHeightM: corridor.waveHeightM,
            rainfallMmHr: corridor.rainfallMmHr,
          });

          let status: 'pending' | 'in_transit' | 'delivered' | 'blocked' | 'override_approved' = 'pending';
          let resultType: 'APPLIED' | 'BLOCKED' | 'CONFLICT_RESOLVED' = 'APPLIED';

          if (riskScore.risk === 'LOCKED') {
            if (cargoType === 'Medical Supplies' && overrideJustification) {
              status = 'override_approved';
              resultType = 'APPLIED';
            } else {
              status = 'blocked';
              resultType = 'BLOCKED';
            }
          } else if (riskScore.risk === 'CAUTION') {
            status = 'pending';
          } else {
            status = 'in_transit';
          }

          const id = crypto.randomUUID();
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
            riskScore.risk,
            corridor.id,
            overrideJustification || null,
            timestampUtc,
            timezone,
            localTimestamp,
            item.clientMutationId,
            new Date().toISOString()
          );

          db.prepare(`
            INSERT INTO sync_logs (id, client_mutation_id, entity_type, entity_id, result, payload_bytes, timestamp_utc, details)
            VALUES (?, ?, 'dispatch', ?, ?, ?, ?, ?)
          `).run(
            crypto.randomUUID(),
            item.clientMutationId,
            id,
            resultType,
            payloadBytes,
            new Date().toISOString(),
            status === 'blocked' ? `Dispatch blocked: ${riskScore.reason}` : `Dispatch ${status} – ${riskScore.risk}`
          );

          results.push({
            clientMutationId: item.clientMutationId,
            status: resultType === 'BLOCKED' ? 'BLOCKED' : 'APPLIED',
            entityId: id,
            bytes: payloadBytes,
            message: riskScore.reason,
          });
          if (resultType === 'APPLIED') applied++;
        } else {
          results.push({
            clientMutationId: item.clientMutationId,
            status: 'ERROR',
            bytes: payloadBytes,
            message: `Unknown type ${item.type}`,
          });
        }
      } catch (e: any) {
        results.push({
          clientMutationId: item.clientMutationId,
          status: 'ERROR',
          bytes: payloadBytes,
          message: e.message,
        });
        db.prepare(`
          INSERT INTO sync_logs (id, client_mutation_id, entity_type, entity_id, result, payload_bytes, timestamp_utc, details)
          VALUES (?, ?, 'ledger', 'error', 'CONFLICT_RESOLVED', ?, ?, ?)
        `).run(crypto.randomUUID(), item.clientMutationId, payloadBytes, new Date().toISOString(), `Error: ${e.message}`);
      }
    }
  });

  tx();

  return { results, totalBytes, applied, duplicates };
}
