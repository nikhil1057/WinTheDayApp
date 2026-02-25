/**
 * Expo Notifications - block reminders per PRD §5.5
 * Block start: 15 min before each scheduled block
 * End-of-day nudge: 1 hour before sleep if blocks incomplete
 * Permission request is handled explicitly in Settings.
 */

import { useEffect } from 'react';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import type { ScheduleBlock } from '@/lib/schedule';

Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowAlert: true,
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: false,
  }),
});

async function hasPermission(): Promise<boolean> {
  const { status } = await Notifications.getPermissionsAsync();
  return status === 'granted';
}

async function ensureAndroidChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync('default', {
    name: 'Default',
    importance: Notifications.AndroidImportance.DEFAULT,
  });
}

function parseTime(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return (h ?? 0) * 60 + (m ?? 0);
}

export function useNotifications(
  schedule: ScheduleBlock[],
  sleepTime: string,
  hasIncompleteBlocks: boolean,
  notificationsEnabledByBlock: Record<string, boolean>,
  permissionGranted: boolean
) {
  useEffect(() => {
    if (schedule.length === 0 || !permissionGranted) return;

    let mounted = true;

    async function scheduleNotifications() {
      const granted = await hasPermission();
      if (!granted || !mounted) return;
      await ensureAndroidChannel();
      if (!mounted) return;

      await Notifications.cancelAllScheduledNotificationsAsync();
 
      const now = new Date();
      const nowMins = now.getHours() * 60 + now.getMinutes();

      for (const block of schedule) {
        if (!notificationsEnabledByBlock[block.id]) continue;
        const startMins = parseTime(block.startTime);
        const reminderMins = startMins - 15;
        if (reminderMins >= 0 && reminderMins > nowMins) {
          const date = new Date();
          date.setHours(Math.floor(reminderMins / 60), reminderMins % 60, 0, 0);
          await Notifications.scheduleNotificationAsync({
            content: {
              title: `${block.label}`,
              body: `Starting in 15 minutes at ${block.startTime}`,
            },
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.DATE,
              date,
            },
          });
        }
      }

      if (hasIncompleteBlocks) {
        const [sleepH, sleepM] = sleepTime.split(':').map(Number);
        const sleepMins = (sleepH ?? 23) * 60 + (sleepM ?? 0);
        const nudgeMins = sleepMins - 60;
        if (nudgeMins >= 0 && nudgeMins > nowMins) {
          const date = new Date();
          date.setHours(Math.floor(nudgeMins / 60), nudgeMins % 60, 0, 0);
          await Notifications.scheduleNotificationAsync({
            content: {
              title: "You've got this",
              body: 'Almost bedtime — any blocks left to complete?',
            },
            trigger: {
              type: Notifications.SchedulableTriggerInputTypes.DATE,
              date,
            },
          });
        }
      }
    }

    scheduleNotifications();
    return () => {
      mounted = false;
    };
  }, [schedule, sleepTime, hasIncompleteBlocks, notificationsEnabledByBlock, permissionGranted]);
}
