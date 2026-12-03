import React, { useEffect, useState, useMemo } from 'react';
import { Api } from '../lib/api';
import { useInfra } from '../context/InfraContext';
import StatCard from '../components/common/StatCard';
import StatusBadge from '../components/common/StatusBadge';
import ArchipelagoMap from '../components/dashboard/ArchipelagoMap';
import { Corridor, Dispatch } from '../types';
import { getCachedCorridors, cacheCorridors } from '../lib/offlineDb';
import { FALLBACK_CORRIDORS } from '../lib/fallbackData';
import { SaltGradeAnalytics, PowerGridStatus, FleetLiveTracker } from '../components/dashboard/NationalFeatures';
import { ProductionTrend, TideSolarForecast, EconomicPulse } from '../components/dashboard/ProductionTrend';
import MonsoonRadar from '../components/dashboard/MonsoonRadar';
import { motion } from 'framer-motion';

// Ticker slow readable, no LIVE text
function EmergencyTicker({ corridors, isLow }: { corridors: Corridor[]; isLow: boolean }) {
  const [paused, setPaused] = React.useState(false);
  const locked = corridors.filter(c=>c.risk==='LOCKED');
  if (locked.length===0) {
    return (
      <div className={`rounded-[16px] border px-4 py-3 flex items-center gap-3 font-mono text-[11px] font-bold ${isLow ? 'bg-[#14532D]/20 border-[#14532D]/30 text-[#86EFAC]' : 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'}`}>
        <span className="w-2 h-2 rounded-full bg-[#22C55E] animate-pulse-soft" /> ALL CLEAR — No locked corridors · Grid stable · Harvest optimal
      </div>
    );
  }
  return (
    <div className={`rounded-[16px] border overflow-hidden flex items-center h-[48px] ${isLow ? 'bg-[#7F1D1D]/15 border-[#991B1B]/40' : 'bg-[#FEF2F2] border-[#FECACA] shadow-sm'}`} onMouseEnter={()=>setPaused(true)} onMouseLeave={()=>setPaused(false)}>
      <div className={`px-4 h-full flex items-center gap-2.5 font-mono text-[10px] font-extrabold uppercase shrink-0 ${isLow ? 'bg-[#7F1D1D] text-[#FECACA]' : 'bg-[#DC2626] text-white'}`}>
        <span className="w-1.5 h-1.5 rounded-full bg-white animate-ping" /> EMERGENCY · {locked.length} LOCKED
      </div>
      <div className="flex-1 overflow-hidden relative h-full flex items-center">
        <motion.div animate={{ x: paused ? '0%' : ['0%', '-50%'] }} transition={paused ? { duration: 0 } : { duration: 110, repeat: Infinity, ease: "linear" }} className="whitespace-nowrap flex items-center gap-10 font-mono text-[11px] font-medium">
          {[...locked, ...locked, ...locked].map((c,i)=>(
            <span key={`${c.id}-${i}`} className={`inline-flex items-center gap-2 ${isLow ? 'text-[#FCA5A5]' : 'text-[#7F1D1D]'}`}>
              <span className="px-2 py-0.5 rounded-full bg-[#DC2626]/15 border border-[#DC2626]/20 text-[10px] font-bold">LOCKED</span>
              <b>{c.originIslandId.toUpperCase()}→{c.destinationIslandId.toUpperCase()} — {c.reason} · {c.distanceNm} NM</b>
            </span>
          ))}
        </motion.div>
      </div>
    </div>
  );
}

function MonsoonSeverityGauge({ corridors, isLow }: { corridors: Corridor[]; isLow: boolean }) {
  const { score, level, color } = useMemo(() => {
    if (!corridors.length) return { score: 28, level: 'SAFE', color: '#2563EB' };
    const avgWind = corridors.reduce((s,c)=>s+c.windKnots,0)/corridors.length;
    const avgWave = corridors.reduce((s,c)=>s+c.waveHeightM,0)/corridors.length;
    const avgRain = corridors.reduce((s,c)=>s+c.rainfallMmHr,0)/corridors.length;
    const comp = Math.round(Math.min(100,(avgWind/40*50 + avgWave/4*35 + avgRain/30*15)));
    let lvl='SAFE'; let col='#2563EB'; if(comp>70){lvl='SEVERE';col='#DC2626';} else if(comp>40){lvl='ELEVATED';col='#D97706';}
    return { score: comp, level: lvl, color: col };
  }, [corridors]);
  const r=40; const circ=2*Math.PI*r; const prog=circ*(score/100);
  return (
    <div className={`rounded-[18px] border p-4 h-full flex flex-col ${isLow ? 'bg-[#111827] border-[#374151]' : 'bg-white border-[#E2E6EE] shadow-sm'}`}>
      <div className="flex justify-between items-center">
        <span className={`font-mono text-[10px] font-extrabold uppercase tracking-wide ${isLow ? 'text-white' : 'text-[#0F172A]'}`}>Monsoon Severity</span>
        <span className={`px-2 py-1 rounded-full text-[10px] font-bold border ${level==='SAFE' ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]' : level==='ELEVATED' ? 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]' : 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'}`}>{level} {score}</span>
      </div>
      <div className="mt-3 flex items-center gap-4 flex-1">
        <div className="relative w-[84px] h-[84px] shrink-0">
          <svg viewBox="0 0 100 100" className="w-full h-full -rotate-90">
            <circle cx="50" cy="50" r={r} fill="none" stroke={isLow ? "#1F2937" : "#F1F5F9"} strokeWidth="8" />
            <motion.circle initial={{ strokeDashoffset: circ }} animate={{ strokeDashoffset: circ - prog }} transition={{ duration: 1 }} cx="50" cy="50" r={r} fill="none" stroke={color} strokeWidth="8" strokeLinecap="round" strokeDasharray={circ} />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center"><span className={`font-mono text-[20px] font-extrabold ${isLow ? 'text-white' : 'text-[#0F172A]'}`}>{score}</span></div>
        </div>
        <div className={`font-mono text-[11px] leading-[1.4] ${isLow ? 'text-[#CBD5E1]' : 'text-[#475569]'}`}>Avg { (corridors.reduce((s,c)=>s+c.windKnots,0)/Math.max(1,corridors.length)).toFixed(0)}kt · { (corridors.reduce((s,c)=>s+c.waveHeightM,0)/Math.max(1,corridors.length)).toFixed(1)}m · Secure window monitoring</div>
      </div>
    </div>
  );
}

function NationalTreasury({ isLow, totalReserve }: { isLow: boolean; totalReserve: number }) {
  const vslToUsd = 12.4; const exportValue = totalReserve * vslToUsd;
  return (
    <div className={`rounded-[18px] border p-5 h-full relative overflow-hidden ${isLow ? 'bg-[#111827] border-[#374151]' : 'bg-[#0F1F3D] border-[#0F1F3D] text-white'}`}>
      <div className="font-mono text-[10px] tracking-[0.14em] uppercase font-extrabold opacity-70">💰 Treasury · VSL Market</div>
      <div className="mt-3 font-mono text-[26px] font-extrabold tracking-tight">${(exportValue/1000).toFixed(1)}k <span className="text-[13px] opacity-60">USD</span></div>
      <div className="font-mono text-[11px] opacity-70 mt-1">{totalReserve.toFixed(0)} VSL × ${vslToUsd} · Verified</div>
      <div className="mt-4 grid grid-cols-3 gap-2">
        {[{k:'24h Vol',v:'+8.2%'},{k:'Export',v:'12.4t'},{k:'Vault',v:'Vespera'}].map(x=>(
          <div key={x.k} className="rounded-[10px] bg-white/10 border border-white/10 p-2 text-center"><div className="font-mono text-[9px] uppercase opacity-60 font-bold">{x.k}</div><div className="font-mono text-[11px] font-bold mt-0.5">{x.v}</div></div>
        ))}
      </div>
    </div>
  );
}

function SupplyInventory({ isLow }: { isLow: boolean }) {
  const items = [
    { label: 'Fresh Water', val: 78, color: '#0EA5E9' },
    { label: 'Medical Kits', val: 92, color: '#22C55E' },
    { label: 'Solar Batteries', val: 45, color: '#F59E0B' },
    { label: 'Rice Stock', val: 64, color: '#8B5CF6' },
  ];
  return (
    <div className={`rounded-[18px] border p-5 h-full ${isLow ? 'bg-[#111827] border-[#374151]' : 'bg-white border-[#E2E6EE] shadow-sm'}`}>
      <div className={`font-mono text-[10px] tracking-[0.12em] uppercase font-extrabold ${isLow ? 'text-white' : 'text-[#0F172A]'}`}>Emergency Supply — Inventory</div>
      <div className="mt-4 space-y-3">
        {items.map(it=>(
          <div key={it.label} className="space-y-1.5">
            <div className="flex justify-between font-mono text-[11px]"><span className={`font-bold ${isLow ? 'text-[#CBD5E1]' : 'text-[#334155]'}`}>{it.label}</span><span className={`font-bold tabular-nums ${isLow ? 'text-white' : 'text-[#0F172A]'}`}>{it.val}%</span></div>
            <div className={`w-full h-2 rounded-full overflow-hidden p-0.5 ${isLow ? 'bg-[#0B1120]' : 'bg-[#F1F5F9]'}`}><motion.div initial={{ width: 0 }} animate={{ width: `${it.val}%` }} transition={{ duration: 1 }} className="h-full rounded-full" style={{ background: it.color }} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}

function WeatherTimeline({ isLow, corridors }: { isLow: boolean; corridors: Corridor[] }) {
  const hours = Array.from({ length: 10 }, (_, i) => {
    const h = new Date(); h.setHours(h.getHours()+i*2);
    return { time: h.toLocaleTimeString([], { hour: '2-digit' }), wind: 10 + Math.sin(i)*8 + Math.random()*6, risk: i<3 ? 'SAFE' : i<6 ? 'CAUTION' : 'LOCKED' };
  });
  return (
    <div className={`rounded-[18px] border p-5 h-full ${isLow ? 'bg-[#111827] border-[#374151]' : 'bg-white border-[#E2E6EE] shadow-sm'}`}>
      <div className={`font-mono text-[10px] tracking-[0.12em] uppercase font-extrabold ${isLow ? 'text-white' : 'text-[#0F172A]'}`}>🕒 24h Monsoon Forecast</div>
      <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
        {hours.map((h,i)=>(
          <div key={i} className={`shrink-0 w-[68px] rounded-[12px] border p-2.5 text-center ${h.risk==='SAFE' ? (isLow ? 'bg-[#1E3A8A]/30 border-[#1E40AF] text-[#93C5FD]' : 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8]') : h.risk==='CAUTION' ? (isLow ? 'bg-[#78350F]/30 border-[#92400E] text-[#FCD34D]' : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]') : (isLow ? 'bg-[#7F1D1D]/30 border-[#991B1B] text-[#FCA5A5]' : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]')}`}>
            <div className="font-mono text-[10px] font-bold">{h.time}</div>
            <div className="font-mono text-[11px] font-extrabold mt-1">{h.wind.toFixed(0)}kt</div>
            <div className="font-mono text-[8px] mt-1 px-1.5 py-0.5 rounded-full bg-white/70 border font-bold">{h.risk}</div>
          </div>
        ))}
      </div>
    </div>
  );
}

export default function OverviewPage() {
  const { islands, activeIslandId } = useInfra();
  const [corridors, setCorridors] = useState<Corridor[]>([]);
  const [uniqueCorridors, setUniqueCorridors] = useState<Corridor[]>([]);
  const [selectedIsland, setSelectedIsland] = useState<string>(activeIslandId);
  const [ledgerStats, setLedgerStats] = useState<any>(null);
  const [dispatches, setDispatches] = useState<Dispatch[]>([]);
  const { powerMode: ctxPower } = useInfra();
  const isLow = ctxPower === 'Solar Low-Power';

  useEffect(() => { setSelectedIsland(activeIslandId); }, [activeIslandId]);
  const load = async () => {
    try {
      const [corData, ledgerData, dispData] = await Promise.all([
        Api.corridors().catch(async () => {
          const cached = await getCachedCorridors();
          if (cached.length > 0) return { corridors: cached, uniqueCorridors: cached };
          return { corridors: FALLBACK_CORRIDORS, uniqueCorridors: FALLBACK_CORRIDORS, count: FALLBACK_CORRIDORS.length };
        }),
        Api.ledger().catch(() => ({ stats: { transactionCount: 24, totalReserveVSL: 97400, avgPayloadBytes: 618 }, entries: [] })),
        Api.dispatches().catch(() => ({ dispatches: [] })),
      ]);
      const corrs = corData.corridors?.length ? corData.corridors : FALLBACK_CORRIDORS;
      const uniq = (corData as any).uniqueCorridors?.length ? (corData as any).uniqueCorridors : FALLBACK_CORRIDORS;
      setCorridors(corrs); setUniqueCorridors(uniq); setLedgerStats(ledgerData.stats); setDispatches(dispData.dispatches || []);
      if (corrs.length) await cacheCorridors(corrs);
    } catch { setCorridors(FALLBACK_CORRIDORS); setUniqueCorridors(FALLBACK_CORRIDORS); }
  };
  useEffect(() => { load(); }, []);
  useEffect(() => { const h = () => load(); window.addEventListener('vespera-sync-completed', h); return () => window.removeEventListener('vespera-sync-completed', h); }, []);

  const totalReserve = islands.reduce((s, i) => s + i.saltInventoryVSL, 0);
  const safeCount = uniqueCorridors.filter(c => c.risk==='SAFE').length;
  const cautionCount = uniqueCorridors.filter(c => c.risk==='CAUTION').length;
  const lockedCount = uniqueCorridors.filter(c => c.risk==='LOCKED').length;
  const inTransit = dispatches.filter(d => d.status==='in_transit').length;

  return (
    <div className="space-y-4 max-w-[1600px] mx-auto">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="flex items-center gap-3">
            <h1 className={`font-sans text-[28px] md:text-[34px] font-extrabold tracking-[-0.04em] leading-[0.95] ${isLow ? 'text-white' : 'text-[#0F172A]'}`}>National Command Overview</h1>
            <span className="w-2.5 h-2.5 rounded-full bg-[#2563EB] shadow-[0_0_12px_rgba(37,99,235,0.6)] animate-pulse-soft" />
          </div>
          <p className={`font-mono text-[11px] mt-2 flex flex-wrap gap-2 ${isLow ? 'text-[#CBD5E1]' : 'text-[#475569]'}`}>
            <span className={`px-2.5 py-1 rounded-full border font-bold ${isLow ? 'bg-[#111827] border-[#374151] text-[#E2E8F0]' : 'bg-white border-[#E2E6EE] text-[#0F172A] shadow-sm'}`}>Republic of Vespera · 6 Islands · 3 Timezones</span>
            <span className="px-2.5 py-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#1D4ED8] font-bold">SHA-256 Verified · Live</span>
          </p>
        </div>
      </div>

      <EmergencyTicker corridors={uniqueCorridors} isLow={isLow} />

      {/* KPI — equal height, no gap */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 auto-rows-fr">
        <StatCard delay={0.05} label="Salt Reserve" value={`${totalReserve.toFixed(0)} VSL`} sub={`${ledgerStats?.transactionCount||24} entries · SHA-256`} mono accent="cobalt" />
        <StatCard delay={0.1} label="Safe Corridors" value={`${safeCount}/${uniqueCorridors.length}`} sub={`${cautionCount} caution · ${lockedCount} locked`} accent={lockedCount>0?'crimson':'cobalt'} />
        <StatCard delay={0.15} label="Vessels Transit" value={`${inTransit}`} sub={`${dispatches.length} total · ETA live`} accent="navy" />
        <StatCard delay={0.2} label="Sync Health" value={`${'<2KB'} avg`} sub={`IndexedDB · ${islands.filter(i=>i.batteryPercent>60).length} stable`} mono accent="cobalt" />
      </div>

      {/* Map + Right — equal height, fills */}
      <div className="grid grid-cols-12 gap-4 auto-rows-fr">
        <div className="col-span-12 xl:col-span-8 flex flex-col">
          <div className="flex-1 min-h-[520px]"><ArchipelagoMap islands={islands} corridors={corridors} onSelectIsland={setSelectedIsland} selectedIslandId={selectedIsland} powerMode={ctxPower}/></div>
        </div>
        <div className="col-span-12 xl:col-span-4 grid grid-rows-3 gap-4 auto-rows-fr">
          <MonsoonSeverityGauge corridors={uniqueCorridors} isLow={isLow} />
          <PowerGridStatus islands={islands} isLow={isLow} />
          <NationalTreasury isLow={isLow} totalReserve={totalReserve} />
        </div>
      </div>

      {/* Middle — 3 equal columns, fills empty space */}
      <div className="grid grid-cols-12 gap-4 auto-rows-fr">
        <div className="col-span-12 md:col-span-4 h-full"><SaltGradeAnalytics islands={islands} isLow={isLow} /></div>
        <div className="col-span-12 md:col-span-4 h-full"><SupplyInventory isLow={isLow} /></div>
        <div className="col-span-12 md:col-span-4 h-full"><FleetLiveTracker dispatches={dispatches} isLow={isLow} /></div>
      </div>

      {/* Production + Radar + Tide + Economic Pulse — balanced, no empty white gap */}
      <div className="grid grid-cols-12 gap-5 items-stretch">
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-5">
          <div className="min-h-[380px]"><ProductionTrend isLow={isLow} islands={islands} /></div>
          <div className="min-h-[190px]"><EconomicPulse isLow={isLow} totalReserve={totalReserve} /></div>
        </div>
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-5">
          <div className="min-h-[280px]"><MonsoonRadar isLow={isLow} /></div>
          <div className="flex-1 min-h-[300px]"><TideSolarForecast isLow={isLow} /></div>
        </div>
      </div>

      {/* Bottom — risk + telemetry — equal height */}
      <div className="grid grid-cols-12 gap-4 auto-rows-fr">
        <div className={`col-span-12 lg:col-span-8 rounded-[20px] border overflow-hidden flex flex-col ${isLow ? 'bg-[#111827] border-[#374151]' : 'bg-white border-[#E2E6EE] shadow-sm'}`}>
          <div className={`px-5 py-4 border-b flex items-center justify-between shrink-0 ${isLow ? 'bg-[#0B1120] border-[#1F2937]' : 'bg-[#F8FAFC] border-[#E2E6EE]/60'}`}>
            <span className={`font-mono text-[11px] tracking-[0.12em] uppercase font-extrabold ${isLow ? 'text-white' : 'text-[#0F172A]'}`}>Monsoon Corridor Risk Matrix</span>
            <span className={`font-mono text-[10px] px-2.5 py-1 rounded-full border font-bold ${isLow ? 'bg-[#0B1120] border-[#374151] text-[#9CA3B8]' : 'bg-white border-[#E2E6EE] text-[#475569]'}`}>{uniqueCorridors.length} corridors</span>
          </div>
          <div className="flex-1 overflow-auto max-h-[360px]">
            <table className="w-full text-left">
              <thead className={`font-mono text-[10px] uppercase tracking-[0.12em] font-extrabold sticky top-0 z-10 backdrop-blur-md ${isLow ? 'bg-[#111827] text-[#9CA3B8]' : 'bg-[#F8FAFC]/90 text-[#475569]'}`}>
                <tr><th className="px-5 py-3 text-left">Corridor</th><th className="px-3 py-3">Wind</th><th className="px-3 py-3">Wave</th><th className="px-3 py-3">Rain</th><th className="px-3 py-3">Status</th></tr>
              </thead>
              <tbody className={`font-mono text-[11px] ${isLow ? 'text-[#CBD5E1]' : 'text-[#0F172A]'}`}>
                {uniqueCorridors.map(c => (
                  <tr key={c.id} className={`border-t ${isLow ? 'border-[#1F2937] hover:bg-[#0B1120]' : 'border-[#E2E6EE]/60 hover:bg-[#F8FAFC]'}`}>
                    <td className="px-5 py-3"><div className="font-bold">{c.originIslandId} → {c.destinationIslandId}</div><div className={`text-[10px] ${isLow ? 'text-[#9CA3B8]' : 'text-[#64748B]'}`}>{c.distanceNm} NM</div></td>
                    <td className="px-3 py-3 font-bold">{c.windKnots} kt</td>
                    <td className="px-3 py-3">{c.waveHeightM} m</td>
                    <td className="px-3 py-3">{c.rainfallMmHr} mm/h</td>
                    <td className="px-3 py-3"><StatusBadge status={c.risk}/></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="col-span-12 lg:col-span-4 flex flex-col gap-4">
          <div className={`rounded-[20px] border overflow-hidden flex-1 flex flex-col ${isLow ? 'bg-[#111827] border-[#374151]' : 'bg-white border-[#E2E6EE] shadow-sm'}`}>
            <div className={`px-5 py-4 border-b shrink-0 ${isLow ? 'bg-[#0B1120] border-[#1F2937]' : 'bg-[#F8FAFC] border-[#E2E6EE]/60'}`}>
              <div className={`font-mono text-[11px] tracking-[0.12em] uppercase font-extrabold ${isLow ? 'text-white' : 'text-[#0F172A]'}`}>Island Telemetry</div>
            </div>
            <div className={`divide-y flex-1 overflow-auto ${isLow ? 'divide-[#1F2937]' : 'divide-[#E2E6EE]/60'}`}>
              {islands.map(is => (
                <div key={is.id} className={`px-5 py-3 flex items-center justify-between ${isLow ? 'hover:bg-[#0B1120]' : 'hover:bg-[#F8FAFC]'}`}>
                  <div className="min-w-0"><div className={`font-sans text-[12px] font-extrabold truncate ${isLow ? 'text-white' : 'text-[#0F172A]'}`}>{is.name}</div><div className={`font-mono text-[10px] ${isLow ? 'text-[#9CA3B8]' : 'text-[#475569]'}`}>{is.timezone} · {is.batteryPercent}% · {is.saltInventoryVSL.toFixed(0)} VSL</div></div>
                  <div className={`w-2 h-2 rounded-full ${is.batteryPercent>60 ? 'bg-[#22C55E]' : is.batteryPercent>35 ? 'bg-[#F59E0B]' : 'bg-[#EF4444]'} shadow-[0_0_8px_currentColor] shrink-0`} />
                </div>
              ))}
            </div>
          </div>
          <WeatherTimeline isLow={isLow} corridors={uniqueCorridors} />
        </div>
      </div>
    </div>
  );
}
