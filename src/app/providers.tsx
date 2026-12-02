import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { DEFAULT_CONFIG } from '@core/config';
import type { Activity, ConfigSistema, Weight } from '@core/types';
import type {
  ActivityPatch,
  DashboardData,
  EconomyService,
  NewActivityInput,
  RegisterResult,
} from '@core/contracts';
import { createEconomyService, openAppDatabase } from '@data/index';
import { EconomyContext, type EconomyContextValue } from '@ui/hooks/economy';

interface AppContextValue {
  config: ConfigSistema;
}

const AppContext = createContext<AppContextValue>({ config: DEFAULT_CONFIG });

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dashboard, setDashboard] = useState<DashboardData | null>(null);
  const [service, setService] = useState<EconomyService | null>(null);

  const serviceRef = useRef<EconomyService | null>(null);
  const aliveRef = useRef(true);

  const refresh = useCallback(async () => {
    const current = serviceRef.current;
    if (!current) return;
    const next = await current.getDashboard();
    if (aliveRef.current) setDashboard(next);
  }, []);

  const requireService = useCallback((): EconomyService => {
    const current = serviceRef.current;
    if (!current) throw new Error('La economía todavía no está lista.');
    return current;
  }, []);

  const registerGain = useCallback(
    async (activityId: string, qty: number): Promise<RegisterResult> => {
      const result = await requireService().registerGain({ activityId, qty });
      await refresh();
      return result;
    },
    [refresh, requireService],
  );

  const registerSpend = useCallback(
    async (activityId: string, qty: number): Promise<RegisterResult> => {
      const result = await requireService().registerSpend({ activityId, qty });
      await refresh();
      return result;
    },
    [refresh, requireService],
  );

  const createActivity = useCallback(
    async (input: NewActivityInput): Promise<void> => {
      await requireService().createActivity(input);
      await refresh();
    },
    [refresh, requireService],
  );

  const updateActivity = useCallback(
    async (id: string, patch: ActivityPatch): Promise<Activity> => {
      const updated = await requireService().updateActivity(id, patch);
      await refresh();
      return updated;
    },
    [refresh, requireService],
  );

  const changeWeight = useCallback(
    async (activityId: string, weight: Weight): Promise<void> => {
      await requireService().changeWeight(activityId, weight);
      await refresh();
    },
    [refresh, requireService],
  );

  const editTransaction = useCallback(
    async (txId: string, patch: { qty?: number; timestamp?: number }): Promise<void> => {
      await requireService().editTransaction(txId, patch);
      await refresh();
    },
    [refresh, requireService],
  );

  const deleteTransaction = useCallback(
    async (txId: string): Promise<void> => {
      await requireService().deleteTransaction(txId);
      await refresh();
    },
    [refresh, requireService],
  );

  useEffect(() => {
    aliveRef.current = true;
    let opened: EconomyService | null = null;

    void (async () => {
      try {
        const db = await openAppDatabase();
        const created = createEconomyService(db);
        await created.initialize();
        const data = await created.getDashboard();
        if (!aliveRef.current) {
          await created.close();
          return;
        }
        opened = created;
        serviceRef.current = created;
        setService(created);
        setDashboard(data);
        setReady(true);
      } catch (cause) {
        if (aliveRef.current) {
          setError(cause instanceof Error ? cause.message : String(cause));
        }
      }
    })();

    return () => {
      aliveRef.current = false;
      serviceRef.current = null;
      const current = opened;
      if (current) void current.close();
    };
  }, []);

  const economyValue = useMemo<EconomyContextValue>(
    () => ({
      ready,
      error,
      dashboard,
      service,
      refresh,
      registerGain,
      registerSpend,
      createActivity,
      updateActivity,
      changeWeight,
      editTransaction,
      deleteTransaction,
    }),
    [
      ready,
      error,
      dashboard,
      service,
      refresh,
      registerGain,
      registerSpend,
      createActivity,
      updateActivity,
      changeWeight,
      editTransaction,
      deleteTransaction,
    ],
  );

  const appValue = useMemo<AppContextValue>(() => ({ config: DEFAULT_CONFIG }), []);

  return (
    <AppContext.Provider value={appValue}>
      <EconomyContext.Provider value={economyValue}>{children}</EconomyContext.Provider>
    </AppContext.Provider>
  );
}

export function useApp() {
  return useContext(AppContext);
}
