import React from 'react';
import { CorridorRisk } from '../../types';
import { motion } from 'framer-motion';

interface Props {
  status: CorridorRisk | string;
  size?: 'sm' | 'md';
}

export default function StatusBadge({ status, size='sm' }: Props) {
  const normalized = status.toUpperCase();
  let classes = '';
  let pulse = false;
  if (['SAFE','ONLINE','VERIFIED','SYNCED','DELIVERED','IN_TRANSIT','APPLIED'].includes(normalized)) {
    classes = 'bg-gradient-to-br from-[#EFF6FF] to-[#DBEAFE] text-[#2563EB] border-[#BFDBFE] shadow-[0_1px_3px_rgba(37,99,235,0.12)]';
    pulse = normalized === 'SAFE';
  } else if (['CAUTION','QUEUED','PENDING','MONSOON','WARNING'].includes(normalized) || normalized.includes('CAUTION')) {
    classes = 'bg-gradient-to-br from-[#FFFBEB] to-[#FEF3C7] text-[#B45309] border-[#FDE68A] shadow-[0_1px_3px_rgba(180,83,9,0.1)]';
  } else if (['LOCKED','OFFLINE','BLOCKED','CRITICAL','ERROR'].includes(normalized)) {
    classes = 'bg-gradient-to-br from-[#FEF2F2] to-[#FEE2E2] text-[#B91C1C] border-[#FECACA] shadow-[0_1px_3px_rgba(185,28,28,0.1)]';
    pulse = normalized === 'LOCKED';
  } else {
    classes = 'bg-[#F8F9FB] text-[#475569] border-[#E2E6EE]';
  }

  const sizeCls = size==='sm' ? 'text-[10px] px-2.5 py-1' : 'text-[11px] px-3 py-1.5';

  return (
    <motion.span
      initial={{ scale: 0.9, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ duration: 0.35, ease: [0.16,1,0.3,1] }}
      className={`inline-flex items-center gap-1 font-mono tracking-[0.08em] font-bold rounded-full border relative overflow-hidden ${classes} ${sizeCls} ${pulse ? 'badge-pulse' : ''}`}
    >
      {pulse && (
        <motion.span
          animate={{ scale: [1, 1.6, 1], opacity: [0.6, 0, 0.6] }}
          transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
          className="w-1 h-1 rounded-full bg-current"
        />
      )}
      <span className="relative z-10">{status}</span>
    </motion.span>
  );
}
