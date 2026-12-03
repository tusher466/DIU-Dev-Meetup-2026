import { describe, it, expect, beforeEach } from 'vitest';
import { computeVSL, computeReceiptHash, verifyReceiptHash, validateTransferBalance } from '../src/services/saltLedgerService.js';

describe('Salt Ledger Service', () => {
  it('computes VSL correctly per grade', () => {
    expect(computeVSL(100, 'Grade-A')).toBe(100);
    expect(computeVSL(100, 'Grade-B')).toBe(75);
    expect(computeVSL(100, 'Raw-Brine')).toBe(50);
    expect(computeVSL(123.456, 'Grade-A')).toBe(123.45); // floor 2 decimals
  });

  it('throws for invalid grade', () => {
    // @ts-expect-error
    expect(() => computeVSL(100, 'Invalid')).toThrow();
  });

  it('SHA-256 receipt hash deterministic and verifiable', () => {
    const params = {
      type: 'harvest',
      islandId: 'solis-atoll',
      destinationIslandId: null,
      rawWeightKg: 500,
      vslAmount: 500,
      timestampUtc: '2024-06-15T12:00:00.000Z',
      clientMutationId: 'test-123',
    };
    const hash1 = computeReceiptHash(params as any);
    const hash2 = computeReceiptHash(params as any);
    expect(hash1).toBe(hash2);
    expect(hash1).toMatch(/^[a-f0-9]{64}$/);

    const entry = {
      type: 'harvest',
      island_id: 'solis-atoll',
      destination_island_id: null,
      raw_weight_kg: 500,
      vsl_amount: 500,
      timestamp_utc: '2024-06-15T12:00:00.000Z',
      client_mutation_id: 'test-123',
      receipt_hash: hash1,
    };
    const verification = verifyReceiptHash(entry);
    expect(verification.valid).toBe(true);

    // tamper detection
    const tampered = { ...entry, raw_weight_kg: 600 };
    const badVerification = verifyReceiptHash({ ...tampered, receipt_hash: hash1 } as any);
    expect(badVerification.valid).toBe(false);
  });

  it('transfer balance validation prevents overdraft', () => {
    expect(validateTransferBalance(1000, 500)).toBe(true);
    expect(validateTransferBalance(1000, 1000)).toBe(true);
    expect(validateTransferBalance(100, 500)).toBe(false);
    expect(validateTransferBalance(100, 0)).toBe(false);
    expect(validateTransferBalance(100, -10)).toBe(false);
  });
});
