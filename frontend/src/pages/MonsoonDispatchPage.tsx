import React, { useEffect, useState } from 'react';
import { Api } from '../lib/api';
import { useInfra } from '../context/InfraContext';
import { Dispatch, Corridor } from '../types';
import StatusBadge from '../components/common/StatusBadge';
import { enqueue } from '../lib/offlineDb';
import { computePayloadBytes } from '../lib/syncEngine';
import { FALLBACK_CORRIDORS } from '../lib/fallbackData';
import { motion, AnimatePresence } from 'framer-motion';

export default function MonsoonDispatchPage() {
  const { islands, activeIslandId, networkMode, refreshQueue, powerMode } = useInfra();
  const [corridors, setCorridors] = useState<Corridor[]>([]);
  const [unique, setUnique] = useState<Corridor[]>([]);
  const [dispatches, setDispatches] = useState<Dispatch[]>([]);
  const [banner, setBanner] = useState<{ type: 'success'|'warning'|'error'; msg: string } | null>(null);
  const [form, setForm] = useState({
    originIslandId: activeIslandId || 'port-vespera',
    destinationIslandId: islands[1]?.id || 'brinehaven',
    cargoType: 'Sea Salt Export' as any,
    weightKg: 100,
    vesselName: 'Vespera Maru I',
    overrideJustification: '',
  });

  const isLow = powerMode === 'Solar Low-Power';

  const load = async () => {
    try {
      const [c, d] = await Promise.all([
        Api.corridors().catch(() => ({ corridors: FALLBACK_CORRIDORS, uniqueCorridors: FALLBACK_CORRIDORS })),
        Api.dispatches().catch(() => ({ dispatches: [] })),
      ]);
      const corrs = c.corridors?.length ? c.corridors : FALLBACK_CORRIDORS;
      const uniq = (c as any).uniqueCorridors?.length ? (c as any).uniqueCorridors : FALLBACK_CORRIDORS;
      setCorridors(corrs); setUnique(uniq); setDispatches(d.dispatches || []);
    } catch (e:any) {
      setCorridors(FALLBACK_CORRIDORS); setUnique(FALLBACK_CORRIDORS);
      setBanner({ type: 'error', msg: e.message });
    }
  };

  useEffect(()=>{ load(); setForm(f=>({...f, originIslandId: activeIslandId})); }, [activeIslandId]);
  useEffect(()=>{
    const h=()=>load();
    window.addEventListener('vespera-sync-completed', h);
    return ()=>window.removeEventListener('vespera-sync-completed', h);
  }, []);

  const triggerWeather = async (islandId: string, mode: 'squall'|'clear') => {
    const data = mode==='squall'
      ? { windKnots: 42, waveHeightM: 4.2, rainfallMmHr: 28 }
      : { windKnots: 10, waveHeightM: 1.0, rainfallMmHr: 2 };
    try {
      await Api.updateWeather(islandId, data);
      setBanner({ type: mode==='squall'?'error':'success', msg: `${mode==='squall'?'⚠️ Monsoon squall triggered':'Cleared'} on ${islandId} – risk engine recomputed` });
      load();
    } catch (e:any) { setBanner({ type: 'error', msg: e.message }); }
  };

  const handleDispatch = async (e: React.FormEvent) => {
    e.preventDefault();
    const clientMutationId = `dispatch-${Date.now()}-${Math.random().toString(36).slice(2,6)}`;
    const payload = {
      originIslandId: form.originIslandId,
      destinationIslandId: form.destinationIslandId,
      cargoType: form.cargoType,
      weightKg: Number(form.weightKg),
      vesselName: form.vesselName,
      timestampUtc: new Date().toISOString(),
      timezone: islands.find(i=>i.id===form.originIslandId)?.timezone,
      localTimestamp: new Date().toISOString(),
      clientMutationId,
      overrideJustification: form.overrideJustification || undefined,
    };
    const bytes = computePayloadBytes(payload);

    if (networkMode==='Offline') {
      await enqueue({ clientMutationId, type: 'dispatch', payload, timestampUtc: payload.timestampUtc, bytes, islandId: payload.originIslandId });
      await refreshQueue();
      setBanner({ type: 'warning', msg: `Dispatch queued offline (${bytes} B) – will validate corridor on sync` });
      return;
    }

    try {
      const res = await Api.createDispatch(payload);
      setBanner({ type: 'success', msg: `Dispatch ${res.dispatch.status} – corridor ${res.risk?.risk}: ${res.risk?.reason} (${res.payloadBytes||bytes} B)` });
      load();
    } catch (err:any) {
      if (err.status===423) {
        setBanner({ type: 'error', msg: `LOCKED: ${err.body?.reason} – Next safe: ${err.body?.nextSafeWindow ? new Date(err.body.nextSafeWindow).toLocaleTimeString() : 'unknown'}. Emergency medical override allowed with justification >10 chars.` });
      } else if (err.message.includes('OFFLINE')) {
        await enqueue({ clientMutationId, type: 'dispatch', payload, timestampUtc: payload.timestampUtc, bytes, islandId: payload.originIslandId });
        await refreshQueue();
        setBanner({ type: 'warning', msg: `Offline – queued (${bytes} B)` });
      } else {
        setBanner({ type: 'error', msg: err.body?.error || err.message });
      }
    }
  };

  const selectedCorridor = corridors.find(c=>c.originIslandId===form.originIslandId && c.destinationIslandId===form.destinationIslandId);

  return (
    <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease: [0.16,1,0.3,1] }} className="space-y-7">
      <div className="flex items-center justify-between">
        <div>
          <motion.h1 initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.1 }} className={`font-sans text-[28px] font-extrabold tracking-[-0.03em] flex items-center gap-3 ${isLow ? 'text-white' : 'text-[#0F172A]'}`}>
            Monsoon Maritime Dispatch
            <span className="w-2 h-2 rounded-full bg-[#B91C1C] shadow-[0_0_12px_rgba(185,28,28,0.4)] animate-pulse-soft" />
          </motion.h1>
          <p className={`font-mono text-[12px] mt-1.5 font-medium ${isLow ? 'text-[#CBD5E1]' : 'text-[#334155]'}`}>Risk engine: wind, wave, rainfall → SAFE / CAUTION / LOCKED · Emergency override audited</p>
        </div>
      </div>

      <AnimatePresence>
        {banner && (
          <motion.div initial={{ opacity: 0, y: -8, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.98 }} className={`rounded-[14px] border px-5 py-3.5 font-mono text-[12px] backdrop-blur-xl shadow-[0_4px_16px_rgba(15,31,61,0.06)] ${
            banner.type==='success'?'bg-gradient-to-br from-[#EFF6FF] to-[#DBEAFE] border-[#BFDBFE] text-[#1D4ED8]':
            banner.type==='warning'?'bg-gradient-to-br from-[#FFFBEB] to-[#FEF3C7] border-[#FDE68A] text-[#B45309]':'bg-gradient-to-br from-[#FEF2F2] to-[#FEE2E2] border-[#FECACA] text-[#B91C1C]'
          }`}>{banner.msg}</motion.div>
        )}
      </AnimatePresence>

      <div className="grid md:grid-cols-3 gap-5">
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }} className={`md:col-span-1 rounded-[20px] border p-6 backdrop-blur-xl card-lift ${isLow?'bg-[#111827] border-[#1F2937]':'bg-white/90 border-[#E2E6EE]/60 shadow-[0_8px_32px_rgba(15,31,61,0.06)]'}`}>
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-[10px] bg-gradient-to-br from-[#0F1F3D] to-[#1E293B] flex items-center justify-center text-white shadow-[0_4px_8px_rgba(15,31,61,0.18)]">🚢</div>
            <div className="font-sans font-bold text-[14px] tracking-tight">Create Dispatch</div>
          </div>
          {selectedCorridor && (
            <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className={`mt-4 rounded-[12px] border px-3.5 py-3 font-mono text-[11px] font-medium shadow-sm ${
              selectedCorridor.risk==='SAFE'?'bg-gradient-to-br from-[#EFF6FF] to-[#DBEAFE] border-[#BFDBFE] text-[#2563EB]':
              selectedCorridor.risk==='CAUTION'?'bg-gradient-to-br from-[#FFFBEB] to-[#FEF3C7] border-[#FDE68A] text-[#B45309]':
              'bg-gradient-to-br from-[#FEF2F2] to-[#FEE2E2] border-[#FECACA] text-[#B91C1C]'
            }`}>
              <div className="flex items-center gap-2"><span className={`w-1.5 h-1.5 rounded-full ${selectedCorridor.risk==='SAFE'?'bg-[#2563EB]':selectedCorridor.risk==='CAUTION'?'bg-[#B45309]':'bg-[#B91C1C]'} animate-pulse-soft`} />Corridor: {selectedCorridor.risk} – {selectedCorridor.reason} · {selectedCorridor.distanceNm} NM</div>
            </motion.div>
          )}
          <form onSubmit={handleDispatch} className="mt-5 space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-2"><span className="font-mono text-[10px] font-bold uppercase tracking-wide text-[#475569]">Origin</span>
                <select value={form.originIslandId} onChange={e=>setForm({...form, originIslandId: e.target.value})} className={`w-full px-3 py-2.5 rounded-[12px] border font-mono text-[11px] font-medium ${isLow ? 'bg-[#0B1120] border-[#1F2937]' : 'bg-[#F8F9FB] border-[#E2E6EE]'}`}>{islands.map(i=><option key={i.id} value={i.id}>{i.name}</option>)}</select>
              </label>
              <label className="space-y-2"><span className="font-mono text-[10px] font-bold uppercase tracking-wide text-[#475569]">Destination</span>
                <select value={form.destinationIslandId} onChange={e=>setForm({...form, destinationIslandId: e.target.value})} className={`w-full px-3 py-2.5 rounded-[12px] border font-mono text-[11px] font-medium ${isLow ? 'bg-[#0B1120] border-[#1F2937]' : 'bg-[#F8F9FB] border-[#E2E6EE]'}`}>{islands.map(i=><option key={i.id} value={i.id}>{i.name}</option>)}</select>
              </label>
            </div>
            <label className="space-y-2 block"><span className="font-mono text-[10px] font-bold uppercase tracking-wide text-[#475569]">Cargo Type</span>
              <select value={form.cargoType} onChange={e=>setForm({...form, cargoType: e.target.value})} className={`w-full px-3.5 py-2.5 rounded-[12px] border font-mono text-[12px] font-medium ${isLow ? 'bg-[#0B1120] border-[#1F2937]' : 'bg-[#F8F9FB] border-[#E2E6EE]'}`}>
                <option>Sea Salt Export</option><option>Medical Supplies</option><option>Solar Batteries</option><option>Fresh Water</option>
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-2"><span className="font-mono text-[10px] font-bold uppercase tracking-wide text-[#475569]">Weight kg</span>
                <input type="number" value={form.weightKg} onChange={e=>setForm({...form, weightKg: Number(e.target.value)})} className={`w-full px-3.5 py-2.5 rounded-[12px] border font-mono text-[12px] tabular-nums font-medium ${isLow ? 'bg-[#0B1120] border-[#1F2937]' : 'bg-[#F8F9FB] border-[#E2E6EE]'}`}/>
              </label>
              <label className="space-y-2"><span className="font-mono text-[10px] font-bold uppercase tracking-wide text-[#475569]">Vessel</span>
                <input value={form.vesselName} onChange={e=>setForm({...form, vesselName: e.target.value})} className={`w-full px-3.5 py-2.5 rounded-[12px] border font-mono text-[12px] font-medium ${isLow ? 'bg-[#0B1120] border-[#1F2937]' : 'bg-[#F8F9FB] border-[#E2E6EE]'}`}/>
              </label>
            </div>
            <label className="space-y-2 block"><span className="font-mono text-[10px] font-bold uppercase tracking-wide text-[#475569]">Captain Override Justification (Emergency Medical Only)</span>
              <textarea value={form.overrideJustification} onChange={e=>setForm({...form, overrideJustification: e.target.value})} rows={3} placeholder="Medical emergency – pediatric insulin delivery..." className={`w-full px-3.5 py-2.5 rounded-[12px] border font-mono text-[11px] ${isLow ? 'bg-[#0B1120] border-[#1F2937]' : 'bg-[#F8F9FB] border-[#E2E6EE] focus:bg-white'}`}/>
            </label>
            <motion.button whileHover={isLow ? {} : { y: -1, scale: 1.01 }} whileTap={isLow ? {} : { scale: 0.98 }} type="submit" className="w-full py-3 rounded-[12px] bg-gradient-to-br from-[#0F1F3D] to-[#1E293B] text-white font-sans text-[13px] font-bold tracking-wide shadow-[0_4px_12px_rgba(15,31,61,0.2)] btn-premium">Dispatch Vessel {networkMode==='Offline'?'(Queue Offline)':''}</motion.button>
          </form>
        </motion.div>

        <div className="md:col-span-2 space-y-5">
          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className={`rounded-[20px] border overflow-hidden backdrop-blur-xl ${isLow ? 'bg-[#111827] border-[#1F2937]' : 'bg-white/90 border-[#E2E6EE]/60 shadow-[0_8px_32px_rgba(15,31,61,0.06)]'}`}>
            <div className="px-5 py-4 border-b border-[#E2E6EE]/60 flex items-center justify-between bg-gradient-to-r from-[#F8F9FB]/80 to-white/80">
              <span className="font-mono text-[11px] tracking-[0.12em] uppercase text-[#475569] font-bold flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#B91C1C] animate-pulse-soft" /> Weather Controls – Test Monsoon Lockouts</span>
              <span className="font-mono text-[10px] px-2.5 py-1 rounded-full bg-[#F8F9FB] border border-[#E2E6EE] text-[#475569]">Trigger squall → LOCKED</span>
            </div>
            <div className="p-4 grid md:grid-cols-2 gap-3">
              {islands.map((is, idx) => (
                <motion.div key={is.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 + idx*0.05 }} className={`rounded-[14px] border p-3.5 flex items-center justify-between group hover:shadow-[0_4px_12px_rgba(15,31,61,0.06)] transition-all ${isLow ? 'bg-[#0B1120] border-[#1F2937]' : 'bg-gradient-to-br from-[#F8F9FB] to-white border-[#E2E6EE]/60'}`}>
                  <div><div className="font-sans text-[12px] font-bold tracking-tight">{is.name}</div><div className="font-mono text-[10px] text-[#475569] mt-1">{is.weather.windKnots}kt · {is.weather.waveHeightM}m · {is.weather.rainfallMmHr}mm/h</div></div>
                  <div className="flex gap-1.5">
                    <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={()=>triggerWeather(is.id,'squall')} className="px-2.5 py-1.5 rounded-[8px] bg-gradient-to-br from-[#FEF2F2] to-[#FEE2E2] border border-[#FECACA] text-[#B91C1C] font-mono text-[10px] font-bold shadow-sm">Squall</motion.button>
                    <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={()=>triggerWeather(is.id,'clear')} className="px-2.5 py-1.5 rounded-[8px] bg-gradient-to-br from-[#EFF6FF] to-[#DBEAFE] border border-[#BFDBFE] text-[#2563EB] font-mono text-[10px] font-bold shadow-sm">Clear</motion.button>
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>

          <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className={`rounded-[20px] border overflow-hidden backdrop-blur-xl ${isLow ? 'bg-[#111827] border-[#1F2937]' : 'bg-white/90 border-[#E2E6EE]/60 shadow-[0_8px_32px_rgba(15,31,61,0.06)]'}`}>
            <div className="px-5 py-4 border-b border-[#E2E6EE]/60 flex items-center justify-between bg-gradient-to-r from-[#F8F9FB]/80 to-white/80">
              <span className="font-mono text-[11px] tracking-[0.12em] uppercase text-[#475569] font-bold">Active Dispatches – {dispatches.length}</span>
              <span className="font-mono text-[10px] px-2.5 py-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB] font-bold">{dispatches.filter(d=>d.status==='in_transit').length} in transit</span>
            </div>
            <div className="overflow-auto max-h-[460px]">
              <table className="w-full text-left">
                <thead className={`font-mono text-[10px] uppercase tracking-[0.12em] text-[#475569] sticky top-0 backdrop-blur-md z-10 ${isLow ? 'bg-[#111827]' : 'bg-[#F8F9FB]/90'}`}>
                  <tr><th className="px-4 py-3 font-bold">Route</th><th className="px-3 py-3">Cargo</th><th className="px-3 py-3">Vessel</th><th className="px-3 py-3">Risk</th><th className="px-3 py-3">Status</th></tr>
                </thead>
                <tbody className="font-mono text-[11px]">
                  {dispatches.map((d, idx)=>(
                    <motion.tr key={d.id} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 + idx*0.03 }} className={`border-t hover:bg-[#F8F9FB]/80 transition-colors ${isLow ? 'border-[#1F2937] hover:bg-[#0B1120]' : 'border-[#E2E6EE]/60'}`}>
                      <td className="px-4 py-3.5"><div className="font-semibold">{d.originIslandId} → {d.destinationIslandId}</div><div className="text-[10px] text-[#475569] mt-1">{new Date(d.timestampUtc).toLocaleTimeString()}</div></td>
                      <td className="px-3 py-3"><span className="px-2 py-1 rounded-[8px] bg-[#F8F9FB] border border-[#E2E6EE]/60 text-[11px] font-medium">{d.cargoType}<br/><span className="text-[10px] text-[#475569]">{d.weightKg} kg</span></span></td>
                      <td className="px-3 py-3 font-medium">{d.vesselName}</td>
                      <td className="px-3 py-3"><StatusBadge status={d.riskSnapshot}/></td>
                      <td className="px-3 py-3"><StatusBadge status={d.status}/>{d.overrideJustification && <div className="text-[10px] text-[#475569] mt-1.5 max-w-[180px] truncate bg-[#FFFBEB] border border-[#FDE68A]/60 rounded-[6px] px-1.5 py-1">Override: {d.overrideJustification}</div>}</td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          </motion.div>
        </div>
      </div>
    </motion.div>
  );
}
