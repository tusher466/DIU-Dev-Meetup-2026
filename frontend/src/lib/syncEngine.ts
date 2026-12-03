import { getQueue, dequeue } from './offlineDb';
import { Api } from './api';
import { QueuedItem } from '../types';

export interface SyncResult {
  success: boolean;
  applied: number;
  duplicates: number;
  totalBytes: number;
  results: any[];
  error?: string;
}

export async function syncNow(sourceIslandId: string): Promise<SyncResult> {
  const queue = await getQueue();
  if (queue.length === 0) {
    return { success: true, applied: 0, duplicates: 0, totalBytes: 0, results: [] };
  }

  // Compact JSON delta – ensure <2KB per payload
  const batch = {
    items: queue.map((q: QueuedItem) => ({
      clientMutationId: q.clientMutationId,
      type: q.type,
      payload: q.payload,
      timestampUtc: q.timestampUtc,
    })),
    sourceIslandId,
  };

  const totalBytes = queue.reduce((s, q) => s + q.bytes, 0);

  try {
    const res = await Api.syncBatch(batch);
    // Remove successfully applied or duplicate items
    for (const r of res.results) {
      if (['APPLIED', 'DUPLICATE_IGNORED', 'BLOCKED', 'CONFLICT_RESOLVED'].includes(r.status)) {
        await dequeue(r.clientMutationId);
      }
    }
    return {
      success: true,
      applied: res.applied,
      duplicates: res.duplicates,
      totalBytes: res.processedBytes || totalBytes,
      results: res.results,
    };
  } catch (e: any) {
    return {
      success: false,
      applied: 0,
      duplicates: 0,
      totalBytes,
      results: [],
      error: e.message,
    };
  }
}

export function computePayloadBytes(obj: any): number {
  return new Blob([JSON.stringify(obj)]).size;
}
