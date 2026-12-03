# Vespera Grid — Demo Video Script (3.5 Minutes)

**Target length:** 3:30, tight edit, screen recording + voiceover. All steps performed live via InfraSimulatorBar.

---

### 0:00 – 0:15 Intro (National OS)

**Screen:** Port Vespera capital landing, TopBar 3_TZ live clocks VWT/VCT/VET ticking, InfraSimulatorBar visible.

**Voiceover:**
"Republic of Vespera – six islands across three time zones, salt-backed economy, six-month monsoon blackout, solar-only outer atolls. This is Vespera Grid – national offline-first OS that keeps trade, logistics, and safety alive with no internet and low power."

**Actions:** Show README title, pan to SVG archipelago map.

---

### 0:15 – 0:45 Command Overview (5 sec readability)

**Screen:** `/` KPIs National Reserve VSL, Safe Corridors, Vessels, Sync Health. SVG map with cobalt SAFE, amber CAUTION, crimson LOCKED routes. Click Solis Atoll.

**VO:**
"Command overview. National salt reserve 95k VSL SHA-256 verified, live corridor risk matrix, island telemetry battery percent. Custom SVG vector map – vertical dashed meridians split VWT UTC-1, VCT UTC, VET UTC+1. Click island shows local time, reserve, wind, wave, rain."

**Actions:** Click two islands, show telemetry overlay. Scroll corridor matrix.

---

### 0:45 – 1:20 Salt Ledger – Online Happy Path

**Screen:** `/ledger` . Show harvest form and transfer form.

**VO:**
"Sea-salt economy. Grade-A 1.0 VSL per kg, Grade-B 0.75, Raw 0.5. Log 250 kg Grade-A at Koralia Harbor – see VSL computed 250, receipt hash generated, payload 540 bytes. Verify integrity button recomputes SHA-256."

**Actions:**
- Fill harvest: island Koralia, grade A, 250kg, memo "Demo harvest". Submit Online. Show success banner blue with hash prefix + bytes.
- Click created entry, open ReceiptModal, show hash, dual timestamps UTC/local, click Verify Integrity → valid.
- Transfer 50 VSL Port Vespera → Aurelia Reef, memo "Research allocation". Shows atomic transaction, prevents overdraft if amount > balance.

---

### 1:20 – 1:50 Monsoon Dispatch – Safety Guardrail

**Screen:** `/dispatch` corridor status + weather controls.

**VO:**
"Monsoon dispatch. Risk engine scores wind knots, wave meters, rainfall mm/h – SAFE under 20kt, CAUTION 20-35, LOCKED over 35kt or 3.5m or 25mm. Create medical supply dispatch Solis to Eastwatch – safe route in_transit."

**Actions:**
- Create dispatch: Sea Salt Export, 200kg, vessel Atoll Runner. Success.
- Trigger Monsoon Squall on Eastwatch Cay: click Squall button (42kt, 4.2m, 28mm). Banner shows squall triggered, risk recomputed, corridor becomes LOCKED crimson dashed.
- Attempt same dispatch destination Eastwatch – click Dispatch → 423 LOCKED modal with reason and next safe window estimate. Explain only emergency medical with override justification >10 chars allowed.
- Create medical dispatch with justification "Pediatric insulin emergency – authorization VSP-042" → override_approved status, audited.

**Judge note:** "This is safety guardrail preventing capsizing."

---

### 1:50 – 2:30 Offline Mode – Core Resilient Proof (MUST SHOW)

**Screen:** Same, then switch InfraSimulatorBar Network to Offline (Blackout).

**VO:**
"Now the core demo – unreliable internet. Switch operator simulator to Offline Blackout. UI immediately shows amber queued badge – no fetch. Log two salt harvests offline, create dispatch offline."

**Actions:**
- Click Network Offline. Badge becomes 0 queued initially? Show Monoon 2G 1200ms spinner maybe skip.
- In Salt Ledger: log harvest Solis Atoll Grade-B 1200kg raw → queued locally IndexedDB 580 bytes, warning banner amber "Queued offline".
- Log another harvest + transfer (queued).
- In Dispatch: queue one Sea Salt dispatch.
- Go to SyncLab `/sync-lab` – show queue inspectors 3 items, bytes breakdown, idempotency key CLIENT_MUTATION_ID. Show sync audit log history.
- Show IndexedDB in DevTools Application → vespera-grid-os stores – proof.

---

### 2:30 – 3:00 Restore Connectivity – Auto-Sync Reconciliation

**Screen:** Switch back to Online Broadband.

**VO:**
"Restore connectivity – switch to Online Broadband. Watch automatic sync."

**Actions:**
- Click Online. Within 200ms auto-sync triggers, sync pill shows Syncing spinner, then reconciled. Banner green "applied 3, duplicates 0, totalBytes". Queue badge drops to 0 queued · now 0 bytes, blue ALL SYNCED.
- Navigate back to Ledger – offline queued entries now appear with Verified badge, receipt hashes.
- Dispatch page – previously blocked? Actually queued dispatch now appears as blocked or in_transit depending on weather cleared.
- Show payload compression meter <2KB per record – harvest 540B avg, proof in sync logs avgBytes.

**Judge note:** "Idempotent batch sync with deterministic conflict resolution – duplicate ignored, overdraft blocked, append-only integrity maintained."

**Simulate Conflict:** Click Simulate Conflict button – creates duplicate clientMutationId, sync twice – second returns DUPLICATE_IGNORED in audit log, no double spend.

---

### 3:00 – 3:20 Solar Low-Power Mode – Limited Electricity

**Screen:** Toggle Power Mode Solar Low-Power.

**VO:**
"Limited electricity. One-click Solar Low-Power Mode – deep ink #0B1120 background, flat panels, no animations, transitions disabled, background polling paused, charts collapse to crisp text tables, minimizing DOM repaints for 20% battery."

**Actions:**
- Click Solar Low-Power. UI instantly transforms to high contrast dark, no shadows, flat. Show ArchipelagoMap still crisp but flat, stats still readable.
- Scroll pages – verify charts replaced with tables (if any Recharts). Show footer and navigation still functional.
- Toggle back to Standard Grid.

---

### 3:20 – 3:30 Closing & Tech Brief

**Screen:** `/architecture` page scroll quick, plus health endpoint json.

**VO:**
"Full stack production-ready: backend SQLite WAL, Zod validation, gzip compression for 2G, 14 Vitest tests passing, frontend React Vite Tailwind idb offline queue, separate backend frontend dirs, green-free maritime slate design, five Vespera constraints proven live.

Vespera Grid – keep the republic trading when the sea is angry and the grid is dead."

**Actions:** Show Architecture page, then split terminal `npm test` passing + `npm run build` success.

**End card:** Project Name, GitHub, Devpost link.

---

### Screen Recording Checklist

- [ ] TopBar clocks ticking visible
- [ ] SVG map clickable islands
- [ ] Harvest receipt SHA-256 modal verification
- [ ] Corridor risk colors BLUE/AMBER/CRIMSON (no green)
- [ ] Trigger Squall → LOCKED → dispatch blocked 423
- [ ] Emergency medical override with justification
- [ ] Switch Offline → enqueue harvest/transfer/dispatch offline
- [ ] Sync Lab shows queued JSON + bytes
- [ ] Switch Online → auto-sync, queue clears, entries appear
- [ ] Simulate Conflict → DUPLICATE_IGNORED
- [ ] Toggle Solar Low-Power mode transformation
- [ ] Show `backend/tests` passing + frontend build
- [ ] Show 3 time zones VWT/VCT/VET side-by-side timestamps

**Length:** Aim 3:20-3:40 with fast pace, no dead air.
