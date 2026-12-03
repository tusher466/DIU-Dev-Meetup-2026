import React, { useEffect, useState } from 'react';
import { liveTimes } from '../../lib/timezone';
import { useInfra } from '../../context/InfraContext';
import { motion } from 'framer-motion';

export default function TopBar() {
  const [times, setTimes] = useState(liveTimes());
  const { islands, powerMode } = useInfra();
  const isLow = powerMode === 'Solar Low-Power';

  useEffect(() => {
    const id = setInterval(() => setTimes(liveTimes()), 1000);
    return () => clearInterval(id);
  }, []);

  return (
    <div className={`h-[52px] flex items-center px-5 gap-6 overflow-x-auto shrink-0 relative border-b ${
      isLow ? 'bg-[#0B1120] border-[#1F2937] text-[#E2E8F0]' : 'bg-[#0F1F3D] border-[#1E293B] text-white shadow-[0_1px_0_0_rgba(255,255,255,0.08)]'
    }`}>
      {/* Solid background for high contrast — no transparency that reduces readability */}
      {!isLow && <div className="absolute inset-0 bg-[#0F1F3D] -z-10" />}

      <div className="flex items-center gap-3 shrink-0">
        <motion.div
          animate={isLow ? {} : { rotate: [0, 360] }}
          transition={{ duration: 20, repeat: Infinity, ease: "linear" }}
          className="w-2.5 h-2.5 rounded-full border-2 border-[#60A5FA]/60 flex items-center justify-center"
        >
          <div className="w-1 h-1 rounded-full bg-[#60A5FA]" />
        </motion.div>
        <div className="font-mono text-[11px] tracking-[0.14em] font-bold whitespace-nowrap text-white">VESPERA ARCHIPELAGO LIVE</div>
        <div className="hidden md:block h-4 w-px bg-white/15" />
      </div>

      <div className="flex items-center gap-2.5 font-mono text-[12px] tabular-nums shrink-0">
        {([
          { key: 'VWT', label: 'VWT', color: 'bg-[#60A5FA]', text: 'text-[#BFDBFE]' },
          { key: 'VCT', label: 'VCT', color: 'bg-[#93C5FD]', text: 'text-[#DBEAFE]' },
          { key: 'VET', label: 'VET', color: 'bg-[#BFDBFE]', text: 'text-white' },
        ] as const).map(tz => (
          <div
            key={tz.key}
            className={`flex items-center gap-2 px-3 py-1.5 rounded-full border backdrop-blur-sm shrink-0 ${
              isLow ? 'bg-[#111827] border-[#1F2937] text-[#E2E8F0]' : 'bg-white/[0.08] border-white/15 text-white shadow-[inset_0_1px_0_0_rgba(255,255,255,0.08)]'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${tz.color} ${isLow ? '' : 'shadow-[0_0_8px_rgba(147,197,253,0.6)]'}`}></span>
            <span className="font-bold tracking-wide text-[11px]">{tz.label}</span>
            <motion.span
              key={times[tz.key as keyof typeof times].time}
              initial={isLow ? {} : { opacity: 0.7 }}
              animate={{ opacity: 1 }}
              className="font-bold tracking-wider text-[12px] tabular-nums"
            >
              {times[tz.key as keyof typeof times].time}
            </motion.span>
            <span className="opacity-70 text-[10px] hidden lg:inline font-bold">UTC{tz.key==='VWT'?'-1':tz.key==='VCT'?'+0':'+1'}</span>
          </div>
        ))}
      </div>

      <div className="ml-auto flex items-center gap-3 shrink-0">
        <span className="font-mono text-[10px] tracking-[0.12em] font-bold opacity-80 hidden xl:flex items-center gap-2.5">
          <span className="w-px h-4 bg-white/15"></span>
          <span className="text-white">{islands.length ? `${islands.length} NODES ONLINE` : 'LINKING...'}</span>
        </span>
        <div className={`font-mono text-[10px] px-3 py-1.5 rounded-full border font-bold tracking-wide flex items-center gap-2 shrink-0 ${
          isLow ? 'bg-[#111827] border-[#1F2937] text-[#E2E8F0]' : 'bg-[#FEF3C7] text-[#92400E] border-[#FDE68A] shadow-[0_1px_3px_rgba(180,83,9,0.2)]'
        }`}>
          <span className="w-1.5 h-1.5 rounded-full bg-[#B45309] animate-pulse-soft" />
          MONSOON DAY {Math.floor((Date.now() - new Date(new Date().getFullYear(),3,1).getTime())/(1000*60*60*24))+1}/183
        </div>
      </div>
    </div>
  );
}
