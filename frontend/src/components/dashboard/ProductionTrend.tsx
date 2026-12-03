import React, { useMemo } from 'react';
import { motion } from 'framer-motion';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, BarChart, Bar, Cell } from 'recharts';
import { FALLBACK_ISLANDS } from '../../lib/fallbackData';

interface Props { isLow: boolean; islands: any[] }

export function ProductionTrend({ isLow, islands }: Props) {
  const safeIslands = islands && islands.length >= 2 ? islands : FALLBACK_ISLANDS;
  
  const data = useMemo(() => {
    const days = ['Mon','Tue','Wed','Thu','Fri','Sat','Sun'];
    return days.map((d, i) => ({
      day: d,
      gradeA: 420 + Math.sin(i)*90 + Math.random()*50,
      gradeB: 280 + Math.cos(i)*60 + Math.random()*35,
      raw: 150 + Math.sin(i*1.5)*30 + Math.random()*20,
    }));
  }, []);

  const batteryData = useMemo(() => safeIslands.slice(0,4).map(is => ({
    name: is.name.split(' ')[0],
    battery: is.batteryPercent,
    reserve: is.saltInventoryVSL,
    wind: is.weather.windKnots,
  })), [safeIslands]);

  const totalWeek = data.reduce((s,d)=>s+d.gradeA+d.gradeB+d.raw,0);

  return (
    <div className="grid lg:grid-cols-2 gap-5 items-stretch">
      {/* 7-day harvest - fixed height, perfectly aligned */}
      <div className={`rounded-[20px] border p-5 flex flex-col h-[380px] ${isLow ? 'bg-[#111827] border-[#374151]' : 'bg-white border-[#E2E6EE] shadow-[0_8px_32px_rgba(15,31,61,0.06)]'}`}>
        <div className="flex items-center justify-between shrink-0 h-[36px]">
          <div className={`font-mono text-[11px] font-extrabold tracking-[0.12em] uppercase flex items-center gap-2 ${isLow ? 'text-white' : 'text-[#0F172A]'}`}>
            <span className="w-2 h-2 rounded-full bg-[#1D4ED8] animate-pulse-soft" /> 7-Day Harvest
          </div>
          <span className={`font-mono text-[10px] px-2.5 py-1 rounded-full border font-bold shrink-0 ${isLow ? 'bg-[#0B1120] border-[#374151] text-[#86EFAC]' : 'bg-[#F0FDF4] border-[#BBF7D0] text-[#166534]'}`}>+12.4% · {totalWeek.toFixed(0)} kg</span>
        </div>
        <div className="flex-1 mt-3 min-h-0">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={data}>
              <XAxis dataKey="day" tick={{ fontSize: 10, fill: isLow ? '#9CA3B8' : '#64748B', fontWeight: 700 }} axisLine={false} tickLine={false} />
              <YAxis tick={{ fontSize: 10, fill: isLow ? '#9CA3B8' : '#64748B' }} axisLine={false} tickLine={false} width={30} />
              <Tooltip contentStyle={{ background: isLow ? '#111827' : 'white', border: `1px solid ${isLow ? '#374151' : '#E2E6EE'}`, borderRadius: 12, fontSize: 11, fontFamily: 'JetBrains Mono' }} />
              <Area type="monotone" dataKey="gradeA" stackId="1" stroke="#1D4ED8" fill="#1D4ED8" fillOpacity={isLow ? 0.3 : 0.15} strokeWidth={2.5} dot={false} />
              <Area type="monotone" dataKey="gradeB" stackId="1" stroke="#D97706" fill="#D97706" fillOpacity={0.12} strokeWidth={2} dot={false} />
              <Area type="monotone" dataKey="raw" stackId="1" stroke="#64748B" fill="#64748B" fillOpacity={0.08} strokeWidth={1.5} dot={false} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-3 grid grid-cols-3 gap-2 shrink-0 h-[56px] content-center">
          {[
            { label: 'Grade-A 1.0×', color: '#1D4ED8', bg: isLow ? 'bg-[#1E3A8A]/30 border-[#1E40AF] text-[#93C5FD]' : 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8]' },
            { label: 'Grade-B 0.75×', color: '#D97706', bg: isLow ? 'bg-[#78350F]/30 border-[#92400E] text-[#FCD34D]' : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]' },
            { label: 'Raw 0.5×', color: '#64748B', bg: isLow ? 'bg-[#1F2937] border-[#374151] text-[#9CA3B8]' : 'bg-[#F8FAFC] border-[#E2E6EE] text-[#475569]' },
          ].map(b=>(
            <span key={b.label} className={`flex items-center justify-center gap-1.5 px-2 py-1 rounded-full border text-[10px] font-bold h-[28px] ${b.bg}`}><span className="w-2 h-2 rounded-full" style={{ background: b.color }} /> {b.label}</span>
          ))}
        </div>
      </div>

      {/* Battery vs Reserve — fixed height IDENTICAL to left */}
      <div className={`rounded-[20px] border p-5 flex flex-col h-[380px] ${isLow ? 'bg-[#111827] border-[#374151]' : 'bg-white border-[#E2E6EE] shadow-[0_8px_32px_rgba(15,31,61,0.06)]'}`}>
        <div className="flex items-center justify-between shrink-0 h-[36px]">
          <div className={`font-mono text-[11px] font-extrabold tracking-[0.12em] uppercase flex items-center gap-2 ${isLow ? 'text-white' : 'text-[#0F172A]'}`}><span className="w-2 h-2 rounded-full bg-[#22C55E] animate-pulse-soft" /> Battery vs Salt Stock</div>
          <span className={`font-mono text-[10px] px-2 py-1 rounded-full border font-bold shrink-0 ${isLow ? 'bg-[#0B1120] border-[#374151] text-[#9CA3B8]' : 'bg-[#F8FAFC] border-[#E2E6EE] text-[#475569]'}`}>Live · {safeIslands.length} nodes</span>
        </div>
        <div className="flex-1 mt-3 min-h-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={batteryData} barCategoryGap="20%">
              <XAxis dataKey="name" tick={{ fontSize: 10, fill: isLow ? '#9CA3B8' : '#475569', fontWeight: 700 }} axisLine={false} tickLine={false} />
              <YAxis hide domain={[0,100]} />
              <Tooltip cursor={{ fill: isLow ? '#1F2937' : '#F8FAFC' }} contentStyle={{ background: isLow ? '#111827' : 'white', border: `1px solid ${isLow ? '#374151' : '#E2E6EE'}`, borderRadius: 12, fontSize: 11 }} />
              <Bar dataKey="battery" radius={[10,10,0,0]}>
                {batteryData.map((d, i) => (
                  <Cell key={i} fill={d.battery>60 ? '#2563EB' : d.battery>35 ? '#D97706' : '#DC2626'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-2 shrink-0 h-[56px]">
          {batteryData.slice(0,2).map(b=>(
            <div key={b.name} className={`rounded-[12px] border p-2.5 flex items-center justify-between h-full ${isLow ? 'bg-[#0B1120] border-[#1F2937]' : 'bg-[#F8FAFC] border-[#E2E6EE]'}`}>
              <span className={`font-mono text-[10px] font-bold ${isLow ? 'text-[#CBD5E1]' : 'text-[#334155]'}`}>{b.name}</span>
              <span className={`font-mono text-[11px] font-extrabold px-2 py-0.5 rounded-full border ${b.battery>60 ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]' : 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'}`}>{b.battery}% · {b.wind}kt</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function TideSolarForecast({ isLow }: { isLow: boolean }) {
  const tideData = [
    { time: '00:00', tide: 1.2, solar: 0 },
    { time: '04:00', tide: 0.4, solar: 0 },
    { time: '08:00', tide: 1.8, solar: 2.1 },
    { time: '12:00', tide: 0.9, solar: 4.8 },
    { time: '16:00', tide: 1.6, solar: 2.4 },
    { time: '20:00', tide: 0.5, solar: 0.2 },
  ];
  return (
    <div className={`rounded-[20px] border p-5 flex flex-col h-[340px] ${isLow ? 'bg-[#111827] border-[#374151]' : 'bg-gradient-to-br from-[#FFFBEB] to-[#FFF7ED] border-[#FDE68A] shadow-[0_8px_32px_rgba(180,83,9,0.08)]'}`}>
      <div className="flex items-center justify-between shrink-0 h-[32px]">
        <div className={`font-mono text-[11px] font-extrabold uppercase tracking-[0.12em] flex items-center gap-2 ${isLow ? 'text-[#FCD34D]' : 'text-[#92400E]'}`}>🌊 Tide & Solar — Evaporation Window</div>
        <span className={`font-mono text-[10px] px-2.5 py-1 rounded-full border font-bold shrink-0 ${isLow ? 'bg-[#78350F] text-[#FCD34D] border-[#92400E]' : 'bg-white text-[#92400E] border-[#FDE68A] shadow-sm'}`}>Optimal 10-14</span>
      </div>
      <div className="flex-1 mt-3 min-h-0">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={tideData}>
            <XAxis dataKey="time" tick={{ fontSize: 9, fill: isLow ? '#9CA3B8' : '#92400E', fontWeight: 700 }} axisLine={false} tickLine={false} />
            <YAxis hide />
            <Tooltip contentStyle={{ background: isLow ? '#111827' : 'white', borderRadius: 12, fontSize: 10 }} />
            <Area type="monotone" dataKey="tide" stroke="#0EA5E9" fill="#0EA5E9" fillOpacity={0.18} strokeWidth={2.5} dot={false} />
            <Area type="monotone" dataKey="solar" stroke="#F59E0B" fill="#F59E0B" fillOpacity={0.25} strokeWidth={2.5} dot={false} />
          </AreaChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-3 grid grid-cols-3 gap-2 shrink-0 h-[52px]">
        <div className={`rounded-[10px] border p-2 text-center flex flex-col justify-center ${isLow ? 'bg-[#0B1120] border-[#1F2937] text-[#FCD34D]' : 'bg-white/70 border-[#FDE68A]/50 text-[#92400E]'}`}><div className="font-mono text-[9px] font-bold uppercase">High Tide 08:00</div><div className="font-mono text-[11px] font-extrabold">1.8m</div></div>
        <div className={`rounded-[10px] border p-2 text-center flex flex-col justify-center ${isLow ? 'bg-[#0B1120] border-[#1F2937] text-[#9CA3B8]' : 'bg-white/70 border-[#FDE68A]/50 text-[#475569]'}`}><div className="font-mono text-[9px] font-bold uppercase">Low 04:00</div><div className="font-mono text-[11px] font-extrabold">0.4m</div></div>
        <div className={`rounded-[10px] border p-2 text-center flex flex-col justify-center ${isLow ? 'bg-[#78350F]/30 border-[#92400E] text-[#FDE68A]' : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'}`}><div className="font-mono text-[9px] font-bold uppercase">Solar Peak</div><div className="font-mono text-[11px] font-extrabold">4.8 kWh</div></div>
      </div>
    </div>
  );
}

export function EconomicPulse({ isLow, totalReserve }: { isLow: boolean; totalReserve: number }) {
  const metrics = [
    { label: 'Salt Export (t)', value: '47.2', change: '+5.3%', color: '#2563EB' },
    { label: 'Fish Catch (kg)', value: '12.4k', change: '+2.1%', color: '#0EA5E9' },
    { label: 'Tourist Arrivals', value: '1,240', change: '-1.2%', color: '#8B5CF6' },
    { label: 'Solar Gen (MWh)', value: '86.4', change: '+14.7%', color: '#F59E0B' },
  ];
  return (
    <div className={`rounded-[20px] border p-5 h-[180px] flex flex-col ${isLow ? 'bg-[#111827] border-[#374151]' : 'bg-white border-[#E2E6EE] shadow-sm'}`}>
      <div className={`font-mono text-[11px] font-extrabold uppercase tracking-[0.12em] shrink-0 h-[20px] ${isLow ? 'text-white' : 'text-[#0F172A]'}`}>📊 National Economic Pulse — Live</div>
      <div className="mt-4 grid grid-cols-2 md:grid-cols-4 gap-3 flex-1">
        {metrics.map(m=>(
          <div key={m.label} className={`rounded-[14px] border p-3 flex flex-col justify-between h-[92px] ${isLow ? 'bg-[#0B1120] border-[#1F2937]' : 'bg-[#F8FAFC] border-[#E2E6EE]'}`}>
            <div className={`font-mono text-[9px] uppercase font-bold ${isLow ? 'text-[#9CA3B8]' : 'text-[#64748B]'}`}>{m.label}</div>
            <div className="flex items-baseline gap-2 mt-1">
              <span className={`font-mono text-[18px] font-extrabold ${isLow ? 'text-white' : 'text-[#0F172A]'}`}>{m.value}</span>
              <span className={`font-mono text-[10px] px-1.5 py-0.5 rounded-full font-bold ${m.change.startsWith('+') ? 'bg-[#F0FDF4] text-[#166534] border border-[#BBF7D0]' : 'bg-[#FEF2F2] text-[#B91C1C] border border-[#FECACA]'}`}>{m.change}</span>
            </div>
            <div className="mt-2 h-1 rounded-full bg-[#F1F5F9] overflow-hidden"><div className="h-full rounded-full" style={{ width: '70%', background: m.color }} /></div>
          </div>
        ))}
      </div>
    </div>
  );
}
