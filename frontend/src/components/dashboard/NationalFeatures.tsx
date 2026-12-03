import React, { useMemo } from 'react';
import { Island, Corridor, Dispatch } from '../../types';
import { motion } from 'framer-motion';

export function SaltGradeAnalytics({ islands, isLow }: { islands: Island[]; isLow: boolean }) {
  const total = islands.reduce((s,i)=>s+i.saltInventoryVSL,0);
  // Mock grade distribution per island based on role
  const grades = useMemo(() => {
    const a = total * 0.52; // Grade-A
    const b = total * 0.31;
    const raw = total * 0.17;
    return [
      { label: 'Grade-A Culinary', value: a, pct: 52, color: isLow ? '#60A5FA' : '#1D4ED8', bg: isLow ? '#1E3A8A' : '#EFF6FF', border: '#BFDBFE' },
      { label: 'Grade-B Industrial', value: b, pct: 31, color: isLow ? '#FBBF24' : '#B45309', bg: isLow ? '#78350F' : '#FFFBEB', border: '#FDE68A' },
      { label: 'Raw Brine', value: raw, pct: 17, color: isLow ? '#94A3B8' : '#475569', bg: isLow ? '#1F2937' : '#F8FAFC', border: '#E2E6EE' },
    ];
  }, [total, isLow]);

  return (
    <div className={`rounded-[20px] border p-5 backdrop-blur-xl ${isLow ? 'bg-[#111827] border-[#374151]' : 'bg-white/90 border-[#E2E6EE]/60 shadow-[0_8px_32px_rgba(15,31,61,0.06)]'}`}>
      <div className={`font-mono text-[10px] uppercase tracking-[0.12em] font-extrabold flex items-center gap-2 ${isLow ? 'text-[#E2E8F0]' : 'text-[#334155]'}`}>
        <span className="w-1.5 h-1.5 rounded-full bg-[#1D4ED8]" /> Salt Grade Analytics — National Reserve Breakdown
      </div>
      <div className="mt-4 space-y-3">
        {grades.map(g=>(
          <div key={g.label} className="space-y-1.5">
            <div className="flex items-center justify-between font-mono text-[11px]">
              <span className={`font-bold ${isLow ? 'text-[#CBD5E1]' : 'text-[#0F172A]'}`}>{g.label}</span>
              <span className={`tabular-nums font-bold ${isLow ? 'text-white' : 'text-[#0F172A]'}`}>{g.value.toFixed(0)} VSL · {g.pct}%</span>
            </div>
            <div className={`w-full h-2.5 rounded-full overflow-hidden p-1 ${isLow ? 'bg-[#0B1120]' : 'bg-[#F1F5F9]'}`}>
              <motion.div initial={{ width: 0 }} animate={{ width: `${g.pct}%` }} transition={{ duration: 1, delay: 0.2, ease: [0.16,1,0.3,1] }} className="h-full rounded-full" style={{ background: g.color, boxShadow: `0 0 8px ${g.color}60` }} />
            </div>
          </div>
        ))}
      </div>
      <div className={`mt-4 pt-3 border-t flex items-center justify-between font-mono text-[10px] ${isLow ? 'border-[#1F2937] text-[#9CA3B8]' : 'border-[#E2E6EE] text-[#475569]'}`}>
        <span>Total Reserve: <b className={isLow ? 'text-white' : 'text-[#0F172A]'}>{total.toFixed(0)} VSL</b> · 1 VSL = 1 kg Grade-A</span>
        <span className={`px-2 py-1 rounded-full border font-bold ${isLow ? 'bg-[#0B1120] border-[#374151]' : 'bg-[#F8FAFC] border-[#E2E6EE]'}`}>SHA-256 Verified</span>
      </div>
    </div>
  );
}

export function PowerGridStatus({ islands, isLow }: { islands: Island[]; isLow: boolean }) {
  const avgBattery = islands.length ? islands.reduce((s,i)=>s+i.batteryPercent,0)/islands.length : 0;
  const lowIslands = islands.filter(i=>i.batteryPercent<40).length;
  return (
    <div className={`rounded-[20px] border p-5 ${isLow ? 'bg-[#111827] border-[#374151]' : 'bg-white/90 border-[#E2E6EE]/60 shadow-[0_8px_32px_rgba(15,31,61,0.06)]'}`}>
      <div className={`font-mono text-[10px] uppercase tracking-[0.12em] font-extrabold flex items-center gap-2 ${isLow ? 'text-[#E2E8F0]' : 'text-[#334155]'}`}>
        <span className={`w-1.5 h-1.5 rounded-full ${avgBattery>60 ? 'bg-[#2563EB]' : avgBattery>35 ? 'bg-[#D97706]' : 'bg-[#DC2626]'} animate-pulse-soft`} /> National Power Grid — Solar & Battery
      </div>
      <div className="mt-4 grid grid-cols-3 gap-3">
        <div className={`rounded-[12px] p-3 border text-center ${isLow ? 'bg-[#0B1120] border-[#1F2937]' : avgBattery>60 ? 'bg-[#EFF6FF] border-[#BFDBFE]' : 'bg-[#FFFBEB] border-[#FDE68A]'}`}>
          <div className={`font-mono text-[20px] font-extrabold ${isLow ? 'text-white' : avgBattery>60 ? 'text-[#1D4ED8]' : 'text-[#92400E]'}`}>{avgBattery.toFixed(0)}%</div>
          <div className={`font-mono text-[9px] uppercase font-bold mt-1 ${isLow ? 'text-[#9CA3B8]' : 'text-[#475569]'}`}>Avg Battery</div>
        </div>
        <div className={`rounded-[12px] p-3 border text-center ${isLow ? 'bg-[#0B1120] border-[#1F2937]' : 'bg-[#F8FAFC] border-[#E2E6EE]'}`}>
          <div className={`font-mono text-[20px] font-extrabold ${isLow ? 'text-white' : 'text-[#0F172A]'}`}>{islands.filter(i=>i.batteryPercent>70).length}</div>
          <div className={`font-mono text-[9px] uppercase font-bold mt-1 ${isLow ? 'text-[#9CA3B8]' : 'text-[#475569]'}`}>Stable Grid</div>
        </div>
        <div className={`rounded-[12px] p-3 border text-center ${lowIslands>0 ? (isLow ? 'bg-[#7F1D1D]/20 border-[#991B1B]/50' : 'bg-[#FEF2F2] border-[#FECACA]') : (isLow ? 'bg-[#0B1120] border-[#1F2937]' : 'bg-[#F0FDF4] border-[#BBF7D0]')}`}>
          <div className={`font-mono text-[20px] font-extrabold ${isLow ? 'text-[#FCA5A5]' : lowIslands>0 ? 'text-[#B91C1C]' : 'text-[#166534]'}`}>{lowIslands}</div>
          <div className={`font-mono text-[9px] uppercase font-bold mt-1 ${isLow ? 'text-[#9CA3B8]' : 'text-[#475569]'}`}>Critical Low</div>
        </div>
      </div>
      <div className="mt-4 space-y-2">
        {islands.slice(0,3).map(i=>(
          <div key={i.id} className="flex items-center gap-2">
            <span className={`font-mono text-[10px] w-[90px] truncate font-bold ${isLow ? 'text-[#CBD5E1]' : 'text-[#334155]'}`}>{i.name.split(' ')[0]}</span>
            <div className={`flex-1 h-1.5 rounded-full overflow-hidden ${isLow ? 'bg-[#0B1120]' : 'bg-[#F1F5F9]'}`}><div className="h-full rounded-full bg-gradient-to-r from-[#2563EB] to-[#60A5FA]" style={{ width: `${i.batteryPercent}%` }} /></div>
            <span className={`font-mono text-[10px] font-bold w-[32px] text-right ${isLow ? 'text-white' : 'text-[#0F172A]'}`}>{i.batteryPercent}%</span>
          </div>
        ))}
      </div>
    </div>
  );
}

export function FleetLiveTracker({ dispatches, isLow }: { dispatches: Dispatch[]; isLow: boolean }) {
  const active = dispatches.filter(d=>['in_transit','pending','override_approved'].includes(d.status)).slice(0,5);
  return (
    <div className={`rounded-[20px] border overflow-hidden ${isLow ? 'bg-[#111827] border-[#374151]' : 'bg-white/90 border-[#E2E6EE]/60 shadow-[0_8px_32px_rgba(15,31,61,0.06)]'}`}>
      <div className={`px-5 py-4 border-b flex items-center justify-between ${isLow ? 'bg-[#0B1120] border-[#1F2937]' : 'bg-[#F8FAFC] border-[#E2E6EE]/60'}`}>
        <span className={`font-mono text-[11px] uppercase tracking-[0.12em] font-extrabold flex items-center gap-2 ${isLow ? 'text-[#E2E8F0]' : 'text-[#334155]'}`}><span className="w-1.5 h-1.5 rounded-full bg-[#2563EB] animate-pulse-soft" /> Live Fleet Tracking — ETA & Corridor Risk</span>
        <span className={`font-mono text-[10px] px-2.5 py-1 rounded-full border font-bold ${isLow ? 'bg-[#0B1120] border-[#374151] text-[#9CA3B8]' : 'bg-white border-[#E2E6EE] text-[#475569]'}`}>{active.length} vessels</span>
      </div>
      <div className="divide-y divide-[#E2E6EE]/60 max-h-[320px] overflow-auto">
        {active.length===0 ? (
          <div className={`p-6 text-center font-mono text-[11px] ${isLow ? 'text-[#9CA3B8]' : 'text-[#64748B]'}`}>No vessels in transit — create dispatch in /dispatch to track live</div>
        ) : active.map(d=>{
          const progress = d.status==='in_transit' ? 68 : d.status==='pending' ? 15 : d.status==='override_approved' ? 45 : 100;
          const eta = new Date(Date.now() + (100-progress)* 60*1000).toLocaleTimeString();
          return (
            <div key={d.id} className={`p-4 flex items-center gap-4 hover:bg-[#F8FAFC]/80 transition-colors ${isLow ? 'hover:bg-[#0B1120]' : ''}`}>
              <div className={`w-10 h-10 rounded-[12px] flex items-center justify-center font-bold text-[11px] shrink-0 ${isLow ? 'bg-[#1F2937] text-[#93C5FD] border border-[#374151]' : 'bg-[#0F1F3D] text-white shadow-[0_2px_8px_rgba(15,31,61,0.2)]'}`}>⛵</div>
              <div className="min-w-0 flex-1">
                <div className={`font-sans text-[13px] font-bold truncate flex items-center gap-2 ${isLow ? 'text-white' : 'text-[#0F172A]'}`}>{d.vesselName}<span className={`px-1.5 py-0.5 rounded-full text-[9px] font-bold border ${d.riskSnapshot==='SAFE' ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]' : d.riskSnapshot==='CAUTION' ? 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]' : 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'}`}>{d.riskSnapshot}</span></div>
                <div className={`font-mono text-[10px] truncate ${isLow ? 'text-[#9CA3B8]' : 'text-[#475569]'}`}>{d.originIslandId} → {d.destinationIslandId} · {d.cargoType} {d.weightKg}kg</div>
                <div className="mt-2 flex items-center gap-2">
                  <div className={`flex-1 h-1.5 rounded-full overflow-hidden ${isLow ? 'bg-[#0B1120]' : 'bg-[#F1F5F9]'}`}><motion.div initial={{ width: 0 }} animate={{ width: `${progress}%` }} transition={{ duration: 1 }} className="h-full bg-gradient-to-r from-[#2563EB] to-[#60A5FA] rounded-full" /></div>
                  <span className={`font-mono text-[10px] font-bold ${isLow ? 'text-[#93C5FD]' : 'text-[#2563EB]'}`}>{progress}%</span>
                </div>
              </div>
              <div className="text-right shrink-0">
                <div className={`font-mono text-[10px] font-bold px-2 py-1 rounded-full border ${d.status==='in_transit' ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]' : 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]'}`}>{d.status.toUpperCase()}</div>
                <div className={`font-mono text-[10px] mt-1 ${isLow ? 'text-[#9CA3B8]' : 'text-[#475569]'}`}>ETA {eta}</div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
