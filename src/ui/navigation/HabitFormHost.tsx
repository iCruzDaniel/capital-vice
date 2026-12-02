import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as Notifications from 'expo-notifications';

import type { ActivityKind } from '@core/types';

import {
  configureNotificationHandler,
  ensureWeightChannel,
  getLastWeightPayload,
  readWeightPayload,
  requestNotificationPermission,
  syncWeightReminders,
} from '../../app/notifications';
import { HabitFormScreen, type HabitFormMode } from '../screens/HabitFormScreen';
import { useEconomy } from '../hooks/economy';

export interface HabitFormRequest {
  mode: HabitFormMode;
  activityId?: string;
  defaultKind?: ActivityKind;
}

interface HabitFormContextValue {
  openHabitForm: (request: HabitFormRequest) => void;
}

const HabitFormContext = createContext<HabitFormContextValue | null>(null);

export function useHabitForm(): HabitFormContextValue {
  const value = useContext(HabitFormContext);
  if (!value) throw new Error('useHabitForm debe usarse dentro de <HabitFormProvider>.');
  return value;
}

export function HabitFormProvider({ children }: { children: React.ReactNode }) {
  const eco = useEconomy();
  const [request, setRequest] = useState<HabitFormRequest | null>(null);
  const syncedSignature = useRef<string | null>(null);

  const openHabitForm = useCallback((next: HabitFormRequest) => setRequest(next), []);
  const close = useCallback(() => setRequest(null), []);

  useEffect(() => {
    configureNotificationHandler();
    let subscription: Notifications.EventSubscription | null = null;

    void (async () => {
      await ensureWeightChannel();
      const payload = await getLastWeightPayload();
      if (payload) setRequest({ mode: 'editWeight', activityId: payload });
      subscription = Notifications.addNotificationResponseReceivedListener((response) => {
        const activityId = readWeightPayload(response);
        if (activityId) setRequest({ mode: 'editWeight', activityId });
      });
    })().catch((cause) => {
      console.warn('[notifications] no se pudo preparar el recordatorio', cause);
    });

    return () => {
      subscription?.remove();
    };
  }, []);

  const signature = useMemo(() => {
    const list = eco.dashboard?.activities ?? [];
    return list
      .filter((activity) => !activity.archived)
      .map((activity) => activity.id)
      .join('|');
  }, [eco.dashboard]);

  useEffect(() => {
    if (!eco.ready || !eco.dashboard) return;
    if (syncedSignature.current === signature) return;
    syncedSignature.current = signature;
    const activities = eco.dashboard.activities;
    void (async () => {
      try {
        const granted = await requestNotificationPermission();
        if (!granted) return;
        await syncWeightReminders(activities);
      } catch (cause) {
        console.warn('[notifications] no se pudo programar el recordatorio mensual', cause);
      }
    })();
  }, [eco.ready, eco.dashboard, signature]);

  const value = useMemo<HabitFormContextValue>(() => ({ openHabitForm }), [openHabitForm]);

  return (
    <HabitFormContext.Provider value={value}>
      {children}
      {request ? (
        <HabitFormScreen
          mode={request.mode}
          activityId={request.activityId}
          defaultKind={request.defaultKind}
          onClose={close}
          onSaved={close}
        />
      ) : null}
    </HabitFormContext.Provider>
  );
}
