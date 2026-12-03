const BASE = import.meta.env.VITE_API_BASE || '/api';

type NetworkMode = 'Online' | 'Monsoon 2G' | 'Offline';

let networkMode: NetworkMode = 'Online';
let latencyMs = 0;

export function setNetworkMode(mode: NetworkMode) {
  networkMode = mode;
  if (mode === 'Online') latencyMs = 50;
  else if (mode === 'Monsoon 2G') latencyMs = 1200;
  else latencyMs = 0;
}

async function maybeDelay() {
  if (networkMode === 'Offline') {
    throw new Error('OFFLINE: Network blackout – queuing locally');
  }
  if (latencyMs > 0) {
    await new Promise(r => setTimeout(r, latencyMs));
  }
}

export async function apiFetch(path: string, init?: RequestInit) {
  await maybeDelay();
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      'x-vespera-island': localStorage.getItem('vespera_active_island') || 'national',
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({ error: res.statusText }));
    const err: any = new Error(body.error || `API ${res.status}`);
    err.status = res.status;
    err.body = body;
    throw err;
  }
  return res.json();
}

export const Api = {
  health: () => apiFetch('/health'),
  islands: () => apiFetch('/islands'),
  updateWeather: (id: string, data: { windKnots: number; waveHeightM: number; rainfallMmHr: number }) =>
    apiFetch(`/islands/${id}/weather`, { method: 'PATCH', body: JSON.stringify(data) }),
  ledger: (params?: { islandId?: string; type?: string }) => {
    const q = new URLSearchParams();
    if (params?.islandId) q.set('islandId', params.islandId);
    if (params?.type) q.set('type', params.type);
    return apiFetch(`/ledger${q.toString() ? '?' + q.toString() : ''}`);
  },
  harvest: (payload: any) => apiFetch('/ledger/harvest', { method: 'POST', body: JSON.stringify(payload) }),
  transfer: (payload: any) => apiFetch('/ledger/transfer', { method: 'POST', body: JSON.stringify(payload) }),
  verify: (id: string) => apiFetch(`/ledger/${id}/verify`),
  dispatches: (params?: { islandId?: string }) => {
    const q = new URLSearchParams();
    if (params?.islandId) q.set('islandId', params.islandId);
    return apiFetch(`/dispatches${q.toString() ? '?' + q.toString() : ''}`);
  },
  corridors: () => apiFetch('/corridors'),
  createDispatch: (payload: any) => apiFetch('/dispatches', { method: 'POST', body: JSON.stringify(payload) }),
  syncBatch: (payload: { items: any[]; sourceIslandId: string }) =>
    apiFetch('/sync/batch', { method: 'POST', body: JSON.stringify(payload) }),
  syncLogs: () => apiFetch('/sync/logs'),
};
