import Storage from 'expo-sqlite/kv-store';
import * as Notify from 'expo-notifications';
import { createEventInCalendarAsync } from 'expo-calendar/legacy';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { Platform } from 'react-native';
import { Data, Shift, plan, reminders } from './model';

export const storage = Storage;
Notify.setNotificationHandler({
  handleNotification: async () => ({
    shouldPlaySound: true,
    shouldSetBadge: false,
    shouldShowBanner: true,
    shouldShowList: true,
  }),
});
async function channel() {
  if (Platform.OS === 'android')
    await Notify.setNotificationChannelAsync('shifts', {
      name: 'Shift reminders',
      importance: Notify.AndroidImportance.HIGH,
      sound: 'default',
    });
}
export async function enableAlerts() {
  await channel();
  if (!(await Notify.requestPermissionsAsync()).granted)
    throw Error('Notifications are blocked. Enable them in phone settings first.');
}
export async function reconcile(data: Data) {
  const pending = await Notify.getAllScheduledNotificationsAsync();
  const active = pending.filter((n) => n.identifier.startsWith('roster-'));
  const upcoming = reminders(data, new Date());
  if (data.prefs.alerts) {
    await channel();
    if (!(await Notify.getPermissionsAsync()).granted)
      throw Error('Reminders are blocked by your phone. Check notification settings.');
  }
  const next = upcoming.map((r) => ({ ...r, key: 'roster-' + r.id + '-' + Number(r.at) }));
  const kept = new Set<string>();
  for (const old of active) {
    if (
      next.some(
        (r) => r.key === old.identifier && old.content.body === r.body && old.content.title === r.title,
      )
    )
      kept.add(old.identifier);
    else await Notify.cancelScheduledNotificationAsync(old.identifier);
  }
  for (const r of next)
    if (!kept.has(r.key) && +r.at > Date.now()) {
      await Notify.scheduleNotificationAsync({
        identifier: r.key,
        content: { title: r.title, body: r.body, sound: 'default' },
        trigger: { type: Notify.SchedulableTriggerInputTypes.DATE, date: r.at, channelId: 'shifts' },
      });
    }
}
export async function calendar(day: string, s: Shift, data: Data) {
  const { start, end } = plan(day, s, data.prefs);
  await createEventInCalendarAsync({
    title: s.name + ' shift',
    startDate: start,
    endDate: end,
    notes: s.note || '',
  });
}
export async function sendFile(name: string, text: string) {
  if (!(await Sharing.isAvailableAsync())) throw Error('Sharing is unavailable on this device.');
  const file = new File(Paths.cache, name);
  file.create({ overwrite: true });
  file.write(text);
  await Sharing.shareAsync(file.uri, { mimeType: 'application/json', UTI: 'public.json' });
}
