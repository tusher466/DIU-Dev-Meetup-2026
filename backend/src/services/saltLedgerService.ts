import crypto from 'crypto';
import { SALT_GRADE_FACTORS, type SaltGrade } from '../models/types.js';

export function computeVSL(rawKg: number, grade: SaltGrade): number {
  const factor = SALT_GRADE_FACTORS[grade];
  if (factor === undefined) throw new Error(`Invalid grade ${grade}`);
  return Math.floor(rawKg * factor * 100) / 100; // 2 decimal precision
}

export function computeReceiptHash(params: {
  type: string;
  islandId: string;
  destinationIslandId?: string | null;
  rawWeightKg: number;
  vslAmount: number;
  timestampUtc: string;
  clientMutationId: string;
}): string {
  const canonical = `${params.type}|${params.islandId}|${params.destinationIslandId || ''}|${params.rawWeightKg}|${params.vslAmount}|${params.timestampUtc}|${params.clientMutationId}`;
  return crypto.createHash('sha256').update(canonical).digest('hex');
}

export function verifyReceiptHash(entry: {
  type: string;
  island_id: string;
  destination_island_id?: string | null;
  raw_weight_kg: number;
  vsl_amount: number;
  timestamp_utc: string;
  client_mutation_id: string;
  receipt_hash: string;
}): { valid: boolean; recomputed: string } {
  const recomputed = computeReceiptHash({
    type: entry.type,
    islandId: entry.island_id,
    destinationIslandId: entry.destination_island_id,
    rawWeightKg: entry.raw_weight_kg,
    vslAmount: entry.vsl_amount,
    timestampUtc: entry.timestamp_utc,
    clientMutationId: entry.client_mutation_id,
  });
  return { valid: recomputed === entry.receipt_hash, recomputed };
}

export function validateTransferBalance(currentBalance: number, transferAmount: number): boolean {
  return currentBalance >= transferAmount && transferAmount > 0;
}
