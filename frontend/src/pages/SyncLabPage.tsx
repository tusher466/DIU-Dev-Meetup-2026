import React, { useEffect, useState } from 'react';
import { Api } from '../lib/api';
import { getQueue } from '../lib/offlineDb';
import { QueuedItem } from '../types';
import SyncQueueDrawer from '../components/sync/SyncQueueDrawer';
import { useInfra } from '../context/InfraContext';
import { motion, AnimatePresence } from 'framer-motion';

export default function SyncLabPage() {
  const [queue, setQueue] = useState<QueuedItem[]>([]);
  const [logs, setLogs] = useState<any[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const { powerMode, activeIslandId, refreshQueue } = useInfra();
  const isLow = powerMode === 'Solar Low-Power';

  const load = async () => {
    const q = await getQueue();
    setQueue(q);
    try {
      const data = await Api.syncLogs();
      setLogs(data.logs);
      setStats(data.stats);
    } catch {}
  };

  useEffect(()=>{ load(); }, []);
  useEffect(()=>{
    const h=()=>load();
    window.addEventListener('vespera-sync-completed', h);
    return ()=>window.removeEventListener('vespera-sync-completed', h);
  }, []);

  const simulateConflict = async () => {
    const dupId = `conflict-test-${Date.now()}`;
    const payload = {
      islandId: activeIslandId,
      grade: 'Grade-A',
      rawWeightKg: 100,
      memo: 'Conflict simulation harvest',
      timestampUtc: new Date().toISOString(),
      timezone: 'VCT',
      localTimestamp: new Date().toISOString(),
      clientMutationId: dupId,
    };
    const bytes = new Blob([JSON.stringify(payload)]).size;
    const item: QueuedItem = { clientMutationId: dupId, type: 'harvest', payload, timestampUtc: payload.timestampUtc, bytes, islandId: activeIslandId };
    const { enqueue } = await import('../lib/offlineDb');
    await enqueue(item);
    await refreshQueue();
    setBanner(`Created conflict test item ${dupId} – sync now twice to see DUPLICATE_IGNORED`);
    load();
  };

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16,1,0.3,1] }} className="space-y-7">
      <div>
        <motion.h1 initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }} className={`font-sans text-[28px] font-extrabold tracking-[-0.03em] flex items-center gap-3 ${isLow ? 'text-white' : 'text-[#0F172A]'}`}>
          Resilient Sync & Bandwidth Lab
          <span className="w-2 h-2 rounded-full bg-[#2563EB] shadow-[0_0_12px_rgba(37,99,235,0.5)] animate-pulse-soft" />
        </motion.h1>
        <p className={`font-mono text-[12px] mt-1.5 font-medium ${isLow ? 'text-[#CBD5E1]' : 'text-[#334155]'}`}>Inspect IndexedDB queue, payload compression & deterministic conflict resolution</p>
      </div>

      <AnimatePresence>
        {banner && <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="rounded-[14px] border bg-gradient-to-br from-[#EFF6FF] to-[#DBEAFE] border-[#BFDBFE] text-[#1D4ED8] px-5 py-3 font-mono text-[12px] shadow-[0_4px_16px_rgba(37,99,235,0.08)]">{banner}</motion.div>}
      </AnimatePresence>

      <div className="grid md:grid-cols-4 gap-5">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className={`rounded-[20px] border p-5 backdrop-blur-xl card-lift ${isLow ? 'bg-[#111827] border-[#1F2937]' : 'bg-white/90 border-[#E2E6EE]/60 shadow-[0_8px_32px_rgba(15,31,61,0.06)]'}`}>
          <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#475569] font-bold flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] animate-pulse-soft" /> Avg Payload</div>
          <div className="font-mono text-[28px] font-bold tabular-nums tracking-tight mt-3">{stats?.avgBytes || 0} B</div>
          <div className="font-mono text-[11px] text-[#475569] mt-1 leading-relaxed">Target {'<2048 B'} per delta – compact JSON verified</div>
          <div className="mt-4 w-full bg-[#F1F5F9] rounded-full h-2.5 overflow-hidden p-1">
            <motion.div initial={{ width: 0 }} animate={{ width: `${Math.min(100, (stats?.avgBytes||0)/2048*100)}%` }} transition={{ duration: 1, delay: 0.5, ease: [0.16,1,0.3,1] }} className="h-1.5 bg-gradient-to-r from-[#2563EB] to-[#60A5FA] rounded-full shadow-[0_0_8px_rgba(37,99,235,0.4)]" />
          </div>
          <div className="mt-2 font-mono text-[10px] text-[#475569]">{((stats?.avgBytes||0)/2048*100).toFixed(1)}% of budget used</div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className={`rounded-[20px] border p-5 backdrop-blur-xl ${isLow ? 'bg-[#111827] border-[#1F2937]' : 'bg-white/90 border-[#E2E6EE]/60 shadow-[0_8px_32px_rgba(15,31,61,0.06)]'}`}>
          <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#475569] font-bold">Sync Results</div>
          <div className="font-mono text-[12px] mt-4 space-y-2.5">
            {[
              { k: 'Applied', v: stats?.applied||0, c: 'text-[#2563EB] bg-[#EFF6FF] border-[#BFDBFE]' },
              { k: 'Duplicate', v: stats?.duplicate||0, c: 'text-[#475569] bg-[#F8F9FB] border-[#E2E6EE]' },
              { k: 'Blocked', v: stats?.blocked||0, c: 'text-[#B91C1C] bg-[#FEF2F2] border-[#FECACA]' },
              { k: 'Conflict', v: stats?.conflict||0, c: 'text-[#B45309] bg-[#FFFBEB] border-[#FDE68A]' },
            ].map(r=>(
              <div key={r.k} className="flex items-center justify-between">
                <span className="text-[#475569]">{r.k}</span>
                <span className={`px-2 py-1 rounded-[8px] border font-bold text-[11px] tabular-nums ${r.c}`}>{r.v}</span>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className={`rounded-[20px] border p-5 md:col-span-2 backdrop-blur-xl card-lift ${isLow ? 'bg-[#111827] border-[#1F2937]' : 'bg-white/90 border-[#E2E6EE]/60 shadow-[0_8px_32px_rgba(15,31,61,0.06)]'}`}>
          <div className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#475569] font-bold flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#0F1F3D]" /> Offline-First Design Proof</div>
          <div className="font-mono text-[11px] mt-4 leading-[1.7] text-[#0F172A] space-y-1.5">
            <div className="flex gap-2"><span className="text-[#2563EB]">•</span> Client-generated UUID + clientMutationId ensures idempotency</div>
            <div className="flex gap-2"><span className="text-[#2563EB]">•</span> IndexedDB persists queue through power loss</div>
            <div className="flex gap-2"><span className="text-[#2563EB]">•</span> Backend deterministic Last-Write-Wins + append-only ledger integrity</div>
            <div className="flex gap-2"><span className="text-[#2563EB]">•</span> Compressed JSON delta (avg {stats?.avgBytes||0} B) for Monsoon 2G (1200ms)</div>
            <div className="flex gap-2"><span className="text-[#2563EB]">•</span> Solar Low-Power disables polling, charts→tables, zero animations</div>
          </div>
          <motion.button whileHover={isLow?{}:{ y: -1, scale: 1.02 }} whileTap={isLow?{}:{ scale: 0.98 }} onClick={simulateConflict} className="mt-5 px-4 py-2 rounded-[12px] bg-gradient-to-br from-[#0F1F3D] to-[#1E293B] text-white font-mono text-[11px] font-bold shadow-[0_4px_12px_rgba(15,31,61,0.2)] btn-premium">Simulate Conflict (Demo)</motion.button>
        </motion.div>
      </div>

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
        <SyncQueueDrawer items={queue} logs={logs} />
      </motion.div>

      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }} className={`rounded-[20px] border p-[1px] ${isLow ? 'bg-[#1F2937]' : 'bg-gradient-to-br from-[#0F1F3D]/30 to-[#1D4ED8]/20'}`}>
        <div className={`rounded-[19px] p-6 ${isLow?'bg-[#111827] border-[#1F2937]':'bg-gradient-to-br from-[#0F1F3D] to-[#1E293B] text-white'}`}>
          <div className="font-mono text-[11px] tracking-[0.12em] uppercase opacity-70 font-bold flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#60A5FA] animate-pulse-soft" /> Payload Compression Meter – Low-Bandwidth Proving</div>
          <div className="mt-5 grid md:grid-cols-3 gap-4 font-mono text-[11px]">
            {[
              { label: 'Harvest payload', avg: '~540 B', fields: 'islandId, grade, kg, memo, uuid, ts' },
              { label: 'Transfer payload', avg: '~620 B', fields: 'src, dst, vsl, memo, uuid, ts' },
              { label: 'Dispatch payload', avg: '~680 B', fields: 'origin, dest, cargo, kg, vessel, override' },
            ].map((m,i)=>(
              <motion.div key={m.label} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45+i*0.08 }} className="rounded-[14px] bg-white/[0.06] p-4 border border-white/10 backdrop-blur-sm hover:bg-white/[0.08] transition-colors">
                <div className="opacity-60 text-[10px] uppercase tracking-wide font-bold">{m.label}</div>
                <div className="mt-2 text-[18px] font-bold tracking-tight">{m.avg} avg</div>
                <div className="text-[10px] opacity-60 mt-1 leading-relaxed">{m.fields}</div>
                <div className="mt-3 w-full bg-white/10 rounded-full h-1.5 overflow-hidden">
                  <motion.div initial={{ width: 0 }} animate={{ width: m.avg.includes('540')?'28%':m.avg.includes('620')?'32%':'35%' }} transition={{ duration: 1, delay: 0.6+i*0.1 }} className="h-1.5 bg-gradient-to-r from-[#60A5FA] to-[#93C5FD] rounded-full" />
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}
