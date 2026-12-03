import React, { useMemo, useState } from 'react';
import { Island, Corridor } from '../../types';
import { FALLBACK_ISLANDS, FALLBACK_CORRIDORS } from '../../lib/fallbackData';
import { motion, AnimatePresence } from 'framer-motion';
import { X, MapPin, Battery, Wind, Waves, CloudRain, Users } from 'lucide-react';

interface Props {
  islands: Island[];
  corridors: Corridor[];
  onSelectIsland: (id: string) => void;
  selectedIslandId?: string;
  powerMode: string;
}

export default function ArchipelagoMap({ islands, corridors, onSelectIsland, selectedIslandId, powerMode }: Props) {
  const isLow = powerMode === 'Solar Low-Power';

  const displayIslands = useMemo(() => (islands && islands.length >= 3 ? islands : FALLBACK_ISLANDS), [islands]);
  const displayCorridors = useMemo(() => {
    const base = corridors && corridors.length > 0 ? corridors : FALLBACK_CORRIDORS;
    const uniqueMap = new Map<string, Corridor>();
    base.forEach(c => {
      const key = [c.originIslandId, c.destinationIslandId].sort().join('-');
      if (!uniqueMap.has(key)) uniqueMap.set(key, c);
    });
    return Array.from(uniqueMap.values());
  }, [corridors]);

  const positions: Record<string, { x: number; y: number }> = {
    'solis-atoll': { x: 90, y: 150 },
    'koralia-harbor': { x: 170, y: 100 },
    'port-vespera': { x: 310, y: 125 },
    'brinehaven': { x: 390, y: 185 },
    'aurelia-reef': { x: 530, y: 115 },
    'eastwatch-cay': { x: 630, y: 170 },
  };

  const getColor = (risk: string) => {
    if (risk === 'SAFE') return '#2563EB';
    if (risk === 'CAUTION') return '#D97706';
    return '#DC2626';
  };

  const selectedIsland = displayIslands.find(i => i.id === selectedIslandId) || null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.16,1,0.3,1] }}
      className={`rounded-[20px] border overflow-hidden ${isLow ? 'bg-[#111827] border-[#374151]' : 'bg-white border-[#E2E6EE] shadow-[0_8px_32px_rgba(15,31,61,0.08),0_2px_8px_rgba(15,31,61,0.04)]'}`}
    >
      {/* Header — high contrast */}
      <div className={`px-5 py-4 border-b flex items-center justify-between ${isLow ? 'bg-[#0B1120] border-[#1F2937]' : 'bg-[#F8FAFC] border-[#E2E6EE]'}`}>
        <div className="flex items-center gap-3">
          <div className={`w-2.5 h-2.5 rounded-full ${isLow ? 'bg-[#60A5FA]' : 'bg-[#2563EB] shadow-[0_0_10px_rgba(37,99,235,0.5)]'} animate-pulse-soft`} />
          <div className={`font-mono text-[11px] tracking-[0.14em] uppercase font-extrabold ${isLow ? 'text-[#E2E8F0]' : 'text-[#0F172A]'}`}>Archipelago Vector Chart — 3 Timezone Meridians</div>
        </div>
        <div className="flex items-center gap-2 font-mono text-[10px] font-bold">
          {[
            { label: 'SAFE', bg: isLow ? 'bg-[#1E3A8A] text-[#93C5FD] border-[#1E40AF]' : 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]', dot: 'bg-[#2563EB]' },
            { label: 'CAUTION', bg: isLow ? 'bg-[#78350F] text-[#FCD34D] border-[#92400E]' : 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]', dot: 'bg-[#D97706]' },
            { label: 'LOCKED', bg: isLow ? 'bg-[#7F1D1D] text-[#FCA5A5] border-[#991B1B]' : 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]', dot: 'bg-[#DC2626]' },
          ].map(b => (
            <span key={b.label} className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border shadow-sm ${b.bg}`}>
              <span className={`w-2 h-2 rounded-full ${b.dot}`}></span> {b.label}
            </span>
          ))}
        </div>
      </div>

      {/* Main layout — SVG + side detail panel (no overlap) */}
      <div className="flex flex-col lg:flex-row">
        {/* Map SVG — flex 1 */}
        <div className="relative flex-1 overflow-hidden min-h-[380px]">
          <svg viewBox="0 0 720 300" className={`w-full h-[400px] ${isLow ? 'bg-[#0B1120]' : 'bg-[#F8FAFC]'}`}>
            <defs>
              <pattern id="grid-light" width="28" height="28" patternUnits="userSpaceOnUse">
                <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#E2E6EE" strokeWidth="0.7" strokeOpacity="0.5"/>
              </pattern>
              <pattern id="grid-dark" width="28" height="28" patternUnits="userSpaceOnUse">
                <path d="M 28 0 L 0 0 0 28" fill="none" stroke="#1F2937" strokeWidth="0.8" strokeOpacity="0.9"/>
              </pattern>
            </defs>
            <rect width="720" height="300" fill={isLow ? "url(#grid-dark)" : "url(#grid-light)"} />

            {/* Timezone meridians */}
            {[
              { x: 220, label: 'VWT | VCT' },
              { x: 470, label: 'VCT | VET' },
            ].map(m => (
              <g key={m.x}>
                <line x1={m.x} y1="0" x2={m.x} y2="300" stroke={isLow ? "#374151" : "#93C5FD"} strokeDasharray="8 6" strokeWidth="1.2" opacity={0.8}/>
                <rect x={m.x-35} y="8" width="70" height="22" rx="11" fill={isLow ? "#1F2937" : "white"} stroke={isLow ? "#374151" : "#CBD5E1"} strokeWidth="1.2" />
                <text x={m.x} y="22" textAnchor="middle" fontSize="10" fontFamily="JetBrains Mono" fontWeight="800" fill={isLow ? "#E2E8F0" : "#0F172A"}>{m.label}</text>
              </g>
            ))}

            {/* Corridors */}
            {displayCorridors.map((c, idx) => {
              const a = positions[c.originIslandId];
              const b = positions[c.destinationIslandId];
              if (!a || !b) return null;
              const color = getColor(c.risk);
              const dimmed = selectedIslandId && c.originIslandId!==selectedIslandId && c.destinationIslandId!==selectedIslandId;
              return (
                <g key={c.id} opacity={dimmed ? (isLow?0.25:0.2) : 1}>
                  <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} strokeWidth={c.risk==='LOCKED'?7:4} opacity={isLow?0.15:0.1} strokeLinecap="round"/>
                  <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke={color} strokeWidth={c.risk==='LOCKED'?2.4:1.7} strokeLinecap="round" strokeDasharray={c.risk==='LOCKED' ? '7 5' : c.risk==='CAUTION' ? '9 5' : 'none'} className={c.risk==='LOCKED' ? 'route-locked' : c.risk==='CAUTION' ? 'route-caution' : ''} opacity={0.9}/>
                  {!isLow && c.risk==='SAFE' && !dimmed && (
                    <circle r="2.5" fill={color} opacity={0.9}><animateMotion dur={`${3+idx*0.2}s`} repeatCount="indefinite" path={`M${a.x},${a.y} L${b.x},${b.y}`} /></circle>
                  )}
                </g>
              );
            })}

            {/* Islands — hide small labels when detail open to prevent overlap bug */}
            {displayIslands.map((is, idx) => {
              const pos = positions[is.id];
              if (!pos) return null;
              const isSelected = selectedIslandId === is.id;
              const tzColor = is.timezone==='VWT' ? (isLow ? '#60A5FA' : '#0F1F3D') : is.timezone==='VCT' ? (isLow ? '#93C5FD' : '#1D4ED8') : (isLow ? '#BFDBFE' : '#2563EB');
              const hideLabel = !!selectedIslandId && !isSelected; // prevent overlap when detail panel open
              return (
                <g key={is.id} onClick={() => onSelectIsland(is.id)} style={{ cursor: 'pointer' }}>
                  {isSelected && <circle cx={pos.x} cy={pos.y} r={30} fill={isLow ? "#1E3A8A" : "#2563EB"} opacity={isLow?0.2:0.08} />}
                  <circle cx={pos.x} cy={pos.y} r={isSelected ? 20 : 14} fill={isLow ? "#1F2937" : "#FFFFFF"} stroke={isSelected ? "#F59E0B" : isLow ? "#4B5563" : "#0F172A"} strokeWidth={isSelected ? 3 : 1.8} />
                  <circle cx={pos.x} cy={pos.y} r={isSelected ? 8 : 6} fill={tzColor} stroke={isLow ? "#0B1120" : "white"} strokeWidth={2} />
                  {!hideLabel && (
                    <g>
                      <rect x={pos.x-38} y={pos.y+18} width="76" height="20" rx="10" fill={isLow ? "#111827" : "white"} opacity="0.95" stroke={isLow ? "#374151" : "#E2E6EE"} strokeWidth="1" />
                      <text x={pos.x} y={pos.y+30} textAnchor="middle" fontSize="9.5" fontFamily="Plus Jakarta Sans" fontWeight="700" fill={isLow ? "#F3F4F6" : "#0F172A"}>{is.name.split(' ')[0]}</text>
                    </g>
                  )}
                </g>
              );
            })}
          </svg>

          {/* Mobile bottom sheet — appears only on small screens */}
          <AnimatePresence>
            {selectedIsland && (
              <motion.div
                initial={{ y: 100, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: 100, opacity: 0 }}
                className="lg:hidden absolute bottom-3 left-3 right-3 z-20"
              >
                <IslandDetailCard island={selectedIsland} isLow={isLow} onClose={() => onSelectIsland('')} />
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Desktop side panel — NO OVERLAP, fixed width */}
        <AnimatePresence>
          {selectedIsland ? (
            <motion.div
              initial={{ x: 320, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: 320, opacity: 0 }}
              transition={{ type: "spring", damping: 28, stiffness: 300 }}
              className="hidden lg:block w-[360px] shrink-0 border-l bg-white"
            >
              <IslandDetailCard island={selectedIsland} isLow={isLow} onClose={() => onSelectIsland('')} fullHeight />
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className={`hidden lg:flex w-[360px] shrink-0 border-l flex-col items-center justify-center p-8 text-center ${isLow ? 'bg-[#0B1120] border-[#1F2937]' : 'bg-[#F8FAFC] border-[#E2E6EE]'}`}
            >
              <div className={`w-12 h-12 rounded-full border-2 border-dashed flex items-center justify-center mb-3 ${isLow ? 'border-[#374151] text-[#6B7280]' : 'border-[#CBD5E1] text-[#94A3B8]'}`}>
                <MapPin size={20} />
              </div>
              <div className={`font-sans font-bold text-[13px] ${isLow ? 'text-[#E2E8F0]' : 'text-[#0F172A]'}`}>Select an Island</div>
              <div className={`font-mono text-[11px] mt-1 leading-relaxed ${isLow ? 'text-[#9CA3B8]' : 'text-[#475569]'}`}>Click any island node on the vector chart to inspect reserve, weather, battery, and coordinates. Details appear here without overlapping the map.</div>
              <div className={`mt-4 px-3 py-2 rounded-[10px] border font-mono text-[10px] ${isLow ? 'bg-[#111827] border-[#1F2937] text-[#9CA3B8]' : 'bg-white border-[#E2E6EE] text-[#64748B]'}`}>
                6 islands · 15 corridors · 3 timezones
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Bottom stats bar */}
      <div className={`px-5 py-3 border-t flex items-center justify-between font-mono text-[10px] font-bold tracking-wide ${isLow ? 'bg-[#0B1120] border-[#1F2937] text-[#9CA3B8]' : 'bg-[#F8FAFC] border-[#E2E6EE] text-[#334155]'}`}>
        <span className="flex items-center gap-3">
          <span>{displayIslands.length} islands</span>
          <span className="w-px h-3 bg-current opacity-20" />
          <span>{displayCorridors.length} corridors</span>
          <span className="hidden md:inline">· Click island for side-panel telemetry (no overlap)</span>
        </span>
        <span className={`px-2.5 py-1 rounded-full border ${isLow ? 'bg-[#111827] border-[#374151] text-[#93C5FD]' : 'bg-white border-[#E2E6EE] text-[#1D4ED8] shadow-sm'}`}>
          {displayCorridors.filter(c=>c.risk==='SAFE').length} SAFE · {displayCorridors.filter(c=>c.risk==='CAUTION').length} CAUTION · {displayCorridors.filter(c=>c.risk==='LOCKED').length} LOCKED
        </span>
      </div>
    </motion.div>
  );
}

function IslandDetailCard({ island, isLow, onClose, fullHeight }: { island: Island; isLow: boolean; onClose: () => void; fullHeight?: boolean }) {
  return (
    <div className={`rounded-[16px] lg:rounded-none border p-5 shadow-[0_16px_40px_rgba(0,0,0,0.18)] lg:shadow-none backdrop-blur-xl ${fullHeight ? 'h-full' : ''} ${isLow ? 'bg-[#111827] border-[#374151] text-[#F3F4F6]' : 'bg-white border-[#E2E6EE] text-[#0F172A]'}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <div className={`font-sans font-extrabold text-[15px] tracking-tight truncate ${isLow ? 'text-white' : 'text-[#0F172A]'}`}>{island.name} [{island.timezone}]</div>
            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${island.batteryPercent>60 ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]' : island.batteryPercent>30 ? 'bg-[#FFFBEB] text-[#92400E] border-[#FDE68A]' : 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'}`}>{island.batteryPercent}%</span>
          </div>
          <div className={`font-mono text-[10px] mt-1.5 leading-relaxed font-medium ${isLow ? 'text-[#9CA3B8]' : 'text-[#475569]'}`}>{island.role}</div>
        </div>
        <button onClick={onClose} className={`p-1.5 rounded-[8px] border shrink-0 ${isLow ? 'bg-[#0B1120] border-[#1F2937] text-[#9CA3B8] hover:text-white' : 'bg-[#F8FAFC] border-[#E2E6EE] text-[#475569] hover:text-[#0F172A] hover:bg-white'}`}><X size={14}/></button>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {[
          { k: 'RESERVE', v: `${island.saltInventoryVSL.toFixed(0)} VSL`, icon: '🧂', hi: true },
          { k: 'BATTERY', v: `${island.batteryPercent}%`, icon: Battery },
          { k: 'WIND', v: `${island.weather.windKnots} kt`, icon: Wind },
          { k: 'WAVE', v: `${island.weather.waveHeightM} m`, icon: Waves },
          { k: 'RAIN', v: `${island.weather.rainfallMmHr} mm/h`, icon: CloudRain },
          { k: 'POP', v: `${island.population}`, icon: Users },
        ].map(m => {
          const Icon = typeof m.icon === 'string' ? null : (m.icon as any);
          return (
            <div key={m.k} className={`rounded-[12px] px-3 py-2.5 border ${isLow ? 'bg-[#0B1120] border-[#1F2937]' : m.hi ? 'bg-[#EFF6FF] border-[#BFDBFE]' : 'bg-[#F8FAFC] border-[#E2E6EE]'}`}>
              <div className={`font-mono text-[9px] uppercase tracking-wider font-extrabold flex items-center gap-1 ${isLow ? 'text-[#9CA3B8]' : 'text-[#64748B]'}`}>{Icon ? <Icon size={10}/> : null}{m.k}</div>
              <div className={`font-mono text-[11px] font-extrabold tabular-nums mt-1 ${m.hi && !isLow ? 'text-[#1D4ED8]' : isLow ? 'text-white' : 'text-[#0F172A]'}`}>{typeof m.icon==='string' ? '' : ''}{m.v}</div>
            </div>
          );
        })}
      </div>

      {/* New realistic features */}
      <div className="mt-4 space-y-3">
        <div className={`rounded-[12px] p-3 border ${isLow ? 'bg-[#0B1120] border-[#1F2937]' : 'bg-gradient-to-br from-[#FFFBEB] to-[#FEF3C7] border-[#FDE68A]'}`}>
          <div className={`font-mono text-[10px] font-extrabold uppercase tracking-wide ${isLow ? 'text-[#FCD34D]' : 'text-[#92400E]'}`}>🌊 Tide & Solar Forecast</div>
          <div className={`font-mono text-[11px] mt-1.5 leading-relaxed ${isLow ? 'text-[#CBD5E1]' : 'text-[#451A03]'}`}>
            High tide {new Date(Date.now()+ 1000*60*60*2).toLocaleTimeString()} · Low {new Date(Date.now()+ 1000*60*60*8).toLocaleTimeString()}<br/>
            Solar 4.2 kWh/m² today · Evaporation rate {(island.saltInventoryVSL/1000).toFixed(1)}× optimal
          </div>
        </div>

        <div className={`rounded-[12px] p-3 border ${isLow ? 'bg-[#0B1120] border-[#1F2937]' : 'bg-[#F8FAFC] border-[#E2E6EE]'}`}>
          <div className={`font-mono text-[10px] font-extrabold uppercase tracking-wide ${isLow ? 'text-[#E2E8F0]' : 'text-[#334155]'}`}>🛡️ Island Security Status</div>
          <div className="mt-2 flex gap-2">
            <span className={`px-2 py-1 rounded-full text-[10px] font-bold border ${island.batteryPercent>50 ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]' : 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'}`}>{island.batteryPercent>50 ? 'Grid Stable' : 'Low Power'}</span>
            <span className={`px-2 py-1 rounded-full text-[10px] font-bold border ${isLow ? 'bg-[#111827] border-[#374151] text-[#9CA3B8]' : 'bg-white border-[#E2E6EE] text-[#475569]'}`}>{island.timezone} · UTC{island.timezoneOffset>=0?`+${island.timezoneOffset}`:`${island.timezoneOffset}`}</span>
          </div>
        </div>
      </div>

      <div className={`mt-4 pt-3 border-t flex items-center justify-between font-mono text-[10px] ${isLow ? 'border-[#1F2937] text-[#9CA3B8]' : 'border-[#E2E6EE] text-[#475569]'}`}>
        <span className="flex items-center gap-1.5"><MapPin size={12}/> {island.coordinates.lat.toFixed(2)}, {island.coordinates.lng.toFixed(2)}</span>
        <span className={`px-2 py-0.5 rounded-full border text-[9px] font-bold ${isLow ? 'bg-[#0B1120] border-[#374151]' : 'bg-white border-[#E2E6EE]'}`}>{island.timezone} UTC{island.timezoneOffset>=0?`+${island.timezoneOffset}`:`${island.timezoneOffset}`}</span>
      </div>
    </div>
  );
}
