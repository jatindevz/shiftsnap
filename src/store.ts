import { create } from 'zustand';
import { Data, defaults, readData, today } from './model';
import { storage, reconcile } from './device';
export type Tab = 'Home' | 'Calendar' | 'Pay' | 'More';
type Screen =
  'shift' | 'import' | 'preferences' | 'templates' | 'history' | 'rates' | 'partner' | 'backup' | 'alerts';
type App = {
  data: Data;
  tab: Tab;
  day: string;
  modal?: Screen;
  sample?: boolean;
  msg: string;
  notice: string;
  now: Date;
};
const k = 'planner-v1';
let initial = defaults(),
  issue = '';
try {
  const saved = storage.getItemSync(k);
  if (saved) initial = readData(JSON.parse(saved));
} catch (e) {
  issue = 'Could not read local data. Restore a backup to continue.';
}
export const useApp = create<App>(() => ({
  data: initial,
  tab: 'Home',
  day: today(),
  msg: '',
  notice: issue,
  now: new Date(),
}));
export const set = useApp.setState;
export const get = useApp.getState;
export const open = (modal?: Screen, day?: string) =>
  set({ modal, sample: day === 'sample', day: day && day !== 'sample' ? day : get().day, msg: '' });
export const tab = (tab: Tab, day?: string) =>
  set({ modal: undefined, day: day || get().day, tab, msg: '' });
let timer: ReturnType<typeof setTimeout>;
export function toast(msg: string) {
  set({ msg });
  clearTimeout(timer);
  timer = setTimeout(() => {
    if (get().msg === msg) set({ msg: '' });
  }, 4000);
}
export function failure(e: unknown) {
  toast(e instanceof Error ? e.message.slice(0, 170) : 'Operation failed. Please try again.');
}
let queue = Promise.resolve();
export function syncAlerts() {
  queue = queue
    .then(async () => {
      await reconcile(get().data);
      if (!issue) set({ notice: '' });
    })
    .catch(() => set({ notice: 'Check notification access. Some reminders could not be scheduled.' }));
}
export function commit(data: Data, msg = 'Saved', close = true, restore = false) {
  if (issue && !restore) {
    toast(issue);
    return false;
  }
  try {
    const validated = readData(data);
    storage.setItemSync(k, JSON.stringify(validated));
    issue = '';
    set({ data: validated, ...(close ? { modal: undefined } : {}) });
    syncAlerts();
    if (msg) toast(msg);
    return true;
  } catch {
    toast('Unable to save. Check your inputs and storage space.');
    return false;
  }
}
