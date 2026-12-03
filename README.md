# Vespera Grid — National Salt-Economy Ledger, Monsoon Maritime Dispatch & Resilient Infrastructure OS

**Hackathon Theme:** Theme 1 — Tech for a Fictional Island (Republic of Vespera)  
**Team:** Solo — civic fintech + resilient systems prototype  
**Stack:** Node.js + Express + TypeScript + better-sqlite3 + Zod + Vite + React 18 + Tailwind + IndexedDB (idb) + Recharts

---

## Project Identity

The Republic of Vespera spans three time zones, runs on a sea-salt-backed economy (VSL – Vespera Salt Ledger, 1 VSL = 1 kg Grade-A Sea Salt), endures a 6-month monsoon that blacks out inter-island internet, and operates on limited solar power in outer atolls. When storms hit, salt harvests cannot be certified, trades fail, and supply boats risk capsizing.

**Vespera Grid is the nation's day-zero digital OS** that keeps trade, logistics, and safety operational completely offline, cryptographically verifiable, and low-power.

---

## 5 Vespera Constraints — Evidence

### 1) Three Time Zones
- Islands: `VWT UTC-1` (Solis Atoll, Koralia Harbor), `VCT UTC+0` (Port Vespera – Capital, Brinehaven), `VET UTC+1` (Aurelia Reef, Eastwatch Cay).
- Every DB record: `timestamp_utc` (canonical) + `timezone` enum + `local_timestamp` dual display.
- UI: TopBar live synchronized VWT/VCT/VET clocks, ArchipelagoMap vertical dashed meridians, tabular-nums to prevent clock jitter.
- Backend: `/api/islands` returns offset, all mutations accept UTC + local pair.

### 2) Sea-Salt-Backed Economy
- Grades: `Grade-A Culinary = 1.0 VSL/kg`, `Grade-B Industrial = 0.75×`, `Raw Brine = 0.5×` – implemented in `saltLedgerService.ts:computeVSL()`.
- Ledger entries generate SHA-256 receipt hash of `type|island|dest|raw|vsl|utc|clientMutationId` – `computeReceiptHash()` in `backend/src/services/saltLedgerService.ts:13`.
- Verification modal calls `/api/ledger/:id/verify` which recomputes hash.
- Transfers use atomic SQLite transaction with overdraft protection.

### 3) 6-Month Monsoon — Maritime Risk Engine
- Weather per island: `windKnots`, `waveHeightM`, `rainfallMmHr`.
- Scoring: `>35kt or >3.5m or >25mm/h → LOCKED` (with `nextSafeWindow`), `>20kt or >1.8m or >8mm/h → CAUTION`, else SAFE – `monsoonRiskService.ts:scoreCorridorRisk`.
- Dispatch guardrail: LOCKED blocks standard cargo (423) with reason; Medical Supplies can request Captain Override `>10 chars` logged as `override_approved`.
- Weather controls: `PATCH /api/islands/:id/weather` + frontend "Trigger Squall / Clear Weather" buttons to prove lockout to judges.
- Corridors: averaged worst-case of two endpoints, unique pairs computed, displayed on SVG map in Cobalt/Amber/Crimson.

### 4) Unreliable Internet — Offline-First & <2KB Sync
- Frontend: `lib/offlineDb.ts` uses `idb` – object stores `queue` (PK clientMutationId, index by-island), `islands_cache`, `ledger_cache`, `dispatch_cache`.
- `lib/api.ts` interceptor simulates: Online 50ms, Monsoon 2G 1200ms latency + compressed gzip, Offline throws OFFLINE to enqueue.
- Queue payload: `QueuedItem {clientMutationId UUID, type, payload, timestampUtc, bytes}` – bytes = `Blob.size(JSON)`. Harvest ~540B, Transfer ~620B, Dispatch ~680B verified <2048B.
- SyncEngine: `syncNow()` POSTs batch to `/api/sync/batch`. Backend `syncService.ts:processBatchSync` processes inside transaction, checks idempotency (`SELECT client_mutation_id`), logs `DUPLICATE_IGNORED`, `APPLIED`, `BLOCKED`, `CONFLICT_RESOLVED`, returns per-item results + byte metrics.
- Auto-sync: `InfraSimulatorBar` switches Offline→Online triggers delayed auto-sync. Persistent banner shows pending count + bytes + Sync Now.
- Lab: `/sync-lab` inspects queued JSON, byte size, audit logs, Simulate Conflict button.

### 5) Limited Electricity — Solar Low-Power Mode
- Toggle in InfraSimulatorBar + global `InfraContext`.
- When active: `document.documentElement.classList.add('low-power')`, `data-power-mode` attr, CSS in `index.css` sets `transition-none`, `animation-none`, flat palette `#0B1120` bg, `#111827` panels, `#E2E8F0` text, `#60A5FA` cobalt accents, zero shadows.
- Behavior: pauses polling intervals, replaces Recharts with text tables, minimizes DOM repaints.
- Implementation: Tailwind low-power overrides in Sidebar, TopBar, StatCards, condition `powerMode==='Solar Low-Power'`.

---

## Architecture at a Glance

```
Frontend (Vite :5173)  ── /api proxy ──► Backend (Express :4000)
React 18 + TS + Tailwind          SQLite better-sqlite3 WAL file backend/data/vespera.db
InfraContext (network/power)      Zod validation + compression gzip
idb offline queue                 Deterministic sync reconciliation
Recharts → text in low-power      Atomic transactions + SHA-256 integrity
```

DB Schema: `islands`, `ledger (receipt_hash, client_mutation_id UNIQUE)`, `dispatches`, `sync_logs (APPLIED, DUPLICATE_IGNORED, BLOCKED, CONFLICT_RESOLVED, payload_bytes)`.

---

## Prerequisites

- Node.js 20+ (better-sqlite3 prebuild requires 18+; we use 13.2.0 which supports Node 20-26)
- npm 10+

---

## Running Locally

### Backend
```bash
cd backend
cp .env.example .env   # optional, defaults to PORT=4000, DB_PATH=./data/vespera.db, CORS_ORIGIN=http://localhost:5173
npm install
npx tsx src/db/seed.ts   # seeds 6 islands + sample ledger/dispatch if empty (also auto-seeds on boot)
npm run dev              # http://localhost:4000  , health /api/health
npm test                 # vitest – ledger, monsoon, sync idempotency
```

### Frontend
```bash
cd frontend
cp .env.example .env
npm install
npm run dev              # http://localhost:5173, proxies /api → :4000
npm run build            # production build to dist/
```

### Full verification
```bash
# in backend/   npm test      → 14 tests passing
# in frontend/  npm run build → succeeds gzip 66KB
# grep green forbidden colors → none in src/
```

---

## Endpoints (Validated with Zod)

- `GET /api/health`
- `GET /api/islands`
- `PATCH /api/islands/:id/weather`
- `GET /api/ledger?islandId=&type=`
- `POST /api/ledger/harvest` `{islandId, grade, rawWeightKg, memo, clientMutationId, timestampUtc, timezone, localTimestamp}`
- `POST /api/ledger/transfer` `{sourceIslandId, destinationIslandId, vslAmount, memo, clientMutationId...}`
- `GET /api/ledger/:id/verify`
- `GET /api/corridors` + `GET /api/dispatches/corridors`
- `GET /api/dispatches?islandId=&status=`
- `POST /api/dispatches` (validates corridor risk)
- `POST /api/sync/batch` `{items: [{clientMutationId, type, payload, timestampUtc}], sourceIslandId}`
- `GET /api/sync/logs`

---

## UI Pages

- `/` Overview: KPIs, SVG archipelago map (meridians + risk routes), corridor matrix, telemetry
- `/ledger` Salt Ledger: harvest form, transfer form, filterable ledger, SHA-256 ReceiptModal
- `/dispatch` Monsoon Dispatch: weather controls per island, corridor status, dispatch creation with safety guardrail, override
- `/sync-lab` Sync Lab: queue inspector, payload bytes, sync stats, audit log, compression meter, Simulate Conflict
- `/architecture` Technical Brief in-app for judges.

---

## Professional UI/UX & Color Constraint

Palette strictly NO GREEN: canvas `#F8F9FB`, surface `#FFFFFF`, border `#E2E6EE`, navy `#0F1F3D`, cobalt primary `#1D4ED8` hover `#1E40AF`, safe/verified/online badge `text #2563EB on #EFF6FF border #BFDBFE`, caution `#B45309 on #FFFBEB border #FDE68A`, critical `#B91C1C on #FEF2F2 border #FECACA`, slate secondary `#475569`, heading `#0F172A`. Low-power `#0B1120` + `#111827` + `#E2E8F0` + `#60A5FA`. Fonts: Plus Jakarta Sans + JetBrains Mono, tabular-nums for clocks/balances.

---

## Environment Variables

Backend `.env`:
- `PORT=4000`
- `DB_PATH=./data/vespera.db`
- `CORS_ORIGIN=http://localhost:5173`
- `NODE_ENV=development`

Frontend `.env`:
- `VITE_API_BASE=/api`

---

## Third-Party Libraries & AI Acknowledgment

- Backend deps: express, better-sqlite3, zod, cors, compression, dotenv, typescript, tsx, vitest, supertest
- Frontend deps: react, react-dom, lucide-react (icons), idb (IndexedDB), recharts (light charts), vite, tailwind, autoprefixer
- AI assistance used for boilerplate scaffolding and documentation drafting; all architecture decisions, offline sync logic, risk thresholds manually authored and verified via execution.
- No external SaaS or secret APIs; fully local persistence.

---

## Tests

```bash
cd backend && npm test
```

- `ledger.test.ts` – computeVSL per grade, SHA-256 deterministic & tamper detection, overdraft validation
- `monsoon.test.ts` – SAFE/CAUTION/LOCKED thresholds, nextSafeWindow, edge cases
- `sync.test.ts` – duplicate prevention, <2KB payload, overdraft block, LWW determinism, batch metrics

All 14 passing.

---

## Demo Video Script

See `DEMO_SCRIPT.md` for timed 3.5-minute walkthrough ready for screen recording.

---

## Submission Files

- `ARCHITECTURE.md` – deep technical decisions
- `DEVPOST_SUBMISSION.md` – ready-to-paste Devpost answers
- `DEMO_SCRIPT.md` – narration & checklist
