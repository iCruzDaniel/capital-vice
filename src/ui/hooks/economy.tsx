import { createContext, useContext } from 'react';

import type {
  ActivityPatch,
  DashboardData,
  EconomyService,
  NewActivityInput,
  RegisterResult,
} from '@core/contracts';
import type { Activity, Millis, Weight } from '@core/types';

export interface EconomyContextValue {
  ready: boolean;
  error: string | null;
  dashboard: DashboardData | null;
  service: EconomyService | null;
  refresh: () => Promise<void>;
  registerGain: (activityId: string, qty: number) => Promise<RegisterResult>;
  registerSpend: (activityId: string, qty: number) => Promise<RegisterResult>;
  createActivity: (input: NewActivityInput) => Promise<void>;
  updateActivity: (id: string, patch: ActivityPatch) => Promise<Activity>;
  changeWeight: (activityId: string, weight: Weight) => Promise<void>;
  editTransaction: (txId: string, patch: { qty?: number; timestamp?: Millis }) => Promise<void>;
  deleteTransaction: (txId: string) => Promise<void>;
}

export const EconomyContext = createContext<EconomyContextValue | null>(null);

export function useEconomy(): EconomyContextValue {
  const value = useContext(EconomyContext);
  if (!value) {
    throw new Error('useEconomy debe usarse dentro de <AppProvider>.');
  }
  return value;
}
