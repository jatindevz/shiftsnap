import { Data, Shift, plan } from './model';
// Keep public demo schedules scoped to a single tab, including the embedded view.
const browserStore = () => (process.env.EXPO_PUBLIC_PORTFOLIO === '1' ? sessionStorage : localStorage);
export const storage = {
  getItemSync: (k: string) => browserStore().getItem(k),
  setItemSync: (k: string, s: string) => browserStore().setItem(k, s),
};
export async function enableAlerts() {
  throw Error('Install the Android app for scheduled reminders.');
}
export async function reconcile(data: Data) {}
export function sendFile(name: string, text: string) {
  const url = URL.createObjectURL(
    new Blob([text], { type: name.endsWith('.ics') ? 'text/calendar' : 'application/json' }),
  );
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
export async function calendar(day: string, s: Shift, data: Data) {
  const { start, end } = plan(day, s, data.prefs);
  const stamp = (d: Date) => d.toISOString().replace(/[-:]/g, '').slice(0, 15) + 'Z';
  sendFile(
    'shift-' + day + '.ics',
    [
      'BEGIN:VCALENDAR',
      'VERSION:2.0',
      'PRODID:-//ShiftSnap//EN',
      'BEGIN:VEVENT',
      'UID:' + day + '@shiftsnap',
      'DTSTAMP:' + stamp(new Date()),
      'DTSTART:' + stamp(start),
      'DTEND:' + stamp(end),
      'SUMMARY:' + s.name.replace(/[\r\n,;\\]/g, ' ') + ' shift',
      'END:VEVENT',
      'END:VCALENDAR',
      '',
    ].join('\r\n'),
  );
}
