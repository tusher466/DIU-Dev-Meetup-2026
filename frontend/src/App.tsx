import React, { useState, useEffect } from 'react';
import { InfraProvider, useInfra } from './context/InfraContext';
import { Api } from './lib/api';
import { cacheIslands, getCachedIslands } from './lib/offlineDb';
import Sidebar from './components/layout/Sidebar';
import TopBar from './components/layout/TopBar';
import InfraSimulatorBar from './components/layout/InfraSimulatorBar';
import OverviewPage from './pages/OverviewPage';
import SaltLedgerPage from './pages/SaltLedgerPage';
import MonsoonDispatchPage from './pages/MonsoonDispatchPage';
import SyncLabPage from './pages/SyncLabPage';
import ArchitecturePage from './pages/ArchitecturePage';
import { Menu, X } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

function AppContent() {
  const { setIslands, powerMode } = useInfra();
  const [path, setPath] = useState<string>(() => window.location.pathname);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const navigate = (p: string) => {
    window.history.pushState({}, '', p);
    setPath(p);
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  useEffect(() => {
    const loadIslands = async () => {
      try {
        const data = await Api.islands();
        if (data.islands?.length >= 3) {
          setIslands(data.islands);
          await cacheIslands(data.islands);
        }
      } catch {
        try {
          const cached = await getCachedIslands();
          if (cached.length >= 3) setIslands(cached);
        } catch {}
      }
    };
    loadIslands();
  }, []);

  const activeId = (() => {
    if (path === '/' || path === '') return 'overview';
    if (path.startsWith('/ledger')) return 'ledger';
    if (path.startsWith('/dispatch')) return 'dispatch';
    if (path.startsWith('/sync')) return 'sync';
    if (path.startsWith('/architecture')) return 'architecture';
    return 'overview';
  })();

  const renderPage = () => {
    switch (activeId) {
      case 'ledger': return <SaltLedgerPage />;
      case 'dispatch': return <MonsoonDispatchPage />;
      case 'sync': return <SyncLabPage />;
      case 'architecture': return <ArchitecturePage />;
      default: return <OverviewPage />;
    }
  };

  const isLow = powerMode === 'Solar Low-Power';

  return (
    <div className={`min-h-screen flex flex-col ${isLow ? 'bg-[#0B1120] text-[#E2E8F0]' : 'bg-[#F8FAFB] text-[#0F172A]'}`}>
      {/* Top bars — fixed sticky stack with no gap */}
      <header className="sticky top-0 z-50 w-full">
        <TopBar />
      </header>
      <div className="sticky top-[52px] z-40 w-full">
        <InfraSimulatorBar />
      </div>

      {/* Main layout — sidebar + content, no empty white gap */}
      <div className="flex flex-1 w-full max-w-[100vw] overflow-hidden">
        {/* Desktop sidebar — fixed width, full height, no gap above logo */}
        <aside className="hidden lg:flex w-[280px] shrink-0 flex-col">
          <Sidebar active={activeId} onNavigate={navigate} powerMode={powerMode} />
        </aside>

        {/* Mobile FAB */}
        <motion.div initial={false} animate={{ scale: mobileNavOpen ? 0.92 : 1 }} className="lg:hidden fixed bottom-6 left-6 z-[70]">
          <button
            onClick={() => setMobileNavOpen(!mobileNavOpen)}
            className={`w-[60px] h-[60px] rounded-full flex items-center justify-center shadow-[0_12px_32px_rgba(15,31,61,0.28)] border-2 backdrop-blur-xl ${isLow ? 'bg-[#111827] border-[#374151] text-[#E2E8F0]' : 'bg-[#0F1F3D] text-white border-white/20'}`}
          >
            <motion.div animate={{ rotate: mobileNavOpen ? 90 : 0 }} transition={{ duration: 0.22 }}>{mobileNavOpen ? <X size={24}/> : <Menu size={24}/>}</motion.div>
          </button>
        </motion.div>

        {/* Mobile drawer */}
        <AnimatePresence>
          {mobileNavOpen && (
            <>
              <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="lg:hidden fixed inset-0 z-[65] bg-[#0F1F3D]/30 backdrop-blur-[12px]" onClick={()=>setMobileNavOpen(false)} />
              <motion.div initial={{ x: -300, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: -300, opacity: 0 }} transition={{ type: "spring", damping: 30, stiffness: 320 }} className="lg:hidden fixed left-0 top-0 bottom-0 w-[300px] z-[70] bg-white border-r border-[#E2E6EE] shadow-[0_20px_80px_rgba(15,31,61,0.3)] flex flex-col">
                <div className="px-5 py-5 border-b border-[#E2E6EE] flex items-center gap-3 bg-[#F8FAFC] shrink-0">
                  <div className="w-[42px] h-[42px] rounded-[12px] bg-[#0F1F3D] flex items-center justify-center text-white font-bold text-[13px]">VS</div>
                  <div><div className="font-sans font-bold text-[13px] tracking-[0.08em] uppercase">Vespera Grid</div><div className="font-mono text-[10px] text-[#334155] font-bold">NATIONAL OS v1.0</div></div>
                  <button onClick={()=>setMobileNavOpen(false)} className="ml-auto p-2 rounded-[10px] bg-[#F8F9FB] border border-[#E2E6EE]"><X size={16}/></button>
                </div>
                <div className="flex-1 overflow-y-auto p-3.5 space-y-1.5">
                  {[
                    { id: 'overview', label: 'Command Overview', path: '/' },
                    { id: 'ledger', label: 'Salt Ledger', path: '/ledger' },
                    { id: 'dispatch', label: 'Monsoon Dispatch', path: '/dispatch' },
                    { id: 'sync', label: 'Sync Lab', path: '/sync-lab' },
                    { id: 'architecture', label: 'Technical Brief', path: '/architecture' },
                  ].map(it => {
                    const act = activeId===it.id;
                    return <button key={it.id} onClick={()=>navigate(it.path)} className={`w-full text-left px-4 py-3 rounded-[12px] font-sans text-[14px] font-bold flex items-center justify-between border transition-all ${act ? 'bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE] shadow-[0_2px_8px_rgba(37,99,235,0.12)]' : 'bg-white text-[#334155] border-transparent hover:border-[#E2E6EE] hover:bg-[#F8F9FB]'}`}>{it.label}{act && <span className="w-2 h-2 rounded-full bg-[#1D4ED8]" />}</button>;
                  })}
                </div>
              </motion.div>
            </>
          )}
        </AnimatePresence>

        {/* Main content — fills empty space with balanced padding */}
        <main className={`flex-1 min-w-0 overflow-y-auto ${isLow ? 'bg-[#0B1120]' : 'bg-[#F8FAFB]'}`}>
          <div className="max-w-[1600px] mx-auto p-4 md:p-6 lg:p-7 pb-[100px] lg:pb-7">
            <AnimatePresence mode="wait">
              <motion.div key={activeId} initial={isLow ? { opacity: 1 } : { opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={isLow ? { opacity: 1 } : { opacity: 0, y: -8 }} transition={{ duration: isLow ? 0 : 0.4, ease: [0.16,1,0.3,1] }}>
                {renderPage()}
              </motion.div>
            </AnimatePresence>
          </div>
        </main>
      </div>

      <footer className={`border-t px-6 py-3.5 flex flex-wrap items-center justify-between gap-3 font-mono text-[10px] shrink-0 ${isLow ? 'bg-[#0B1120] border-[#1F2937] text-[#94A3B8]' : 'bg-white border-[#E2E6EE] text-[#334155]'}`}>
        <span className="flex items-center gap-2 font-medium"><span className="w-2 h-2 rounded-full bg-[#2563EB] animate-pulse-soft" /> Vespera Grid · Salt-Backed VSL · SHA-256 · Monsoon Resilient · High Contrast · No Overlap</span>
        <span className="hidden md:flex items-center gap-2"><span className="px-2.5 py-1 rounded-full bg-[#F8FAFC] border border-[#E2E6EE] font-bold">:4000 API</span><span className="px-2.5 py-1 rounded-full bg-[#F8FAFC] border border-[#E2E6EE] font-bold">:5173 UI</span><span className="px-2.5 py-1 rounded-full bg-[#EFF6FF] border-[#BFDBFE] text-[#1D4ED8] font-bold">Offline-First · Professional</span></span>
      </footer>
    </div>
  );
}

export default function App() {
  return <InfraProvider><AppContent /></InfraProvider>;
}
