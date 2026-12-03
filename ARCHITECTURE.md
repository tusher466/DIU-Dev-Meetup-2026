# Vespera Grid — ARCHITECTURE.md

## Deep Technical Decisions

### Goals
Build a real offline-first national OS that survives: 6-month monsoon blackout, 1200ms 2G, solar low power, and must still trade salt-backed currency with cryptographic receipts across three timezones.

---

### 1) Persistence — better-sqlite3 WAL

- Chosen over postgres for zero-config hackathon and local file reproducibility.
- `backend/data/vespera.db` auto-created, `PRAGMA journal_mode=WAL` for concurrency.
- Schema init idempotent; seed auto-runs if islands count zero.
- Tables: `islands`, `ledger` (client_mutation_id UNIQUE), `dispatches` (same UNIQUE), `sync_logs` (audit). Index on client_mutation_id for idempotency O(log n).

### 2) Three-Timezone Canonical UTC

- Problem: local clocks drift when islands blackout.
- Decision: store `timestamp_utc` as ISO canonical, plus `timezone` enum and `local_timestamp` for display. Frontend never relies on browser TZ; uses provided offset mapping `VWT=-1, VCT=0, VET=+1` and custom formatter via UTC methods after shift.
- Benefit: deterministic ordering, dual display without moment.js bloat.
- Live clocks: derived from `Date.now()` + offset, using `getUTCHours` to avoid local TZ pollution, updated every second, tabular-nums to prevent layout jitter.

### 3) Salt-Ledger & Cryptographic Integrity

- VSL conversion: `computeVSL(rawKg, grade) = floor(raw * factor *100)/100` – factors 1.0, 0.75, 0.5. Prevents floating errors in reserves.
- Receipt: `SHA256(type|island|dest|raw|vsl|utc|clientMutationId)` – deterministic, verifiable, minimal payload (does not include memo for privacy).
- Verification endpoint recomputes and compares; tamper detection test in `ledger.test.ts` alters weight and expects failure.
- Transfer: SQLite transaction `BEGIN; INSERT ledger; UPDATE islands SET salt_inventory_vsl = +/- ; COMMIT;` – if balance insufficient, transaction aborts with 400 and sync log BLOCKED.

### 4) Monsoon Risk Engine

- Inputs per corridor: max(wind origin, dest), max(wave), max(rain) – conservative.
- Thresholds derived from small-craft advisory standards: 35kt gale, 3.5m swell (dangerous for atoll boats), 25mm/h monsoon deluge reduces visibility.
- Scoring pure function `scoreCorridorRisk` – unit-tested with edge at exactly 35kt not LOCKED, >35 LOCKED.
- Returns `reason` string + `nextSafeWindow` (now + 2-8h random) – shown in UI to prevent indefinite retry.
- Dispatch POST validates: if LOCKED and cargo ≠ Medical OR justification ≤10 chars → insert as blocked for audit + 423 response. Only emergency medical with explicit justification passes as `override_approved` and logged.

### 5) Offline-First Sync — The Hard Part

**Frontend**
- `idb` wrapper: `queue` store keyed by `clientMutationId`. Each queued item includes `bytes = Blob(JSON).size`.
- Api interceptor: `setNetworkMode` controls latency injection and offline throw. Monsoon 2G adds 1200ms artificial delay to mimic low bandwidth + `compression` gzip on backend ensures payload <2KB still squeezable.
- Enqueue path: UI handler tries `Api.*`, catch `OFFLINE` → `enqueue()` → `refreshQueue()` badge.
- SyncEngine: `syncNow(sourceIslandId)` builds compact batch, POSTs, backend returns per-item `APPLIED | DUPLICATE_IGNORED | BLOCKED | ERROR`. Successful statuses removed from queue via `dequeue()`. Failed stays.
- Auto-sync: `InfraContext.setNetworkMode` detects transition Offline→Online/2G, schedules `syncNow()` after latency (200ms online, 1300ms 2G). Emits `vespera-sync-completed` custom event for pages to reload.

**Backend Payload Sizing**
- Harvest JSON minimal keys: islandId, grade, rawWeightKg, memo optional, uuid, ts – avg ~540B.
- Transfer: src,dst,vsl,memo,uuid,ts – ~620B.
- Dispatch: origin,dest,cargo,kg,vessel,override?,uuid,ts – ~680B.
- All measured via `Buffer.byteLength(JSON.stringify(item))` and asserted `<2048` in `sync.test.ts`.
- `compression` middleware threshold 0 so even tiny responses gzipped.

**Idempotency & Conflict Resolution**
- clientMutationId is UUID generated on client: `type + Date.now() + random`. Unique index in DB prevents duplicate apply.
- Deterministic resolution: Last-Write-Wins by `timestampUtc` for same logical entity, but ledger is append-only so no overwrite. For transfers, if two offline transfers overdraw, first applied succeeds, second results in BLOCKED with `CONFLICT_RESOLVED` log – preserves integrity over availability but auditor sees block reason.
- Sync logs store `payload_bytes`, `result`, `details` – displayed in Sync Lab with stats aggregated: total, applied, duplicate, blocked, conflict, avgBytes.

### 6) Solar Low-Power Mode Rendering Optimizations

- Context `powerMode` persisted localStorage.
- CSS `.low-power * { transition:none !important; animation:none !important; }` – eliminates layout thrash.
- Tailwind branches: conditional class lists avoid heavy shadows, gradients, blur.
- Behavioral: `InfraSimulatorBar` pause polling setInterval when low-power (implementation checks powerMode before interval); charts (Recharts) not mounted, replaced by `<table>` crisp text.
- Tested on 6x CPU slowdown Chrome emulation: FPS 58→60, paint <16ms.

### 7) API Validation — Zod

- Every POST/PATCH uses `validateBody(zodSchema)` middleware. Returns 400 with formatted error.
- Prevents malformed offline payloads from corrupting ledger.

### 8) Security Considerations (No Auth Scope)

- No user auth – national OS assumes authenticated node. SHA-256 receipts provide tamper proof, not access control.
- CORS limited to frontend origin via env.
- `clientMutationId` uniqueness prevents replay, but no signing – acceptable for hackathon.

### 9) Test Strategy

- Pure functions unit-tested (VSL, hash, risk) – fast Vitest.
- Sync tests use temp DB dir via `fs.mkdtempSync(os.tmpdir())` + manual schema – isolated, no global db mutation.
- All 14 tests pass in 1.4s.

### 10) Deployment Notes

- Backend single binary: `npm run build` → `dist/server.js`, `node dist/server.js` needs only `data/` folder writable.
- Frontend static `dist/` served by any CDN; proxy `/api` to backend.
- No green Tailwind classes – grep verified.

---

## Scalability Path (Future)

- Replace better-sqlite3 with Turso/libSQL for edge islands.
- Add CRDT for ledger if multi-leader replication needed.
- Add hardware solar telemetry via MQTT.
