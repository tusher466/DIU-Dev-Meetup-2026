import React from 'react';
import { LayoutDashboard, Coins, Ship, Radio, FileText } from 'lucide-react';
import { motion } from 'framer-motion';

interface Props {
  active: string;
  onNavigate: (p: string) => void;
  powerMode: string;
}

const items = [
  { id: 'overview', label: 'Command Overview', icon: LayoutDashboard, path: '/' },
  { id: 'ledger', label: 'Salt Ledger', icon: Coins, path: '/ledger' },
  { id: 'dispatch', label: 'Monsoon Dispatch', icon: Ship, path: '/dispatch' },
  { id: 'sync', label: 'Sync Lab', icon: Radio, path: '/sync-lab' },
  { id: 'architecture', label: 'Technical Brief', icon: FileText, path: '/architecture' },
];

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
};
const itemAnim = {
  hidden: { opacity: 0, x: -8 },
  show: { opacity: 1, x: 0, transition: { duration: 0.35, ease: [0.16,1,0.3,1] as any } },
};

export default function Sidebar({ active, onNavigate, powerMode }: Props) {
  const isLow = powerMode === 'Solar Low-Power';
  return (
    <div className={`flex flex-col w-full h-full border-r ${isLow ? 'bg-[#0B1120] border-[#1F2937] text-[#E2E8F0]' : 'bg-white border-[#E2E6EE] shadow-[1px_0_0_0_rgba(226,230,238,1)]'}`}>
      <div className={`px-5 py-5 border-b flex items-center gap-3 shrink-0 ${isLow ? 'border-[#1F2937] bg-[#0B1120]' : 'border-[#E2E6EE] bg-white'}`}>
        <div className="w-[44px] h-[44px] rounded-[12px] bg-[#0F1F3D] flex items-center justify-center text-white font-bold text-[13px] tracking-widest shadow-[0_2px_8px_rgba(15,31,61,0.18)] shrink-0">VS</div>
        <div className="min-w-0">
          <div className={`font-sans font-bold text-[13px] tracking-[0.08em] uppercase leading-none truncate ${isLow ? 'text-[#E2E8F0]' : 'text-[#0F172A]'}`}>Vespera Grid</div>
          <div className="font-mono text-[10px] text-[#334155] mt-1 flex items-center gap-1.5 font-bold"><span className="w-1 h-1 rounded-full bg-[#2563EB]" /> NATIONAL OS v1.0</div>
        </div>
      </div>

      <motion.nav variants={container} initial="hidden" animate="show" className="p-3.5 flex-1 space-y-1 overflow-y-auto">
        {items.map(it => {
          const Icon = it.icon;
          const isActive = active === it.id;
          return (
            <motion.button
              key={it.id}
              variants={itemAnim}
              onClick={() => onNavigate(it.path)}
              whileHover={isLow ? {} : { x: 2 }}
              whileTap={isLow ? {} : { scale: 0.985 }}
              className={`group w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[12px] text-[13px] font-semibold text-left relative border transition-all duration-200 ${
                isActive
                  ? isLow
                    ? 'bg-[#111827] text-[#60A5FA] border-[#1E3A8A] shadow-[0_0_12px_rgba(96,165,250,0.15)]'
                    : 'bg-[#EFF6FF] text-[#1E40AF] border-[#BFDBFE] shadow-[0_1px_3px_rgba(37,99,235,0.12)]'
                  : isLow
                    ? 'text-[#94A3B8] border-transparent hover:text-[#E2E8F0] hover:bg-[#111827] hover:border-[#1F2937]'
                    : 'text-[#334155] border-transparent hover:text-[#0F172A] hover:bg-[#F8FAFC] hover:border-[#E2E6EE] hover:shadow-sm'
              }`}
            >
              {isActive && !isLow && <div className="absolute left-0 top-1/2 -translate-y-1/2 w-[3px] h-[18px] rounded-full bg-[#1D4ED8]" />}
              <div className={`p-1.5 rounded-[8px] shrink-0 ${isActive ? (isLow ? 'bg-[#0B1120]' : 'bg-white border border-[#BFDBFE] shadow-sm') : 'bg-[#F1F5F9] group-hover:bg-white group-hover:border group-hover:border-[#E2E6EE]'}`}>
                <Icon size={16} strokeWidth={isActive ? 2.3 : 2} className={isActive ? 'text-[#1D4ED8]' : 'text-[#475569] group-hover:text-[#0F172A]'} />
              </div>
              <span className="truncate tracking-[-0.01em]">{it.label}</span>
              {isActive && <span className="ml-auto w-1.5 h-1.5 rounded-full bg-[#1D4ED8] shadow-[0_0_6px_rgba(37,99,235,0.5)] shrink-0" />}
            </motion.button>
          );
        })}
      </motion.nav>

      <div className={`p-4 border-t mt-auto shrink-0 ${isLow ? 'border-[#1F2937] bg-[#0B1120]' : 'border-[#E2E6EE] bg-[#F8FAFC]'}`}>
        <div className={`rounded-[14px] border p-3.5 ${isLow ? 'bg-[#111827] border-[#1F2937]' : 'bg-white border-[#E2E6EE] shadow-[0_1px_3px_rgba(15,31,61,0.06)]'}`}>
          <div className="font-mono text-[10px] tracking-[0.12em] text-[#334155] uppercase font-bold flex items-center gap-1.5">
            <span className="w-1 h-1 rounded-full bg-[#0F1F3D]"></span> Republic of Vespera
          </div>
          <div className="font-sans text-[11px] mt-2 text-[#0F172A] leading-[1.5] font-medium">6 Islands · 3 Timezones<br/>Monsoon 6 Months · Salt-Backed VSL</div>
          <div className="mt-3 flex gap-1.5 items-center">
            <span className="w-2 h-2 rounded-full bg-[#2563EB] border border-white shadow-sm" />
            <span className="w-2 h-2 rounded-full bg-[#D97706] border border-white shadow-sm" />
            <span className="w-2 h-2 rounded-full bg-[#DC2626] border border-white shadow-sm" />
            <span className="ml-auto font-mono text-[9px] text-[#64748B] font-bold">HIGH CONTRAST • NO OVERLAP</span>
          </div>
        </div>
      </div>
    </div>
  );
}
