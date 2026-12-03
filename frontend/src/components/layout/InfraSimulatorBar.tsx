import React from 'react';
import { useInfra } from '../../context/InfraContext';
import { Wifi, WifiOff, Zap, Battery, RefreshCw, Radio } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function InfraSimulatorBar() {
  const {
    activeIslandId, setActiveIslandId, islands,
    networkMode, setNetworkMode,
    powerMode, setPowerMode,
    pendingCount, pendingBytes,
    syncNow, isSyncing,
  } = useInfra();

  const isLow = powerMode === 'Solar Low-Power';
  const canSync = networkMode !== 'Offline' && !isSyncing;

  const handleSync = async () => {
    if (!canSync) return;
    const res = await syncNow();
    // Visual feedback handled via custom event; if no pending, still refreshes
    if (res && (res as any).applied === 0 && pendingCount === 0) {
      // Trigger a global refresh even when queue empty — makes button feel functional
      window.dispatchEvent(new CustomEvent('vespera-sync-completed', { detail: { ...res, manualRefresh: true } }));
    }
  };

  return (
    <motion.div
      initial={isLow ? {} : { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.35 }}
      className={`border-b relative ${isLow ? 'bg-[#111827] border-[#1F2937]' : 'bg-white border-[#E2E6EE] shadow-[0_1px_0_0_rgba(255,255,255,0.8),0_2px_16px_rgba(15,31,61,0.04)]'}`}
    >
      <div className="px-4 md:px-5 py-3 flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-[#2563EB] shadow-[0_0_8px_rgba(37,99,235,0.4)] animate-pulse-soft" />
            <div className="font-mono text-[10px] font-extrabold tracking-[0.12em] text-[#0F172A] uppercase">Operator Simulator</div>
          </div>
          <div className="h-5 w-px bg-[#E2E6EE] hidden md:block" />
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <label className="font-mono text-[10px] font-bold text-[#334155] uppercase tracking-[0.08em] hidden md:block">Node</label>
          <div className="relative">
            <select
              value={activeIslandId}
              onChange={e => setActiveIslandId(e.target.value)}
              className={`font-mono text-[12px] pl-3 pr-9 py-2 rounded-[10px] border appearance-none cursor-pointer min-w-[220px] font-semibold shadow-[0_1px_2px_rgba(15,31,61,0.04)] transition-all focus:outline-none focus:ring-2 focus:ring-[#2563EB]/20 ${
                isLow ? 'bg-[#0B1120] border-[#374151] text-[#E2E8F0]' : 'bg-white border-[#CBD5E1] text-[#0F172A] hover:border-[#94A3B8] focus:border-[#2563EB]'
              }`}
            >
              {islands.map(is => (
                <option key={is.id} value={is.id}>{is.name} [{is.timezone}] · {is.saltInventoryVSL.toFixed(0)} VSL</option>
              ))}
            </select>
            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-[#64748B] font-mono text-[10px]">▾</div>
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className={`flex items-center rounded-[12px] border p-1 gap-1 ${isLow ? 'bg-[#0B1120] border-[#1F2937]' : 'bg-[#F1F5F9] border-[#E2E6EE] shadow-[inset_0_1px_2px_rgba(15,31,61,0.05)]'}`}>
            {(['Online','Monsoon 2G','Offline'] as const).map(mode => {
              const active = networkMode === mode;
              return (
                <motion.button
                  key={mode}
                  onClick={() => setNetworkMode(mode)}
                  whileHover={isLow ? {} : { scale: active ? 1 : 1.02 }}
                  whileTap={isLow ? {} : { scale: 0.96 }}
                  className={`px-3 py-1.5 font-mono text-[11px] font-bold flex items-center gap-1.5 rounded-[8px] relative border transition-all ${
                    active ? 'bg-[#0F1F3D] text-white border-[#0F1F3D] shadow-[0_2px_8px_rgba(15,31,61,0.18)]' : 'bg-transparent text-[#475569] border-transparent hover:text-[#0F172A] hover:bg-white hover:border-[#E2E6EE] hover:shadow-sm'
                  }`}
                >
                  {mode === 'Online' && <Wifi size={13} className={active ? 'text-[#60A5FA]' : ''} />}
                  {mode === 'Monsoon 2G' && <Radio size={13} className={active ? 'text-[#FDE68A]' : ''} />}
                  {mode === 'Offline' && <WifiOff size={13} className={active ? 'text-[#FECACA]' : ''} />}
                  {mode === 'Online' ? 'Broadband' : mode}
                </motion.button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <div className={`flex items-center rounded-[12px] border p-1 gap-1 ${isLow ? 'bg-[#0B1120] border-[#1F2937]' : 'bg-[#F1F5F9] border-[#E2E6EE]'}`}>
            {(['Standard','Solar Low-Power'] as const).map(mode => {
              const active = powerMode === mode;
              const isSolar = mode === 'Solar Low-Power';
              return (
                <motion.button
                  key={mode}
                  onClick={() => setPowerMode(mode as any)}
                  whileHover={isLow ? {} : { scale: 1.02 }}
                  whileTap={isLow ? {} : { scale: 0.96 }}
                  className={`px-3 py-1.5 font-mono text-[11px] font-bold flex items-center gap-1.5 rounded-[8px] border transition-all ${
                    active
                      ? isSolar
                        ? 'bg-[#111827] text-[#60A5FA] border-[#1E3A8A] shadow-[0_0_16px_rgba(96,165,250,0.2)]'
                        : 'bg-[#0F1F3D] text-white border-[#0F1F3D] shadow-[0_2px_8px_rgba(15,31,61,0.18)]'
                      : 'text-[#475569] border-transparent hover:text-[#0F172A] hover:bg-white hover:border-[#E2E6EE]'
                  }`}
                >
                  {isSolar ? <Zap size={13} className={active ? 'animate-pulse-soft' : ''} /> : <Battery size={13} />}
                  {isSolar ? 'Solar' : 'Standard'}
                </motion.button>
              );
            })}
          </div>
        </div>

        <div className="ml-auto flex items-center gap-2.5 shrink-0 w-full md:w-auto mt-2 md:mt-0 justify-end md:justify-start">
          <AnimatePresence mode="wait">
            <motion.div
              key={`${pendingCount}-${pendingBytes}`}
              initial={isLow ? {} : { scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              transition={{ duration: 0.25, ease: [0.16,1,0.3,1] }}
              className={`flex items-center gap-2.5 px-3.5 py-2 rounded-full border font-mono text-[11px] font-bold shadow-sm ${
                pendingCount>0
                  ? 'bg-[#FFFBEB] border-[#FDE68A] text-[#92400E] shadow-[0_1px_4px_rgba(180,83,9,0.15)]'
                  : 'bg-[#EFF6FF] border-[#BFDBFE] text-[#1E40AF] shadow-[0_1px_4px_rgba(37,99,235,0.12)]'
              }`}
            >
              <div className="relative">
                <span className={`w-2 h-2 rounded-full block ${pendingCount>0?'bg-[#B45309]':'bg-[#2563EB]'}`}></span>
                {!isLow && pendingCount>0 && <span className="absolute inset-0 w-2 h-2 rounded-full bg-[#B45309] animate-ping opacity-40"></span>}
              </div>
              <span className="tabular-nums">{pendingCount} queued</span>
              <span className="w-px h-3.5 bg-current opacity-20"></span>
              <span className="tabular-nums">{pendingBytes} B</span>
            </motion.div>
          </AnimatePresence>

          {/* FIXED: Button now works even when queue empty — only disabled when offline or syncing */}
          <motion.button
            onClick={handleSync}
            disabled={!canSync}
            whileHover={isLow || !canSync ? {} : { y: -1, scale: 1.02 }}
            whileTap={isLow ? {} : { scale: 0.97 }}
            title={networkMode==='Offline' ? 'Cannot sync while offline — switch to Online' : pendingCount===0 ? 'Force refresh — re-validate ledger & sync logs' : `Sync ${pendingCount} queued records (${pendingBytes} bytes)`}
            className={`inline-flex items-center justify-center gap-2 px-4 py-2 rounded-[10px] font-mono text-[11px] font-extrabold tracking-wide shadow-sm border transition-all min-w-[116px] ${
              !canSync
                ? 'bg-[#FEF2F2] text-[#B91C1C] cursor-not-allowed border-[#FECACA] shadow-[0_1px_3px_rgba(185,28,28,0.1)]'
                : pendingCount>0
                  ? 'bg-[#1D4ED8] text-white border-[#1D4ED8] shadow-[0_2px_8px_rgba(29,78,216,0.25)] hover:bg-[#1E40AF] hover:shadow-[0_4px_12px_rgba(29,78,216,0.3)]'
                  : 'bg-white text-[#1D4ED8] border-[#BFDBFE] shadow-[0_2px_8px_rgba(37,99,235,0.12)] hover:bg-[#EFF6FF] hover:border-[#93C5FD] hover:text-[#1E40AF]'
            }`}
          >
            <motion.div animate={isSyncing && !isLow ? { rotate: 360 } : {}} transition={isSyncing ? { duration: 1, repeat: Infinity, ease: "linear" } : {}}>
              <RefreshCw size={14} />
            </motion.div>
            {isSyncing ? 'Syncing…' : pendingCount>0 ? `Sync Now (${pendingCount})` : 'Sync Now'}
          </motion.button>
        </div>
      </div>
    </motion.div>
  );
}
