import React from 'react';
import { QueuedItem } from '../../types';
import { motion, AnimatePresence } from 'framer-motion';

interface Props {
  items: QueuedItem[];
  logs: any[];
}

export default function SyncQueueDrawer({ items, logs }: Props) {
  return (
    <div className="space-y-6">
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: [0.16,1,0.3,1] }}
        className="rounded-[20px] bg-white/90 backdrop-blur-xl border border-[#E2E6EE]/60 overflow-hidden shadow-[0_8px_32px_rgba(15,31,61,0.06)]"
      >
        <div className="px-5 py-4 border-b border-[#E2E6EE]/60 flex items-center justify-between bg-gradient-to-r from-[#F8F9FB]/80 to-white/80">
          <div className="font-mono text-[11px] tracking-[0.12em] uppercase text-[#475569] font-bold flex items-center gap-2.5">
            <span className="w-1.5 h-1.5 rounded-full bg-[#B45309] animate-pulse-soft" />
            Offline Queue — {items.length} items · {items.reduce((s,i)=>s+i.bytes,0)} bytes
          </div>
          <motion.div
            initial={{ scale: 0.9 }}
            animate={{ scale: 1 }}
            className={`font-mono text-[10px] px-3 py-1 rounded-full border font-bold shadow-sm ${items.length ? 'bg-gradient-to-br from-[#FFFBEB] to-[#FEF3C7] border-[#FDE68A] text-[#B45309]' : 'bg-gradient-to-br from-[#EFF6FF] to-[#DBEAFE] border-[#BFDBFE] text-[#2563EB]'}`}
          >
            {items.length ? 'PENDING SYNC' : 'ALL SYNCED'}
          </motion.div>
        </div>
        <div className="max-h-[340px] overflow-auto">
          {items.length===0 ? (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="p-8 font-mono text-[12px] text-[#475569] text-center flex flex-col items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-[#F8F9FB] border border-[#E2E6EE] flex items-center justify-center">✓</div>
              No queued operations — ledger is fully synced with national node
              <span className="text-[10px] px-2.5 py-1 rounded-full bg-[#EFF6FF] border border-[#BFDBFE] text-[#2563EB]">SHA-256 verified · atomic</span>
            </motion.div>
          ) : (
            <table className="w-full text-left">
              <thead className="bg-[#F8F9FB]/80 backdrop-blur-sm font-mono text-[10px] uppercase tracking-[0.12em] text-[#475569] sticky top-0">
                <tr><th className="px-5 py-3 font-bold">Type</th><th className="px-4 py-3">ClientMutationId</th><th className="px-4 py-3">Bytes</th><th className="px-4 py-3">UTC</th></tr>
              </thead>
              <tbody className="font-mono text-[11px]">
                <AnimatePresence>
                  {items.map((it, idx) => (
                    <motion.tr
                      key={it.clientMutationId}
                      initial={{ opacity: 0, x: -8 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 8 }}
                      transition={{ delay: idx*0.04, duration: 0.35 }}
                      className="border-t border-[#E2E6EE]/60 hover:bg-[#F8F9FB]/80 transition-colors"
                    >
                      <td className="px-5 py-3"><span className="px-2.5 py-1 rounded-full bg-gradient-to-br from-[#EFF6FF] to-[#DBEAFE] border border-[#BFDBFE] text-[#2563EB] text-[10px] font-bold shadow-sm">{it.type}</span></td>
                      <td className="px-4 py-3 break-all max-w-[200px] font-medium">{it.clientMutationId.slice(0,24)}…</td>
                      <td className="px-4 py-3 tabular-nums font-bold">{it.bytes} B</td>
                      <td className="px-4 py-3 tabular-nums">{new Date(it.timestampUtc).toISOString().slice(11,19)}</td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          )}
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.5 }}
        className="rounded-[20px] bg-white/90 backdrop-blur-xl border border-[#E2E6EE]/60 overflow-hidden shadow-[0_8px_32px_rgba(15,31,61,0.06)]"
      >
        <div className="px-5 py-4 border-b border-[#E2E6EE]/60 bg-gradient-to-r from-[#F8F9FB]/80 to-white/80">
          <div className="font-mono text-[11px] tracking-[0.12em] uppercase text-[#475569] font-bold flex items-center gap-2"><span className="w-1.5 h-1.5 rounded-full bg-[#0F1F3D]" /> Sync Audit Log — Last 50</div>
        </div>
        <div className="max-h-[380px] overflow-auto">
          <table className="w-full text-left">
            <thead className="bg-[#F8F9FB]/80 backdrop-blur-sm font-mono text-[10px] uppercase tracking-[0.12em] text-[#475569] sticky top-0">
              <tr><th className="px-5 py-3 font-bold">Result</th><th className="px-4 py-3">Entity</th><th className="px-4 py-3">Bytes</th><th className="px-4 py-3">Time</th><th className="px-4 py-3">Details</th></tr>
            </thead>
            <tbody className="font-mono text-[11px]">
              {logs.slice(0,50).map((l:any, idx:number) => (
                <motion.tr
                  key={l.id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 + idx*0.01, duration: 0.3 }}
                  className="border-t border-[#E2E6EE]/60 hover:bg-[#F8F9FB]/80 transition-colors"
                >
                  <td className="px-5 py-3">
                    <span className={`px-2.5 py-1 rounded-full border text-[10px] font-bold shadow-sm ${
                      l.result==='APPLIED'?'bg-gradient-to-br from-[#EFF6FF] to-[#DBEAFE] border-[#BFDBFE] text-[#2563EB]':
                      l.result==='DUPLICATE_IGNORED'?'bg-[#F8F9FB] border-[#E2E6EE] text-[#475569]':
                      l.result==='BLOCKED'?'bg-gradient-to-br from-[#FEF2F2] to-[#FEE2E2] border-[#FECACA] text-[#B91C1C]':
                      'bg-gradient-to-br from-[#FFFBEB] to-[#FEF3C7] border-[#FDE68A] text-[#B45309]'
                    }`}>{l.result}</span>
                  </td>
                  <td className="px-4 py-3 font-medium">{l.entityType}:{l.entityId.slice(0,8)}</td>
                  <td className="px-4 py-3 tabular-nums font-bold">{l.payloadBytes}</td>
                  <td className="px-4 py-3 tabular-nums">{new Date(l.timestampUtc).toISOString().slice(11,19)}</td>
                  <td className="px-4 py-3 max-w-[240px] truncate text-[#475569]">{l.details}</td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      </motion.div>
    </div>
  );
}
