import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { NetworkMode, PowerMode, Island } from '../types';
import { setNetworkMode as setApiNetworkMode } from '../lib/api';
import { getQueue, getQueueBytes } from '../lib/offlineDb';
import { syncNow } from '../lib/syncEngine';
import { FALLBACK_ISLANDS } from '../lib/fallbackData';

interface InfraContextType {
  activeIslandId: string;
  setActiveIslandId: (id: string) => void;
  islands: Island[];
  setIslands: (is: Island[]) => void;
  activeIsland: Island | null;
  networkMode: NetworkMode;
  setNetworkMode: (m: NetworkMode) => void;
  powerMode: PowerMode;
  setPowerMode: (m: PowerMode) => void;
  pendingCount: number;
  pendingBytes: number;
  refreshQueue: () => Promise<void>;
  syncNow: () => Promise<any>;
  isSyncing: boolean;
}

const InfraContext = createContext<InfraContextType | null>(null);

export function InfraProvider({ children }: { children: ReactNode }) {
  const [activeIslandId, setActiveIslandIdState] = useState<string>(() => {
    return localStorage.getItem('vespera_active_island') || 'port-vespera';
  });
  const [islands, setIslands] = useState<Island[]>(() => {
    // Immediate fallback prevents blank map bug
    return FALLBACK_ISLANDS;
  });
  const [networkMode, setNetworkModeState] = useState<NetworkMode>(() => {
    return (localStorage.getItem('vespera_network') as NetworkMode) || 'Online';
  });
  const [powerMode, setPowerModeState] = useState<PowerMode>(() => {
    return (localStorage.getItem('vespera_power') as PowerMode) || 'Standard';
  });
  const [pendingCount, setPendingCount] = useState(0);
  const [pendingBytes, setPendingBytes] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);

  const activeIsland = islands.find(i => i.id === activeIslandId) || islands[2] || FALLBACK_ISLANDS[2] || null;

  const setActiveIslandId = (id: string) => {
    setActiveIslandIdState(id);
    localStorage.setItem('vespera_active_island', id);
  };

  const setNetworkMode = async (m: NetworkMode) => {
    setNetworkModeState(m);
    localStorage.setItem('vespera_network', m);
    setApiNetworkMode(m);

    if ((m === 'Online' || m === 'Monsoon 2G')) {
      const queue = await getQueue();
      if (queue.length > 0) {
        setTimeout(async () => {
          setIsSyncing(true);
          await syncNow(activeIslandId);
          await refreshQueue();
          setIsSyncing(false);
          window.dispatchEvent(new CustomEvent('vespera-sync-completed'));
        }, m === 'Monsoon 2G' ? 1300 : 200);
      }
    }
  };

  const setPowerMode = (m: PowerMode) => {
    setPowerModeState(m);
    localStorage.setItem('vespera_power', m);
    document.documentElement.setAttribute('data-power-mode', m);
    if (m === 'Solar Low-Power') {
      document.documentElement.classList.add('low-power');
    } else {
      document.documentElement.classList.remove('low-power');
    }
  };

  const refreshQueue = async () => {
    const q = await getQueue();
    const bytes = await getQueueBytes();
    setPendingCount(q.length);
    setPendingBytes(bytes);
  };

  const doSyncNow = async () => {
    if (networkMode === 'Offline') {
      // Even in offline UI, attempt will fail — keep queue visible
      return { success: false, error: 'Offline mode — cannot sync until Online' };
    }
    setIsSyncing(true);
    try {
      const res = await syncNow(activeIslandId);
      await refreshQueue();
      window.dispatchEvent(new CustomEvent('vespera-sync-completed', { detail: res }));
      return res;
    } catch (e:any) {
      return { success: false, error: e.message };
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    setApiNetworkMode(networkMode);
    setPowerMode(powerMode);
    refreshQueue();
    const interval = setInterval(refreshQueue, 3000);
    return () => clearInterval(interval);
  }, []);

  return (
    <InfraContext.Provider value={{
      activeIslandId,
      setActiveIslandId,
      islands,
      setIslands,
      activeIsland,
      networkMode,
      setNetworkMode,
      powerMode,
      setPowerMode,
      pendingCount,
      pendingBytes,
      refreshQueue,
      syncNow: doSyncNow,
      isSyncing,
    }}>
      {children}
    </InfraContext.Provider>
  );
}

export function useInfra() {
  const ctx = useContext(InfraContext);
  if (!ctx) throw new Error('useInfra must be within InfraProvider');
  return ctx;
}
