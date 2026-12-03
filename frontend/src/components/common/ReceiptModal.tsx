import React, { useState } from 'react';
import { Api } from '../../lib/api';
import { LedgerEntry } from '../../types';
import { X, ShieldCheck, Hash, Zap } from 'lucide-react';
import StatusBadge from './StatusBadge';
import { formatDualTime } from '../../lib/timezone';
import { motion, AnimatePresence } from 'framer-motion';

interface Props {
  entry: LedgerEntry | null;
  onClose: () => void;
}

export default function ReceiptModal({ entry, onClose }: Props) {
  const [verifyResult, setVerifyResult] = useState<any>(null);
  const [verifying, setVerifying] = useState(false);

  if (!entry) return null;

  const dual = formatDualTime(entry.timestampUtc, entry.timezone);

  const doVerify = async () => {
    setVerifying(true);
    try {
      const res = await Api.verify(entry.id);
      setVerifyResult(res);
    } catch (e: any) {
      setVerifyResult({ error: e.message });
    } finally {
      setVerifying(false);
    }
  };

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
        className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#0F1F3D]/20 backdrop-blur-[16px]"
        onClick={onClose}
      >
        <motion.div
          initial={{ opacity: 0, scale: 0.96, y: 16 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 16 }}
          transition={{ type: "spring", damping: 25, stiffness: 300 }}
          className="w-full max-w-[580px] rounded-[20px] bg-white/90 backdrop-blur-2xl border border-white/50 shadow-[0_20px_60px_rgba(15,31,61,0.18),0_8px_24px_rgba(15,31,61,0.12),inset_0_1px_0_0_rgba(255,255,255,0.8)] overflow-hidden"
          onClick={e => e.stopPropagation()}
        >
          <div className="px-6 py-5 border-b border-[#E2E6EE]/60 flex items-center justify-between bg-gradient-to-br from-white to-[#F8F9FB]/80">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-[12px] bg-gradient-to-br from-[#0F1F3D] to-[#1E293B] flex items-center justify-center shadow-[0_4px_12px_rgba(15,31,61,0.18)]">
                <ShieldCheck size={18} className="text-white"/>
              </div>
              <div>
                <div className="font-sans font-bold text-[14px] tracking-tight text-[#0F172A]">Salt Certificate — Cryptographic Receipt</div>
                <div className="font-mono text-[10px] text-[#475569] flex items-center gap-1.5 mt-0.5">
                  <Zap size={10} className="text-[#2563EB]" /> Vespera National Salt Ledger · SHA-256 Verifiable
                </div>
              </div>
            </div>
            <motion.button
              whileHover={{ scale: 1.05, rotate: 5 }}
              whileTap={{ scale: 0.95 }}
              onClick={onClose}
              className="p-2 rounded-[10px] hover:bg-[#F8F9FB] text-[#475569] hover:text-[#0F172A] transition-colors border border-transparent hover:border-[#E2E6EE] hover:shadow-sm"
            >
              <X size={16}/>
            </motion.button>
          </div>

          <div className="p-6 space-y-5 max-h-[70vh] overflow-auto">
            <div className="grid grid-cols-2 gap-4">
              <div className="col-span-2">
                <div className="font-mono text-[10px] tracking-[0.12em] text-[#475569] uppercase font-semibold">Transaction ID</div>
                <motion.div
                  initial={{ opacity: 0, y: 4 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="font-mono text-[12px] mt-2 break-all bg-gradient-to-br from-[#F8F9FB] to-white border border-[#E2E6EE] rounded-[12px] px-3.5 py-3 shadow-[inset_0_1px_2px_rgba(15,31,61,0.04)]"
                >
                  {entry.id}
                </motion.div>
              </div>
              <div className="space-y-2">
                <div className="font-mono text-[10px] tracking-widest text-[#475569] uppercase font-semibold">Type & Grade</div>
                <div className="font-sans text-[13px] font-semibold">{entry.type} {entry.grade ? `· ${entry.grade}` : ''}</div>
                <StatusBadge status={entry.syncStatus === 'synced' ? 'VERIFIED' : entry.syncStatus} />
              </div>
              <div className="space-y-1">
                <div className="font-mono text-[10px] tracking-widest text-[#475569] uppercase font-semibold">VSL Amount</div>
                <motion.div
                  initial={{ scale: 0.9 }}
                  animate={{ scale: 1 }}
                  transition={{ type: "spring", damping: 20, stiffness: 300, delay: 0.15 }}
                  className="font-mono text-[22px] font-bold tabular-nums tracking-tight text-[#0F172A]"
                >
                  {entry.vslAmount} VSL
                </motion.div>
                <div className="font-mono text-[11px] text-[#475569]">{entry.rawWeightKg} kg raw</div>
              </div>
            </div>

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="rounded-[14px] bg-gradient-to-br from-[#F8F9FB] to-white border border-[#E2E6EE] p-4 space-y-3 shadow-[0_2px_8px_rgba(15,31,61,0.04)]"
            >
              <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.12em] text-[#475569] uppercase font-bold">
                <div className="w-5 h-5 rounded-[6px] bg-[#EFF6FF] border border-[#BFDBFE] flex items-center justify-center">
                  <Hash size={12} className="text-[#2563EB]" />
                </div>
                SHA-256 Receipt Hash
              </div>
              <div className="font-mono text-[11px] break-all leading-[1.5] text-[#0F172A] bg-white border border-[#E2E6EE]/60 rounded-[10px] p-3 font-medium">{entry.receiptHash}</div>
              <div className="font-mono text-[10px] text-[#64748B]">Canonically: type|island|dest|raw|vsl|utc|clientMutationId</div>
            </motion.div>

            <div className="grid grid-cols-2 gap-4 font-mono text-[11px]">
              <div className="space-y-1">
                <div className="text-[10px] tracking-[0.08em] uppercase text-[#475569] font-bold">UTC Timestamp</div>
                <div className="text-[#0F172A] bg-[#F8F9FB] border border-[#E2E6EE]/60 rounded-[8px] px-2.5 py-1.5 text-[11px]">{dual.utc}</div>
              </div>
              <div className="space-y-1">
                <div className="text-[10px] tracking-widest uppercase text-[#475569] font-bold">Local ({entry.timezone})</div>
                <div className="text-[#0F172A] bg-[#F8F9FB] border border-[#E2E6EE]/60 rounded-[8px] px-2.5 py-1.5 text-[11px]">{dual.local}</div>
              </div>
              <div className="space-y-1">
                <div className="text-[10px] tracking-widest uppercase text-[#475569] font-bold">Origin Island</div>
                <div className="font-medium">{entry.islandId}</div>
                {entry.destinationIslandId && <>
                  <div className="mt-2 text-[10px] tracking-widest uppercase text-[#475569] font-bold">Destination</div>
                  <div className="font-medium">{entry.destinationIslandId}</div>
                </>}
              </div>
              <div className="space-y-1">
                <div className="text-[10px] tracking-widest uppercase text-[#475569] font-bold">Idempotency Key</div>
                <div className="break-all text-[10px] bg-[#F8F9FB] border border-[#E2E6EE]/60 rounded-[8px] px-2 py-1.5">{entry.clientMutationId}</div>
              </div>
            </div>

            <AnimatePresence>
              {verifyResult && (
                <motion.div
                  initial={{ opacity: 0, y: 8, scale: 0.98 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -8, scale: 0.98 }}
                  transition={{ duration: 0.35, ease: [0.16,1,0.3,1] }}
                  className={`rounded-[12px] border p-4 ${verifyResult.valid ? 'bg-gradient-to-br from-[#EFF6FF] to-[#DBEAFE] border-[#BFDBFE] shadow-[0_4px_12px_rgba(37,99,235,0.1)]' : 'bg-gradient-to-br from-[#FEF2F2] to-[#FEE2E2] border-[#FECACA]'}`}
                >
                  <div className="font-mono text-[11px] font-bold flex items-center gap-2">
                    <span className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${verifyResult.valid ? 'bg-[#2563EB] text-white' : 'bg-[#B91C1C] text-white'}`}>{verifyResult.valid ? '✓' : '✗'}</span>
                    {verifyResult.valid ? 'Hash Verified – Ledger Integrity Intact' : 'Verification Failed'}
                  </div>
                  <div className="font-mono text-[10px] mt-2 break-all bg-white/70 rounded-[8px] px-2.5 py-2 border border-white/50">{verifyResult.recomputedHash || verifyResult.error}</div>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="flex gap-3 pt-1">
              <motion.button
                whileHover={{ y: -1, scale: 1.01 }}
                whileTap={{ scale: 0.98 }}
                onClick={doVerify}
                disabled={verifying}
                className="flex-1 px-5 py-3 rounded-[12px] bg-gradient-to-br from-[#0F1F3D] to-[#1E293B] text-white font-sans text-[13px] font-semibold hover:shadow-[0_8px_20px_rgba(15,31,61,0.2)] disabled:opacity-50 btn-premium shadow-[0_4px_12px_rgba(15,31,61,0.15)]"
              >
                {verifying ? 'Verifying…' : 'Verify Integrity'}
              </motion.button>
              <motion.button
                whileHover={{ y: -1 }}
                whileTap={{ scale: 0.98 }}
                onClick={onClose}
                className="px-5 py-3 rounded-[12px] bg-white border border-[#E2E6EE] font-sans text-[13px] font-medium text-[#475569] hover:bg-[#F8F9FB] hover:border-[#CBD5E1] hover:shadow-[0_4px_12px_rgba(15,31,61,0.06)] transition-all"
              >
                Close
              </motion.button>
            </div>
          </div>
        </motion.div>
      </motion.div>
    </AnimatePresence>
  );
}
