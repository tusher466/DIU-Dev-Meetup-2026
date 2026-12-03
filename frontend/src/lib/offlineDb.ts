import { openDB, DBSchema } from 'idb';
import { QueuedItem, Island, LedgerEntry, Dispatch, SyncLog, Corridor } from '../types';

interface VesperaDB extends DBSchema {
  queue: {
    key: string;
    value: QueuedItem;
    indexes: { 'by-island': string };
  };
  islands_cache: {
    key: string;
    value: Island;
  };
  ledger_cache: {
    key: string;
    value: LedgerEntry;
  };
  dispatch_cache: {
    key: string;
    value: Dispatch;
  };
  corridor_cache: {
    key: string;
    value: Corridor;
  };
  sync_logs_cache: {
    key: string;
    value: SyncLog;
  };
  meta: {
    key: string;
    value: any;
  };
}

const DB_NAME = 'vespera-grid-os';
const DB_VERSION = 2;

export async function getDb() {
  return openDB<VesperaDB>(DB_NAME, DB_VERSION, {
    upgrade(db, oldVersion) {
      if (oldVersion < 1) {
        const q = db.createObjectStore('queue', { keyPath: 'clientMutationId' });
        q.createIndex('by-island', 'islandId');
        db.createObjectStore('islands_cache', { keyPath: 'id' });
        db.createObjectStore('ledger_cache', { keyPath: 'id' });
        db.createObjectStore('dispatch_cache', { keyPath: 'id' });
        db.createObjectStore('corridor_cache', { keyPath: 'id' });
        db.createObjectStore('sync_logs_cache', { keyPath: 'id' });
        db.createObjectStore('meta', { keyPath: 'id' });
      }
      if (oldVersion < 2) {
        // ensure meta exists
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta', { keyPath: 'id' });
        }
      }
    },
  });
}

export async function enqueue(item: QueuedItem) {
  const db = await getDb();
  await db.put('queue', item);
}

export async function dequeue(clientMutationId: string) {
  const db = await getDb();
  await db.delete('queue', clientMutationId);
}

export async function getQueue(): Promise<QueuedItem[]> {
  const db = await getDb();
  return db.getAll('queue');
}

export async function clearQueue() {
  const db = await getDb();
  await db.clear('queue');
}

export async function getQueueBytes(): Promise<number> {
  const items = await getQueue();
  return items.reduce((sum, i) => sum + i.bytes, 0);
}

export async function cacheIslands(islands: Island[]) {
  const db = await getDb();
  const tx = db.transaction('islands_cache', 'readwrite');
  for (const island of islands) {
    await tx.store.put(island);
  }
  await tx.done;
}

export async function getCachedIslands(): Promise<Island[]> {
  const db = await getDb();
  return db.getAll('islands_cache');
}

export async function cacheLedger(entries: LedgerEntry[]) {
  const db = await getDb();
  const tx = db.transaction('ledger_cache', 'readwrite');
  await tx.store.clear();
  for (const e of entries) await tx.store.put(e);
  await tx.done;
}

export async function getCachedLedger(): Promise<LedgerEntry[]> {
  const db = await getDb();
  return db.getAll('ledger_cache');
}

export async function cacheDispatches(dispatches: Dispatch[]) {
  const db = await getDb();
  const tx = db.transaction('dispatch_cache', 'readwrite');
  await tx.store.clear();
  for (const d of dispatches) await tx.store.put(d);
  await tx.done;
}

export async function getCachedDispatches(): Promise<Dispatch[]> {
  const db = await getDb();
  return db.getAll('dispatch_cache');
}

export async function cacheCorridors(corridors: Corridor[]) {
  const db = await getDb();
  const tx = db.transaction('corridor_cache', 'readwrite');
  await tx.store.clear();
  for (const c of corridors) await tx.store.put(c);
  await tx.done;
}

export async function getCachedCorridors(): Promise<Corridor[]> {
  const db = await getDb();
  return db.getAll('corridor_cache');
}
