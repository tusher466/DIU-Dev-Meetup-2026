# Devpost Submission — Vespera Grid

## Project Name
**Vespera Grid**
**Subtitle:** National Salt-Economy Ledger, Monsoon Maritime Dispatch & Resilient Infrastructure OS

## Selected Theme
Theme 1: Tech for a Fictional Island (Republic of Vespera) – all 5 constraints implemented.

## Inspiration
Vespera spans three time zones, trades salt-backed currency, loses internet for weeks during monsoon, and runs outer islands on solar. Existing fintech assumes always-online. We asked: what does day-zero national digital infrastructure look like when the sea is angry and the grid is dead? Solution: offline-first OS that keeps salt harvests certifiable, trades atomic, boats safe, and UI alive on 20% battery.

## Project Overview
National command hub with:
- Interactive SVG archipelago map (6 islands, 2 timezone meridians, risk-coded sea routes) with click-to-inspect telemetry.
- Salt ledger: harvest logging (Grade-A 1.0×, Grade-B 0.75×, Raw 0.5× VSL/kg), inter-island VSL transfers with atomic SQLite + overdraft guard, SHA-256 cryptographic receipts verifiable in modal.
- Monsoon dispatch: live corridor risk engine (wind kt, wave m, rain mm/h → SAFE/CAUTION/LOCKED). Safety guardrail blocks standard cargo when LOCKED, allows emergency medical override with audited justification. Weather per island can be patched to "Trigger Monsoon Squall" for judge demo.
- Resilient Sync Lab: transparent IndexedDB queue inspector (JSON + bytes), payload compression meter (<2KB proof), sync audit log APPLIED/DUPLICATE_IGNORED/BLOCKED/CONFLICT_RESOLVED, Simulate Conflict button.
- Operator simulator bar always visible: Active Island selector, Network Mode (Online Broadband / Monsoon 2G 1200ms latency + compressed / Offline Blackout queues locally), Power Mode (Standard / Solar Low-Power zero animation flat), pending sync pill with count + bytes + Sync Now.
- Minister's Technical Brief in-app explains each constraint's architecture.

Full-stack runnable: backend Express + better-sqlite3 WAL + Zod + compression gzip + Vitest (14 tests), frontend React 18 + Vite + Tailwind + idb + lucide-react + recharts (text table in low-power). Separate `frontend/` `backend/` dirs, `.env.example`, clean `npm install`.

## Problem & Approach

**Problem:** Outer islands lose connectivity during 6-month monsoon, salt cannot be certified/traded, boats risk capsizing without risk scoring, low electricity renders heavy UI unusable, three time zones cause timestamp chaos.

**Approach:**
1. Offline-first: every mutation generates clientMutationId UUID → try API → on OFFLINE throw, enqueue to IndexedDB queue with byte size → auto-sync when Online returns, backend idempotency prevents double-spend.
2. Salt economy: grade conversion math + SHA-256 receipt canonical hash + verification endpoint for trust without internet.
3. Monsoon safety: risk scoring pure function with thresholds (35kt, 3.5m, 25mm/h LOCKED), corridor max of endpoints, dispatch blocked 423 with nextSafeWindow, emergency override audit.
4. Three TZ: UTC canonical + local side-by-side storage/display, live clocks VWT/VCT/VET.
5. Low power: CSS `transition-none` + flat palette + pause polling + charts→tables.

Color constraint honored: strictly NO green anywhere – brand Navy #0F1F3D, Cobalt #1D4ED8 for safe/online, Amber for caution/queued, Crimson for locked/offline, Civic Ivory #F8F9FB canvas. Fonts Plus Jakarta Sans + JetBrains Mono tabular-nums.

## Technical Implementation

**Backend (`backend/src`):**
- `server.ts` entry, `app.ts` middleware cors + compression gzip threshold 0 for monsoon 2G.
- `db/database.ts` better-sqlite3 connection WAL pragma, `initSchema()` creates islands, ledger, dispatches, sync_logs with UNIQUE client_mutation_id.
- `db/seed.ts` 6 islands: Solis Atoll [VWT], Koralia Harbor [VWT], Port Vespera [VCT Capital, vault], Brinehaven [VCT], Aurelia Reef [VET], Eastwatch Cay [VET] – wind/wave/rain/battery/pop/role. Sample ledger/dispatch seeded.
- `services/saltLedgerService.ts` computeVSL + SHA-256 receipt + verify + overdraft check.
- `services/monsoonRiskService.ts` scoreCorridorRisk + getAllCorridors (pairwise averaged max weather + distance).
- `services/syncService.ts` processBatchSync – transaction, idempotency SELECT, ledger harvest/transfer/dispatch branches, overdraft → BLOCKED, LOCKED → BLOCKED unless medical override, sync_logs insert, results per item + totalBytes, applied, duplicates.
- `routes/` – health, islands (GET + PATCH weather Zod), ledger (GET filterable, POST harvest/transfer Zod, GET :id/verify), dispatch (GET corridors + dispatches, POST with risk guardrail), sync (POST batch, GET logs).
- `middleware/validate.ts` Zod, `errorHandler.ts` JSON.

**Frontend (`frontend/src`):**
- `lib/api.ts` Fetch client with network simulation (setNetworkMode latency throw).
- `lib/offlineDb.ts` idb wrapper queue + caches.
- `lib/syncEngine.ts` syncNow + computePayloadBytes Blob.
- `lib/timezone.ts` TZ_OFFSETS + formatInTimezone UTC shift + liveTimes.
- `context/InfraContext.tsx` global active island, islands, networkMode, powerMode, pendingCount/Bytes polling 3s, Auto-sync on network restore, localStorage persist.
- `components/layout/Sidebar.tsx` 5-item nav minimal, `TopBar.tsx` 3-TZ live clocks strip, `InfraSimulatorBar.tsx` always-visible operator controls + sync pill.
- `common/StatCard.tsx` + `StatusBadge.tsx` (strictly blue/amber/crimson) + `ReceiptModal.tsx` SHA-256 viewer.
- `dashboard/ArchipelagoMap.tsx` custom SVG vector map – grid pattern, meridian dashed lines, corridors color-coded, islands clickable, overlay telemetry.
- `sync/SyncQueueDrawer.tsx` queued table + audit log.
- `pages/` Overview, SaltLedger (harvest + transfer forms + filter + stats), MonsoonDispatch (create + weather controls squall/clear + corridor risk table + dispatches), SyncLab (queue + logs + compression meter + simulate conflict), Architecture (minister brief).
- `index.css` low-power overrides, typography plus Jakarta + JetBrains Mono.

**Testing:** backend `tests/` 14 passing: ledger hash deterministic + tamper, VSL grade factors, overdraft; monsoon thresholds SAFE/CAUTION/LOCKED + nextSafeWindow; sync idempotency duplicate prevention + <2KB payload + LWW determinism.

**Payload Size Proofs:** Harvest ~540B, Transfer ~620B, Dispatch ~680B – logged in sync logs avgBytes metric, compression meter.

**Build:** Frontend `npm run build` 66KB gzip, Backend `tsc --noEmit` TS OK, no green classes in src verified via grep.

## Challenges & Learnings

- **better-sqlite3 Node 26 prebuild:** v9.x lacked Node 26 ABI 147 prebuild; solution upgraded to ^13.2.0 which released Nov with Node 26 support, eliminating need for VS Build Tools.
- **JSX `<2KB` parsing:** string `<2KB` inside JSX broke TSC; escaped as `{'<2KB'}`.
- **Offline queuing UX:** had to ensure duplicate enqueue doesn't multiply items; keyed by clientMutationId in idb store.
- **Risk engine tuning:** initial thresholds too permissive; adjusted to real small-craft advisory (35kt, 3.5m).
- **Low-power paint:** Recharts caused heavy repaint on low-CPU; replaced with text tables when powerMode Solar.

## Theme-Specific Evidence (All 5 Constraints)

1. **Three Time Zones:** live TopBar VWT/VCT/VET clocks, island.timezone + timezone_offset in DB, dual UTC/local timestamps in ledger/dispatch modals (formatDualTime), ArchipelagoMap meridians dividing VWT|VCT|VET, sorting islands by offset west→east.
2. **Sea-Salt-Backed Economy:** VSL units, grade factors 1.0/0.75/0.5, SHA-256 receipt hash generation + verification endpoint, transfer atomic transaction + overdraft block, national reserve KPI total Σ salt_inventory_vsl.
3. **6-Month Monsoon:** risk engine scoring, corridor reason + nextSafeWindow, dispatch 423 LOCKED guardrail + medical override audit requiring >10 char justification, weather PATCH + frontend squall/clear buttons for judge demo, SVG routes dashed when LOCKED.
4. **Unreliable Internet:** IndexedDB queue (idb), clientMutationId idempotency UUID, offline interceptor in api.ts (Offline throw → enqueue), compact JSON delta <2KB proven via byte meter + sync logs payload_bytes + vitest <2048 assertion, auto-sync on network restore, Sync Lab transparency, compression gzip.
5. **Limited Electricity:** Solar Low-Power toggle transforms UI to #0B1120 flat, transition-none, no animations, pause polling, charts→tables, verified via low-power CSS + high-contrast + zero box-shadow. Operator bar always accessible.

## Future Work
Turso/libSQL edge replication, CRDT ledger for multi-leader, MQTT solar telemetry, vessel GPS integration.

## How to Run (for judges)
```
cd backend && npm install && npm run dev   # :4000, auto-seeds
cd frontend && npm install && npm run dev  # :5173
```
Visit http://localhost:5173 – use InfraSimulatorBar to switch island, go Offline, log harvest, trigger squall, go Online to see auto-sync.

## License & Credits
MIT, solo hackathon, AI-assisted boilerplate, all core logic manually verified. Third-party libs acknowledged in README.
