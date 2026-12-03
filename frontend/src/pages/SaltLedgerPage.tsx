import React, { useEffect, useState } from 'react';
import { Api } from '../lib/api';
import { useInfra } from '../context/InfraContext';
import { LedgerEntry, SaltGrade } from '../types';
import StatusBadge from '../components/common/StatusBadge';
import ReceiptModal from '../components/common/ReceiptModal';
import { enqueue } from '../lib/offlineDb';
import { computePayloadBytes } from '../lib/syncEngine';
import { formatDualTime } from '../lib/timezone';
import { motion, AnimatePresence } from 'framer-motion';

export default function SaltLedgerPage() {
  const { islands, activeIslandId, networkMode, refreshQueue, powerMode } = useInfra();
  const [entries, setEntries] = useState<LedgerEntry[]>([]);
  const [stats, setStats] = useState<any>(null);
  const [filterIsland, setFilterIsland] = useState<string>('all');
  const [selected, setSelected] = useState<LedgerEntry | null>(null);
  const [formHarvest, setFormHarvest] = useState({ islandId: activeIslandId, grade: 'Grade-A' as SaltGrade, rawWeightKg: 100, memo: '' });
  const [formTransfer, setFormTransfer] = useState({ sourceIslandId: activeIslandId || 'port-vespera', destinationIslandId: islands[1]?.id || 'brinehaven', vslAmount: 50, memo: '' });
  const [banner, setBanner] = useState<{ type: 'success'|'warning'|'error'; msg: string } | null>(null);

  const isLow = powerMode === 'Solar Low-Power';

  const load = async () => {
    try {
      const data = await Api.ledger({ islandId: filterIsland==='all'? undefined : filterIsland });
      setEntries(data.entries);
      setStats(data.stats);
    } catch (e:any) {
      if (e.message.includes('OFFLINE')) {
        setBanner({ type: 'warning', msg: 'Offline – displaying cached ledger; new entries will queue locally' });
      }
    }
  };

  useEffect(()=>{ load(); }, [filterIsland]);
  useEffect(()=>{ setFormHarvest(f=>({...f, islandId: activeIslandId })); setFormTransfer(f=>({...f, sourceIslandId: activeIslandId })); }, [activeIslandId]);
  useEffect(()=>{
    const h = ()=>load();
    window.addEventListener('vespera-sync-completed', h);
    return ()=>window.removeEventListener('vespera-sync-completed', h);
  }, []);

  const handleHarvest = async (e: React.FormEvent) => {
    e.preventDefault();
    const clientMutationId = `harvest-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
    const payload = {
      islandId: formHarvest.islandId,
      grade: formHarvest.grade,
      rawWeightKg: Number(formHarvest.rawWeightKg),
      memo: formHarvest.memo,
      timestampUtc: new Date().toISOString(),
      timezone: islands.find(i=>i.id===formHarvest.islandId)?.timezone,
      localTimestamp: new Date().toISOString(),
      clientMutationId,
    };
    const bytes = computePayloadBytes(payload);

    if (networkMode === 'Offline') {
      await enqueue({ clientMutationId, type: 'harvest', payload, timestampUtc: payload.timestampUtc, bytes, islandId: payload.islandId });
      await refreshQueue();
      setBanner({ type: 'warning', msg: `Queued locally in IndexedDB (${bytes} bytes). Will auto-sync when Online.` });
      return;
    }

    try {
      const res = await Api.harvest(payload);
      setBanner({ type: 'success', msg: `Harvest logged – ${res.entry.vslAmount} VSL, receipt ${res.receiptHash.slice(0,12)}..., ${res.payloadBytes||bytes} bytes` });
      load();
    } catch (err:any) {
      if (err.message.includes('OFFLINE')) {
        await enqueue({ clientMutationId, type: 'harvest', payload, timestampUtc: payload.timestampUtc, bytes, islandId: payload.islandId });
        await refreshQueue();
        setBanner({ type: 'warning', msg: `Network lost – queued offline (${bytes} bytes)` });
      } else {
        setBanner({ type: 'error', msg: err.message });
      }
    }
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    const clientMutationId = `transfer-${Date.now()}-${Math.random().toString(36).slice(2,8)}`;
    const payload = {
      sourceIslandId: formTransfer.sourceIslandId,
      destinationIslandId: formTransfer.destinationIslandId,
      vslAmount: Number(formTransfer.vslAmount),
      memo: formTransfer.memo,
      timestampUtc: new Date().toISOString(),
      timezone: islands.find(i=>i.id===formTransfer.sourceIslandId)?.timezone,
      localTimestamp: new Date().toISOString(),
      clientMutationId,
    };
    const bytes = computePayloadBytes(payload);
    if (networkMode === 'Offline') {
      await enqueue({ clientMutationId, type: 'transfer', payload, timestampUtc: payload.timestampUtc, bytes, islandId: payload.sourceIslandId });
      await refreshQueue();
      setBanner({ type: 'warning', msg: `Transfer queued offline (${bytes} bytes) – will validate on sync` });
      return;
    }
    try {
      const res = await Api.transfer(payload);
      setBanner({ type: 'success', msg: `Transfer ${res.entry.vslAmount} VSL ${res.entry.islandId} → ${res.entry.destinationIslandId} applied` });
      load();
    } catch (err:any) {
      const isOverdraft = err.body?.error?.includes('Insufficient');
      if (isOverdraft) {
        setBanner({ type: 'error', msg: err.body.error });
        return;
      }
      if (err.message.includes('OFFLINE') || err.status===400) {
        await enqueue({ clientMutationId, type: 'transfer', payload, timestampUtc: payload.timestampUtc, bytes, islandId: payload.sourceIslandId });
        await refreshQueue();
        setBanner({ type: 'warning', msg: `Queued offline (${bytes} bytes)` });
      } else {
        setBanner({ type: 'error', msg: err.body?.error || err.message });
      }
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: [0.16,1,0.3,1] }}
      className="space-y-7"
    >
      <div className="flex items-center justify-between">
        <div>
          <motion.h1
            initial={{ opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1, duration: 0.5 }}
            className={`font-sans text-[28px] font-extrabold tracking-[-0.03em] flex items-center gap-3 ${isLow ? 'text-white' : 'text-[#0F172A]'}`}
          >
            Sea-Salt Economy Ledger
            <span className="w-2 h-2 rounded-full bg-[#2563EB] shadow-[0_0_12px_rgba(37,99,235,0.5)] animate-pulse-soft" />
          </motion.h1>
          <p className={`font-mono text-[12px] mt-1.5 font-medium ${isLow ? 'text-[#CBD5E1]' : 'text-[#334155]'}`}>National VSL reserves · SHA-256 receipts · Offline-capable harvest & transfer</p>
        </div>
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }}>
          <select value={filterIsland} onChange={e=>setFilterIsland(e.target.value)} className={`font-mono text-[12px] px-4 py-2.5 rounded-[12px] border bg-white appearance-none cursor-pointer shadow-[0_1px_3px_rgba(15,31,61,0.06)] hover:shadow-[0_4px_12px_rgba(15,31,61,0.08)] transition-all font-medium min-w-[180px] ${isLow ? 'bg-[#111827] border-[#1F2937] text-[#E2E8F0]' : 'border-[#E2E6EE] focus:border-[#2563EB] focus:shadow-[0_0_0_3px_rgba(37,99,235,0.1)]'}`}>
            <option value="all">All Islands</option>
            {islands.map(i=><option key={i.id} value={i.id}>{i.name}</option>)}
          </select>
        </motion.div>
      </div>

      <AnimatePresence>
        {banner && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.35, ease: [0.16,1,0.3,1] }}
            className={`rounded-[14px] border px-5 py-3.5 font-mono text-[12px] backdrop-blur-xl shadow-[0_4px_16px_rgba(15,31,61,0.06)] ${
              banner.type==='success' ? 'bg-gradient-to-br from-[#EFF6FF] to-[#DBEAFE] border-[#BFDBFE] text-[#1D4ED8]' :
              banner.type==='warning' ? 'bg-gradient-to-br from-[#FFFBEB] to-[#FEF3C7] border-[#FDE68A] text-[#B45309]' :
              'bg-gradient-to-br from-[#FEF2F2] to-[#FEE2E2] border-[#FECACA] text-[#B91C1C]'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span className={`w-1.5 h-1.5 rounded-full ${banner.type==='success'?'bg-[#2563EB]':banner.type==='warning'?'bg-[#B45309]':'bg-[#B91C1C]'} animate-pulse-soft`} />
              {banner.msg}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="grid md:grid-cols-2 gap-5">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.15, duration: 0.6, ease: [0.16,1,0.3,1] }}
          className={`rounded-[20px] border p-6 backdrop-blur-xl card-lift ${isLow ? 'bg-[#111827] border-[#1F2937]' : 'bg-white/90 border-[#E2E6EE]/60 shadow-[0_8px_32px_rgba(15,31,61,0.06)]'}`}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[10px] bg-gradient-to-br from-[#EFF6FF] to-[#DBEAFE] border border-[#BFDBFE] flex items-center justify-center text-[14px]">🧂</div>
            <div>
              <div className="font-sans font-bold text-[14px] tracking-tight">Record Salt Harvest</div>
              <div className="font-mono text-[10px] text-[#475569] font-medium">Grade-A 1.0× · Grade-B 0.75× · Raw-Brine 0.5× VSL/kg</div>
            </div>
          </div>
          <form onSubmit={handleHarvest} className="mt-5 space-y-4">
            <div className="grid grid-cols-2 gap-3.5">
              <label className="space-y-2"><span className="font-mono text-[10px] font-bold uppercase tracking-wide text-[#475569]">Island Node</span>
                <select value={formHarvest.islandId} onChange={e=>setFormHarvest({...formHarvest, islandId: e.target.value})} className={`w-full px-3.5 py-2.5 rounded-[12px] border font-mono text-[12px] font-medium shadow-sm transition-all ${isLow ? 'bg-[#0B1120] border-[#1F2937] text-[#E2E8F0]' : 'bg-[#F8F9FB] border-[#E2E6EE] focus:bg-white focus:border-[#2563EB] focus:shadow-[0_0_0_3px_rgba(37,99,235,0.1)]'}`}>{islands.map(i=><option key={i.id} value={i.id}>{i.name}</option>)}</select>
              </label>
              <label className="space-y-2"><span className="font-mono text-[10px] font-bold uppercase tracking-wide text-[#475569]">Grade</span>
                <select value={formHarvest.grade} onChange={e=>setFormHarvest({...formHarvest, grade: e.target.value as SaltGrade})} className={`w-full px-3.5 py-2.5 rounded-[12px] border font-mono text-[12px] font-medium shadow-sm ${isLow ? 'bg-[#0B1120] border-[#1F2937] text-[#E2E8F0]' : 'bg-[#F8F9FB] border-[#E2E6EE]'}`}>
                  <option>Grade-A</option><option>Grade-B</option><option>Raw-Brine</option>
                </select>
              </label>
            </div>
            <label className="space-y-2 block"><span className="font-mono text-[10px] font-bold uppercase tracking-wide text-[#475569]">Raw Weight kg</span>
              <input type="number" value={formHarvest.rawWeightKg} onChange={e=>setFormHarvest({...formHarvest, rawWeightKg: Number(e.target.value)})} className={`w-full px-3.5 py-2.5 rounded-[12px] border font-mono text-[12px] tabular-nums font-medium shadow-sm transition-all ${isLow ? 'bg-[#0B1120] border-[#1F2937]' : 'bg-[#F8F9FB] border-[#E2E6EE] focus:bg-white focus:border-[#2563EB] focus:shadow-[0_0_0_3px_rgba(37,99,235,0.1)]'}`} min={1} max={100000}/>
            </label>
            <label className="space-y-2 block"><span className="font-mono text-[10px] font-bold uppercase tracking-wide text-[#475569]">Memo</span>
              <input value={formHarvest.memo} onChange={e=>setFormHarvest({...formHarvest, memo: e.target.value})} placeholder="Dawn evaporation pan" className={`w-full px-3.5 py-2.5 rounded-[12px] border font-mono text-[12px] shadow-sm transition-all ${isLow ? 'bg-[#0B1120] border-[#1F2937]' : 'bg-[#F8F9FB] border-[#E2E6EE] focus:bg-white focus:border-[#2563EB] focus:shadow-[0_0_0_3px_rgba(37,99,235,0.1)]'}`}/>
            </label>
            <motion.button
              whileHover={isLow ? {} : { y: -1, scale: 1.01 }}
              whileTap={isLow ? {} : { scale: 0.98 }}
              type="submit"
              className="w-full py-3 rounded-[12px] bg-gradient-to-br from-[#1D4ED8] to-[#1E40AF] text-white font-sans text-[13px] font-bold tracking-wide shadow-[0_4px_12px_rgba(29,78,216,0.25)] hover:shadow-[0_8px_20px_rgba(29,78,216,0.3)] btn-premium"
            >
              Log Harvest {networkMode==='Offline' ? '(Queue Offline)' : '· SHA-256 Receipt'}
            </motion.button>
          </form>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.25, duration: 0.6, ease: [0.16,1,0.3,1] }}
          className={`rounded-[20px] border p-6 backdrop-blur-xl card-lift ${isLow ? 'bg-[#111827] border-[#1F2937]' : 'bg-white/90 border-[#E2E6EE]/60 shadow-[0_8px_32px_rgba(15,31,61,0.06)]'}`}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[10px] bg-gradient-to-br from-[#0F1F3D] to-[#1E293B] flex items-center justify-center text-white text-[12px] font-bold shadow-[0_4px_8px_rgba(15,31,61,0.18)]">⇄</div>
            <div>
              <div className="font-sans font-bold text-[14px] tracking-tight">Inter-Island VSL Settlement</div>
              <div className="font-mono text-[10px] text-[#475569] font-medium">Atomic SQLite · Overdraft protection · Multi-timezone</div>
            </div>
          </div>
          <form onSubmit={handleTransfer} className="mt-5 space-y-4">
            <div className="grid grid-cols-2 gap-3.5">
              <label className="space-y-2"><span className="font-mono text-[10px] font-bold uppercase tracking-wide text-[#475569]">From</span>
                <select value={formTransfer.sourceIslandId} onChange={e=>setFormTransfer({...formTransfer, sourceIslandId: e.target.value})} className={`w-full px-3.5 py-2.5 rounded-[12px] border font-mono text-[12px] font-medium shadow-sm ${isLow ? 'bg-[#0B1120] border-[#1F2937]' : 'bg-[#F8F9FB] border-[#E2E6EE]'}`}>{islands.map(i=><option key={i.id} value={i.id}>{i.name} ({i.saltInventoryVSL.toFixed(0)} VSL)</option>)}</select>
              </label>
              <label className="space-y-2"><span className="font-mono text-[10px] font-bold uppercase tracking-wide text-[#475569]">To</span>
                <select value={formTransfer.destinationIslandId} onChange={e=>setFormTransfer({...formTransfer, destinationIslandId: e.target.value})} className={`w-full px-3.5 py-2.5 rounded-[12px] border font-mono text-[12px] font-medium shadow-sm ${isLow ? 'bg-[#0B1120] border-[#1F2937]' : 'bg-[#F8F9FB] border-[#E2E6EE]'}`}>{islands.map(i=><option key={i.id} value={i.id}>{i.name}</option>)}</select>
              </label>
            </div>
            <label className="space-y-2 block"><span className="font-mono text-[10px] font-bold uppercase tracking-wide text-[#475569]">Amount VSL</span>
              <input type="number" value={formTransfer.vslAmount} onChange={e=>setFormTransfer({...formTransfer, vslAmount: Number(e.target.value)})} className={`w-full px-3.5 py-2.5 rounded-[12px] border font-mono text-[12px] tabular-nums font-bold shadow-sm transition-all ${isLow ? 'bg-[#0B1120] border-[#1F2937]' : 'bg-[#F8F9FB] border-[#E2E6EE] focus:bg-white focus:border-[#0F1F3D] focus:shadow-[0_0_0_3px_rgba(15,31,61,0.1)]'}`} min={0.1} step={0.1}/>
            </label>
            <label className="space-y-2 block"><span className="font-mono text-[10px] font-bold uppercase tracking-wide text-[#475569]">Memo</span>
              <input value={formTransfer.memo} onChange={e=>setFormTransfer({...formTransfer, memo: e.target.value})} placeholder="Quarterly allocation" className={`w-full px-3.5 py-2.5 rounded-[12px] border font-mono text-[12px] shadow-sm ${isLow ? 'bg-[#0B1120] border-[#1F2937]' : 'bg-[#F8F9FB] border-[#E2E6EE] focus:bg-white'}`}/>
            </label>
            <motion.button
              whileHover={isLow ? {} : { y: -1, scale: 1.01 }}
              whileTap={isLow ? {} : { scale: 0.98 }}
              type="submit"
              className="w-full py-3 rounded-[12px] bg-gradient-to-br from-[#0F1F3D] to-[#1E293B] text-white font-sans text-[13px] font-bold tracking-wide shadow-[0_4px_12px_rgba(15,31,61,0.2)] hover:shadow-[0_8px_20px_rgba(15,31,61,0.25)] btn-premium"
            >
              Execute Transfer {networkMode==='Offline' ? '(Queue Offline)' : '· Atomic'}
            </motion.button>
          </form>
        </motion.div>
      </div>

      {stats && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.35 }}
          className={`rounded-[16px] border p-4 flex flex-wrap gap-6 font-mono text-[11px] backdrop-blur-xl ${isLow ? 'bg-[#111827] border-[#1F2937] text-[#E2E8F0]' : 'bg-white/80 border-[#E2E6EE]/60 shadow-[0_4px_16px_rgba(15,31,61,0.04)]'}`}
        >
          <span className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#2563EB]" />Total Reserve: <b className="tabular-nums text-[#0F172A]">{stats.totalReserveVSL?.toFixed(0)} VSL</b></span>
          <span className="flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#0F1F3D]" />Transactions: <b className="text-[#0F172A]">{stats.transactionCount}</b></span>
          <span className="text-[#475569] flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#B45309]" />Avg payload ~{stats.avgPayloadBytes} bytes (compressed)</span>
        </motion.div>
      )}

      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.4, duration: 0.6 }}
        className={`rounded-[20px] border overflow-hidden backdrop-blur-xl ${isLow ? 'bg-[#111827] border-[#1F2937]' : 'bg-white/90 border-[#E2E6EE]/60 shadow-[0_8px_32px_rgba(15,31,61,0.06)]'}`}
      >
        <div className="px-6 py-4 border-b border-[#E2E6EE]/60 flex items-center justify-between bg-gradient-to-r from-[#F8F9FB]/80 to-white/80">
          <span className="font-mono text-[11px] tracking-[0.12em] uppercase text-[#475569] font-bold flex items-center gap-2">
            <span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] animate-pulse-soft" />
            Recent Transactions — Click to Verify SHA-256
          </span>
          <span className="font-mono text-[10px] px-2.5 py-1 rounded-full bg-[#F8F9FB] border border-[#E2E6EE]">{entries.length} entries</span>
        </div>
        <div className="overflow-auto max-h-[520px]">
          <table className="w-full text-left">
            <thead className={`font-mono text-[10px] uppercase tracking-[0.12em] text-[#475569] sticky top-0 z-10 backdrop-blur-md ${isLow ? 'bg-[#111827]' : 'bg-[#F8F9FB]/90'}`}>
              <tr><th className="px-5 py-3 font-bold">Time (UTC / Local)</th><th className="px-4 py-3">Type</th><th className="px-4 py-3">Island</th><th className="px-4 py-3">VSL</th><th className="px-4 py-3">Hash</th><th className="px-4 py-3">Status</th></tr>
            </thead>
            <tbody className="font-mono text-[11px]">
              {entries.map((en, idx) => {
                const dual = formatDualTime(en.timestampUtc, en.timezone);
                return (
                  <motion.tr
                    key={en.id}
                    initial={isLow ? {} : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.45 + idx * 0.02, duration: 0.35 }}
                    onClick={()=>setSelected(en)}
                    className={`border-t hover:bg-[#F8F9FB]/80 cursor-pointer group transition-all ${isLow ? 'border-[#1F2937] hover:bg-[#0B1120]' : 'border-[#E2E6EE]/60 hover:shadow-[inset_0_0_0_1px_rgba(226,230,238,0.8)]'}`}
                  >
                    <td className="px-5 py-3.5"><div className="text-[11px] font-medium">{dual.utc.slice(0,19)}</div><div className="text-[10px] text-[#475569] mt-1 px-1.5 py-0.5 rounded-[6px] bg-[#F8F9FB] border border-[#E2E6EE]/60 inline-block">{dual.local}</div></td>
                    <td className="px-4 py-3 font-medium">{en.type} {en.grade && <span className="text-[10px] text-[#475569]">({en.grade})</span>}</td>
                    <td className="px-4 py-3"><span className="px-2 py-1 rounded-[8px] bg-[#F8F9FB] border border-[#E2E6EE]/60 text-[11px]">{en.islandId} {en.destinationIslandId && `→ ${en.destinationIslandId}`}</span></td>
                    <td className="px-4 py-3 tabular-nums font-bold text-[12px]">{en.vslAmount} VSL<br/><span className="text-[10px] font-normal text-[#475569]">{en.rawWeightKg} kg raw</span></td>
                    <td className="px-4 py-3 font-mono text-[10px] break-all max-w-[160px]"><span className="px-2 py-1 rounded-[8px] bg-[#EFF6FF] border border-[#BFDBFE]/60 text-[#2563EB] font-medium">{en.receiptHash.slice(0,12)}…</span></td>
                    <td className="px-4 py-3"><StatusBadge status={en.syncStatus==='synced'?'VERIFIED':en.syncStatus}/></td>
                  </motion.tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </motion.div>

      {selected && <ReceiptModal entry={selected} onClose={()=>setSelected(null)} />}
    </motion.div>
  );
}
