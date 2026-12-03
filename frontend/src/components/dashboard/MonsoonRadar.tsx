import React from 'react';
import { motion } from 'framer-motion';

interface Props { isLow: boolean }

export default function MonsoonRadar({ isLow }: Props) {
  const storms = [
    { angle: 45, dist: 40, size: 14, intensity: 'high' },
    { angle: 120, dist: 60, size: 10, intensity: 'med' },
    { angle: 200, dist: 35, size: 18, intensity: 'high' },
    { angle: 290, dist: 55, size: 8, intensity: 'low' },
  ];
  return (
    <div className={`rounded-[20px] border p-5 relative overflow-hidden ${isLow ? 'bg-[#111827] border-[#374151]' : 'bg-[#0F172A] border-[#1E293B] text-white shadow-[0_8px_32px_rgba(0,0,0,0.2)]'}`}>
      <div className="flex items-center justify-between relative z-10">
        <div className="font-mono text-[11px] font-extrabold tracking-[0.12em] uppercase flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#22C55E] animate-pulse-soft shadow-[0_0_8px_rgba(34,197,94,0.6)]" /> Monsoon Radar — Live Doppler
        </div>
        <span className="font-mono text-[10px] px-2.5 py-1 rounded-full bg-white/10 border border-white/15 backdrop-blur-sm">Sweep 12s · Range 120 NM</span>
      </div>

      <div className="mt-5 relative w-full h-[220px] flex items-center justify-center">
        {/* Concentric rings */}
        <div className="absolute inset-0 flex items-center justify-center">
          {[1,2,3,4].map(i=>(
            <div key={i} className={`absolute rounded-full border ${isLow ? 'border-[#1F2937]' : 'border-white/10'}`} style={{ width: `${i*28}%`, height: `${i*28}%` }} />
          ))}
          <div className={`absolute w-[2px] h-[2px] rounded-full ${isLow ? 'bg-[#374151]' : 'bg-white/20'}`} style={{ width: 2, height: 2 }} />
        </div>

        {/* Sweep line */}
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 12, repeat: Infinity, ease: "linear" }}
          className="absolute w-[50%] h-[2px] origin-left left-1/2 top-1/2 -translate-y-1/2"
          style={{ background: `linear-gradient(90deg, transparent, ${isLow ? '#60A5FA' : '#22C55E'} 80%)`, boxShadow: `0 0 12px ${isLow ? '#60A5FA' : '#22C55E'}` }}
        />

        {/* Storm cells */}
        {storms.map((s, i) => {
          const rad = (s.angle * Math.PI) / 180;
          const x = Math.cos(rad) * s.dist;
          const y = Math.sin(rad) * s.dist;
          return (
            <motion.div
              key={i}
              initial={{ scale: 0, opacity: 0 }}
              animate={{ scale: [1,1.2,1], opacity: [0.8,1,0.8] }}
              transition={{ duration: 2 + i*0.3, repeat: Infinity, delay: i*0.4 }}
              className="absolute rounded-full"
              style={{
                left: `calc(50% + ${x}% - ${s.size/2}px)`,
                top: `calc(50% + ${y}% - ${s.size/2}px)`,
                width: s.size,
                height: s.size,
                background: s.intensity==='high' ? '#DC2626' : s.intensity==='med' ? '#D97706' : '#2563EB',
                boxShadow: `0 0 ${s.size}px ${s.intensity==='high' ? '#DC2626' : s.intensity==='med' ? '#D97706' : '#2563EB'}`,
              }}
            />
          );
        })}

        {/* Islands dots */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <div className="relative w-[70%] h-[70%]">
            {[
              { x: 20, y: 40, label: 'Solis' },
              { x: 45, y: 30, label: 'Koralia' },
              { x: 60, y: 45, label: 'Vespera' },
              { x: 75, y: 70, label: 'Brine' },
            ].map(p=>(
              <div key={p.label} className="absolute w-1.5 h-1.5 rounded-full bg-white border border-[#0F172A] shadow-sm" style={{ left: `${p.x}%`, top: `${p.y}%` }} title={p.label} />
            ))}
          </div>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 font-mono text-[10px] relative z-10">
        <div className={`rounded-[10px] p-2.5 border ${isLow ? 'bg-[#0B1120] border-[#1F2937] text-[#FCA5A5]' : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C]'}`}><b className="block">2 Active Squalls</b><span className="opacity-80">35-42kt · 3.8m</span></div>
        <div className={`rounded-[10px] p-2.5 border ${isLow ? 'bg-[#0B1120] border-[#1F2937] text-[#FCD34D]' : 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E]'}`}><b className="block">Wind Shear</b><span className="opacity-80">18kt avg · NW 315°</span></div>
        <div className={`rounded-[10px] p-2.5 border ${isLow ? 'bg-[#0B1120] border-[#1F2937] text-[#93C5FD]' : 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8]'}`}><b className="block">Visibility</b><span className="opacity-80">4.2 NM · Rain 12mm/h</span></div>
      </div>
    </div>
  );
}
