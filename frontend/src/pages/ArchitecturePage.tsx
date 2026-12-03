import React from 'react';
import { useInfra } from '../context/InfraContext';
import { motion } from 'framer-motion';

export default function ArchitecturePage() {
  const { powerMode } = useInfra();
  const isLow = powerMode === 'Solar Low-Power';

  const cards = [
    {
      title: "1) Three Time Zones – VWT UTC-1, VCT UTC+0, VET UTC+1",
      body: "Every record stores canonical UTC (timestamp_utc) plus originating timezone and local_timestamp side-by-side. UI displays dual timestamps using tabular-nums font to prevent jitter. Island table includes timezone_offset for sorting west→east. Live clock strip in TopBar shows VWT, VCT, VET simultaneously, updating per second. Backend never trusts client local time alone – sync service uses UTC.",
      code: "DB: island(id, timezone, timezone_offset) · ledger(timestamp_utc, timezone, local_timestamp) · Frontend: formatInTimezone(utc, tz) via UTC shift",
    },
    {
      title: "2) Sea-Salt-Backed Economy – 1 VSL = 1kg Grade-A",
      body: "Grade conversion: Grade-A Culinary 1.0×, Grade-B Industrial 0.75×, Raw Brine 0.5×. computeVSL() floors to 2 decimals. Every ledger entry generates SHA-256 hash of canonical string type|island|dest|raw|vsl|utc|clientMutationId – stored as receipt_hash. Transfer uses SQLite transaction to atomically decrement source and increment destination, with overdraft prevention (validateTransferBalance). ReceiptModal allows verification via /api/ledger/:id/verify which recomputes hash and confirms integrity.",
      code: "computeReceiptHash() → SHA256 · verifyReceiptHash() → compare · Average reserve: {totalReserve: Σ island.salt_inventory_vsl}",
    },
    {
      title: "3) 6-Month Monsoon – Maritime Corridor Risk Engine",
      body: "Risk scoring: scoreCorridorRisk({wind, wave, rain}) → SAFE if all nominal, CAUTION if wind>20kt or wave>1.8m or rain>8mm/h, LOCKED if wind>35kt or wave>3.5m or rain>25mm/h. Corridors are averaged from two endpoint islands' current weather. Frontend ArchipelagoMap colors routes Cobalt SAFE, Amber CAUTION, Crimson LOCKED with dashed lines for risk. POST /api/dispatches validates risk – if LOCKED blocks with 423 and reason + nextSafeWindow estimate; only Medical Supplies with overrideJustification >10 chars allowed via override_approved status. Weather PATCH endpoint allows judges to trigger squall/clear dynamically.",
      code: null,
    },
    {
      title: "4) Unreliable Internet – Offline-First IndexedDB & Compressed Sync",
      body: "Frontend lib: offlineDb.ts wraps idb – stores queue (clientMutationId PK, index by-island), islands_cache, ledger_cache, dispatch_cache, corridor_cache. api.ts has networkMode interceptor: Online 50ms latency, Monsoon 2G 1200ms + compression note, Offline throws OFFLINE error to trigger enqueue. Every mutation on submit: try API, catch OFFLINE → enqueue() with bytes = Blob size, refreshQueue badge. syncEngine.ts: syncNow() builds compact batch, POST /api/sync/batch, backend processBatchSync does idempotency check (SELECT client_mutation_id), safely ignores duplicates, logs sync_logs with payload_bytes. Conflict resolution: Last-Write-Wins for timestamps + append-only ledger; overdraft and LOCKED convert to BLOCKED with audit log. Auto-sync triggered when InfraSimulatorBar network switches Offline→Online/2G. Payload benchmark: harvest ~540B, transfer ~620B, dispatch ~680B – all verified <2048B.",
      code: "POST /api/sync/batch: {items: BatchSyncItem[], sourceIslandId} → {applied, duplicates, totalBytes, results: {clientMutationId, status, bytes}[]}. GET /api/sync/logs shows audit.",
    },
    {
      title: "5) Limited Electricity – Solar Low-Power Mode",
      body: "PowerMode toggle in InfraSimulatorBar and global context. When Solar Low-Power: CSS document.documentElement.classList.add('low-power'), sets data-power-mode attribute. Palette: #0B1120 background, #111827 panels, #E2E8F0 text, #60A5FA accents, zero box-shadows, transition-none everywhere. Behavior: pauses background polling (polling intervals skipped), collapses Recharts into plain text tables, minimizes DOM repaints. Tailwind: low-power overrides use flat colors, no gradients, no animations. Frontend index.css includes .low-power * {transition:none}, .low-power disables backdrop-blur.",
      code: null,
    },
  ];

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16,1,0.3,1] }} className="space-y-7 max-w-[960px] mx-auto">
      <div>
        <motion.h1 initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }} className={`font-sans text-[30px] font-extrabold tracking-[-0.03em] flex items-center gap-3 ${isLow ? 'text-white' : 'text-[#0F172A]'}`}>
          Minister's Technical Brief
          <span className="w-2 h-2 rounded-full bg-[#0F1F3D] animate-pulse-soft" />
        </motion.h1>
        <p className={`font-mono text-[12px] mt-2 font-medium ${isLow ? 'text-[#CBD5E1]' : 'text-[#334155]'}`}>How each Vespera Constraint Shaped the Architecture – For Judges & National Audit</p>
      </div>

      {cards.map((c, idx) => (
        <motion.div
          key={c.title}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15 + idx*0.08, duration: 0.55, ease: [0.16,1,0.3,1] }}
          className={`group rounded-[20px] border p-6 backdrop-blur-xl card-lift ${isLow?'bg-[#111827] border-[#1F2937]':'bg-white/90 border-[#E2E6EE]/60 shadow-[0_8px_32px_rgba(15,31,61,0.06)]'}`}
        >
          <h2 className="font-sans font-bold text-[16px] tracking-tight flex items-center gap-2.5">
            <span className="w-6 h-6 rounded-[8px] bg-gradient-to-br from-[#0F1F3D] to-[#1E293B] text-white flex items-center justify-center text-[11px] font-mono shadow-[0_2px_6px_rgba(15,31,61,0.15)]">{idx+1}</span>
            {c.title}
          </h2>
          <p className="font-mono text-[12px] leading-[1.7] mt-3 text-[#475569]">{c.body}</p>
          {c.code && (
            <div className={`mt-4 rounded-[12px] border p-3.5 font-mono text-[11px] shadow-[inset_0_1px_2px_rgba(15,31,61,0.04)] ${isLow ? 'bg-[#0B1120] border-[#1F2937] text-[#94A3B8]' : 'bg-gradient-to-br from-[#F8F9FB] to-white border-[#E2E6EE] text-[#0F172A]'}`}>
              {c.code}
            </div>
          )}
        </motion.div>
      ))}

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }} className={`rounded-[20px] border p-[1px] ${isLow ? 'bg-[#1F2937]' : 'bg-gradient-to-br from-[#0F1F3D]/20 to-[#1D4ED8]/20'}`}>
        <div className={`rounded-[19px] p-6 ${isLow?'bg-[#111827] border-[#1F2937]':'bg-gradient-to-br from-[#0F1F3D] to-[#1E293B] text-white'}`}>
          <h2 className="font-mono text-[11px] tracking-[0.12em] uppercase opacity-70 font-bold flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#60A5FA] animate-pulse-soft" /> Database Schema & Stack Justification</h2>
          <div className="mt-4 font-mono text-[11px] leading-[1.7] opacity-90 space-y-2.5">
            <div>Backend: Node + Express + TypeScript + better-sqlite3 (zero-config, WAL, file at backend/data/vespera.db) + zod validation + cors + compression gzip for 2G.</div>
            <div>Schema: islands(id, timezone, salt_inventory_vsl, wind/wave/rain, weather_updated) – ledger(id, type, grade, raw, vsl, receipt_hash SHA256, client_mutation_id UNIQUE, sync_status) – dispatches – sync_logs(id, result APPLIED|DUPLICATE_IGNORED|BLOCKED|CONFLICT_RESOLVED, payload_bytes).</div>
            <div>Tests: vitest – ledger.test covers VSL conversion & hash tamper detection, monsoon.test covers SAFE/CAUTION/LOCKED thresholds, sync.test covers idempotency & {'<2KB'} & overdraft block.</div>
            <div>Frontend: React 18 + Vite + Tailwind + framer-motion (polished professional animations, disabled in Solar Low-Power) + lucide-react + idb + recharts (replaced with table in low-power) – clean install npm.</div>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
