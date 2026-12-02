import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

import type { ActivityView } from '@core/contracts';

export const WEIGHT_CHANNEL_ID = 'peso-mensual';
export const WEIGHT_NOTIFICATION_TYPE = 'monthly-weight';
const REMINDER_HOUR = 10;
const REMINDER_DAY = 1;

export interface WeightReminderPayload {
  activityId: string;
}

/** Shows the banner while the app is foregrounded too. */
export function configureNotificationHandler() {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

export async function ensureWeightChannel(): Promise<void> {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(WEIGHT_CHANNEL_ID, {
    name: 'Revisión mensual de peso',
    importance: Notifications.AndroidImportance.DEFAULT,
    sound: null,
  });
}

export async function requestNotificationPermission(): Promise<boolean> {
  const current = await Notifications.getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain) return false;
  const next = await Notifications.requestPermissionsAsync();
  return next.granted;
}

function isWeightReminder(request: Notifications.NotificationRequest): boolean {
  return request.content.data?.type === WEIGHT_NOTIFICATION_TYPE;
}

/**
 * One monthly reminder per active habit. Idempotent: pending reminders are
 * rebuilt from the current habit list, so archiving a habit drops its reminder.
 */
export async function syncWeightReminders(activities: ActivityView[]): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled.filter(isWeightReminder).map((request) => Notifications.cancelScheduledNotificationAsync(request.identifier)),
  );

  const active = activities.filter((activity) => !activity.archived);
  await Promise.all(
    active.map((activity) =>
      Notifications.scheduleNotificationAsync({
        identifier: `weight-${activity.id}`,
        content: {
          title: `Ajusta el peso de «${activity.name}»`,
          body: 'Un mes más. ¿Sigue costándote lo mismo o ya es rutina? Toca para revisar su peso.',
          data: { type: WEIGHT_NOTIFICATION_TYPE, activityId: activity.id },
        },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.MONTHLY,
          day: REMINDER_DAY,
          hour: REMINDER_HOUR,
          minute: 0,
          channelId: WEIGHT_CHANNEL_ID,
        },
      }),
    ),
  );
}

/** Dev-only shortcut: fires the same reminder 10 seconds from now. */
export async function scheduleTestReminder(activityId: string, name: string): Promise<void> {
  const scheduled = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((request) => request.identifier === `test-weight-${activityId}`)
      .map((request) => Notifications.cancelScheduledNotificationAsync(request.identifier)),
  );
  await Notifications.scheduleNotificationAsync({
    identifier: `test-weight-${activityId}`,
    content: {
      title: `Ajusta el peso de «${name}»`,
      body: 'Recordatorio de prueba: llega en 10 segundos. Toca para revisar su peso.',
      data: { type: WEIGHT_NOTIFICATION_TYPE, activityId },
    },
    trigger: {
      type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 10,
      channelId: WEIGHT_CHANNEL_ID,
    },
  });
}

export function readWeightPayload(response: Notifications.NotificationResponse | null): string | null {
  const data = response?.notification.request.content.data as Partial<WeightReminderPayload> & { type?: string };
  if (!data || data.type !== WEIGHT_NOTIFICATION_TYPE) return null;
  return typeof data.activityId === 'string' ? data.activityId : null;
}

export async function getLastWeightPayload(): Promise<string | null> {
  const response = await Notifications.getLastNotificationResponseAsync();
  const activityId = readWeightPayload(response);
  if (response) await Notifications.clearLastNotificationResponseAsync();
  return activityId;
}
