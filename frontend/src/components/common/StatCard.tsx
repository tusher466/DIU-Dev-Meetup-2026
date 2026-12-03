import React from 'react';
import { motion } from 'framer-motion';

interface Props {
  label: string;
  value: string;
  sub?: string;
  mono?: boolean;
  accent?: 'cobalt' | 'amber' | 'crimson' | 'navy';
  delay?: number;
}

export default function StatCard({ label, value, sub, mono, accent='navy', delay=0 }: Props) {
  const borderMap: any = {
    cobalt: 'border-[#BFDBFE] from-[#EFF6FF]/60 to-white shadow-[0_4px_20px_rgba(37,99,235,0.06),0_1px_3px_rgba(37,99,235,0.04)] hover:shadow-[0_8px_30px_rgba(37,99,235,0.12)]',
    amber: 'border-[#FDE68A] from-[#FFFBEB]/70 to-white shadow-[0_4px_20px_rgba(180,83,9,0.06)] hover:shadow-[0_8px_30px_rgba(180,83,9,0.12)]',
    crimson: 'border-[#FECACA] from-[#FEF2F2]/60 to-white shadow-[0_4px_20px_rgba(185,28,28,0.06)] hover:shadow-[0_8px_30px_rgba(185,28,28,0.1)]',
    navy: 'border-[#E2E6EE] from-[#F8F9FB]/80 to-white shadow-[0_4px_20px_rgba(15,31,61,0.04),0_1px_3px_rgba(15,31,61,0.03)] hover:shadow-[0_8px_30px_rgba(15,31,61,0.08)]',
  };
  const dotColor: any = {
    cobalt: 'bg-[#2563EB] shadow-[0_0_12px_rgba(37,99,235,0.4)]',
    amber: 'bg-[#B45309] shadow-[0_0_12px_rgba(180,83,9,0.4)]',
    crimson: 'bg-[#B91C1C] shadow-[0_0_12px_rgba(185,28,28,0.4)]',
    navy: 'bg-[#0F1F3D]',
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16, scale: 0.98 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.6, delay, ease: [0.16,1,0.3,1] }}
      whileHover={{ y: -3, transition: { duration: 0.25, ease: [0.16,1,0.3,1] } }}
      className={`group rounded-[16px] bg-gradient-to-br ${borderMap[accent]} border p-[18px] relative overflow-hidden card-lift`}
    >
      {/* Subtle shimmer on hover */}
      <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-700 pointer-events-none">
        <div className="absolute inset-0 -translate-x-full group-hover:translate-x-full transition-transform duration-[1200ms] ease-[cubic-bezier(0.16,1,0.3,1)] bg-gradient-to-r from-transparent via-white/60 to-transparent" />
      </div>

      <div className="relative">
        <div className="flex items-center gap-2">
          <div className={`w-1.5 h-1.5 rounded-full ${dotColor[accent]} ${accent==='cobalt' ? 'animate-pulse-soft' : ''}`} />
          <div className="font-mono text-[10px] tracking-[0.12em] text-[#475569] uppercase font-semibold">{label}</div>
        </div>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: delay + 0.15, duration: 0.4 }}
          className={`${mono ? 'font-mono tabular-nums' : 'font-sans'} text-[24px] font-bold tracking-[-0.02em] text-[#0F172A] mt-3 leading-none`}
        >
          {value}
        </motion.div>
        {sub && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: delay + 0.25, duration: 0.4 }}
            className="font-mono text-[11px] text-[#64748B] mt-2 leading-[1.5]"
          >
            {sub}
          </motion.div>
        )}
      </div>
    </motion.div>
  );
}
