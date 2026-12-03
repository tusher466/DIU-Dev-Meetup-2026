export type TimezoneCode = 'VWT' | 'VCT' | 'VET';
export type SaltGrade = 'Grade-A' | 'Grade-B' | 'Raw-Brine';
export type LedgerType = 'harvest' | 'transfer';
export type SyncStatus = 'synced' | 'queued' | 'conflict_resolved' | 'duplicate';
export type CorridorRisk = 'SAFE' | 'CAUTION' | 'LOCKED';
export type CargoType = 'Sea Salt Export' | 'Medical Supplies' | 'Solar Batteries' | 'Fresh Water';
export type DispatchStatus = 'pending' | 'in_transit' | 'delivered' | 'blocked' | 'override_approved';

export interface Island {
  id: string;
  name: string;
  timezone: TimezoneCode;
  timezoneOffset: number; // -1, 0, +1
  coordinates: { lat: number; lng: number };
  batteryPercent: number;
  saltInventoryVSL: number;
  weather: {
    windKnots: number;
    waveHeightM: number;
    rainfallMmHr: number;
    lastUpdated: string;
  };
  population: number;
  role: string;
}

export interface LedgerEntry {
  id: string;
  type: LedgerType;
  islandId: string;
  destinationIslandId?: string;
  grade?: SaltGrade;
  rawWeightKg: number;
  vslAmount: number;
  memo?: string;
  receiptHash: string;
  timestampUtc: string;
  timezone: TimezoneCode;
  localTimestamp: string;
  clientMutationId: string;
  syncStatus: SyncStatus;
  createdAt: string;
}

export interface Corridor {
  id: string;
  originIslandId: string;
  destinationIslandId: string;
  distanceNm: number;
  risk: CorridorRisk;
  windKnots: number;
  waveHeightM: number;
  rainfallMmHr: number;
  nextSafeWindow?: string;
  reason?: string;
}

export interface Dispatch {
  id: string;
  originIslandId: string;
  destinationIslandId: string;
  cargoType: CargoType;
  weightKg: number;
  vesselName: string;
  status: DispatchStatus;
  riskSnapshot: CorridorRisk;
  corridorId: string;
  overrideJustification?: string;
  timestampUtc: string;
  timezone: TimezoneCode;
  localTimestamp: string;
  clientMutationId: string;
  syncStatus: SyncStatus;
  createdAt: string;
}

export interface SyncLog {
  id: string;
  clientMutationId: string;
  entityType: 'ledger' | 'dispatch';
  entityId: string;
  result: 'APPLIED' | 'DUPLICATE_IGNORED' | 'CONFLICT_RESOLVED' | 'BLOCKED';
  payloadBytes: number;
  timestampUtc: string;
  details?: string;
}

export interface BatchSyncItem {
  clientMutationId: string;
  type: 'harvest' | 'transfer' | 'dispatch';
  payload: any;
  timestampUtc: string;
}

export interface BatchSyncRequest {
  items: BatchSyncItem[];
  sourceIslandId: string;
}

export interface BatchSyncResultItem {
  clientMutationId: string;
  status: 'APPLIED' | 'DUPLICATE_IGNORED' | 'CONFLICT_RESOLVED' | 'BLOCKED' | 'ERROR';
  entityId?: string;
  receiptHash?: string;
  bytes: number;
  message?: string;
}

export const SALT_GRADE_FACTORS: Record<SaltGrade, number> = {
  'Grade-A': 1.0,
  'Grade-B': 0.75,
  'Raw-Brine': 0.5,
};

export const TIMEZONE_OFFSETS: Record<TimezoneCode, number> = {
  VWT: -1,
  VCT: 0,
  VET: 1,
};
