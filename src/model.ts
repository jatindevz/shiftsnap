import { z } from 'zod';

export const weekdays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
export const months = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];
export const pad = (n: number) => String(n).padStart(2, '0');
export const key = (date: Date) =>
  date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
export const date = (id: string) => new Date(+id.slice(0, 4), +id.slice(5, 7) - 1, +id.slice(8, 10), 12);
export const today = () => key(new Date());
export const plus = (id: string, days: number) => {
  const d = date(id);
  d.setDate(d.getDate() + days);
  return key(d);
};
export const weekday = (id: string) => (date(id).getDay() + 6) % 7;
export const monday = (id: string) => plus(id, -weekday(id));
export const first = (id: string) => id.slice(0, 7) + '-01';
export const shiftMonth = (id: string, offset: number) => {
  let d = date(first(id));
  d.setMonth(d.getMonth() + offset);
  return key(d);
};
export const dayTitle = (id: string) =>
  weekdays[weekday(id)] + ', ' + date(id).getDate() + ' ' + months[date(id).getMonth()].slice(0, 3);
export const monthTitle = (id: string) => months[date(id).getMonth()] + ' ' + date(id).getFullYear();
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export const monthDays = (id: string) =>
  range(date(plus(shiftMonth(id, 1), -1)).getDate()).map((i) => plus(first(id), i));
export const time = (v: number) => {
  v = ((v % 1440) + 1440) % 1440;
  return pad(Math.floor(v / 60)) + ':' + pad(v % 60);
};
export const minutes = (s: string) =>
  /^(?:[01]?\d|2[0-3]):[0-5]\d$/.test(s) ? 60 * Number(s.split(':')[0]) + Number(s.slice(-2)) : NaN;
export function at(id: string, m: number) {
  const d = date(id);
  d.setHours(0, m, 0, 0);
  return d;
}
export const when = (d: Date) =>
  weekdays[(d.getDay() + 6) % 7] + ' ' + time(d.getHours() * 60 + d.getMinutes());
export const span = (mins: number) =>
  [mins >= 60 ? Math.floor(mins / 60) + 'h' : '', mins % 60 ? (mins % 60) + 'm' : '']
    .filter(Boolean)
    .join(' ') || '0m';
export const cash = (n: number) => '₹' + (Math.round(n) || 0).toLocaleString('en-IN');
export const validDate = (s: string) => /^20\d\d-\d\d-\d\d$/.test(s) && key(date(s)) === s;
const dayKey = z.string().refine(validDate);
const amount = z.number().min(0).max(100000000);
const int = (max: number) => z.number().int().min(0).max(max);
const code = z.string().regex(/^[A-Z0-9_-]{1,8}$/);
export const kinds = ['morning', 'day', 'evening', 'night', 'off', 'unpaid'] as const;
const template = z.object({
  code,
  name: z.string().min(1).max(36),
  kind: z.enum(kinds),
  start: int(1439),
  end: int(1439),
});
export type Template = z.infer<typeof template>;
export const working = (t: Template) => !['off', 'unpaid'].includes(t.kind);
export const duration = (t: Template) => (working(t) ? (t.end - t.start + 1440) % 1440 : 0);
export const hours = (t: Template) =>
  !working(t) ? t.name : time(t.start) + ' – ' + time(t.end) + (t.end < t.start ? ' +1' : '');
const shift = template.extend({
  note: z.string().max(300).optional(),
  overtime: int(720).optional(),
  pickup: z.number().int().min(-1440).max(1439).optional(),
  travel: int(720).optional(),
  lead: int(720).optional(),
});
export type Shift = z.infer<typeof shift>;
const record = z.record(dayKey, shift);
const settings = z.object({
  name: z.string().max(36),
  travel: int(720),
  lead: int(720),
  cutoff: int(10080),
  alerts: z.boolean(),
  monthly: amount,
  hourly: amount,
  night: amount,
  weekend: amount,
  ot: amount,
  leave: amount,
});
export type Settings = z.infer<typeof settings>;
const change = z.object({ day: dayKey, before: shift.optional(), after: shift.optional() });
export type Change = z.infer<typeof change>;
const log = z.object({ ts: z.number(), source: z.string(), changes: z.array(change) });
export const availability = z.object({
  format: z.literal('shiftsnap-availability-1'),
  name: z.string().max(36),
  shifts: z.record(dayKey, template.extend({ workMinutes: int(2160).optional() })),
});
const dataSchema = z.object({
  v: z.literal(1),
  prefs: settings,
  templates: z.array(template).min(1).max(100),
  shifts: record,
  logs: z.array(log).max(100),
  partner: availability.nullable(),
  paid: z.record(z.string(), amount),
});
export type Data = z.infer<typeof dataSchema>;
export const defaults = (): Data => ({
  v: 1,
  templates: [
    { code: 'M', kind: 'morning', name: 'Morning', start: 360, end: 840 },
    { code: 'D', kind: 'day', name: 'Day', start: 480, end: 960 },
    { code: 'E', kind: 'evening', name: 'Evening', start: 840, end: 1320 },
    { code: 'N', kind: 'night', name: 'Night', start: 1320, end: 360 },
    { code: 'OFF', kind: 'off', name: 'Day off', start: 0, end: 0 },
    { code: 'L', kind: 'unpaid', name: 'Unpaid leave', start: 0, end: 0 },
  ],
  prefs: {
    name: '',
    travel: 90,
    lead: 30,
    cutoff: 0,
    alerts: false,
    monthly: 0,
    hourly: 0,
    night: 0,
    weekend: 0,
    ot: 0,
    leave: 0,
  },
  shifts: {},
  logs: [],
  paid: {},
  partner: null,
});
export function readData(value: unknown) {
  const d = dataSchema.parse(value);
  if (
    new Set(d.templates.map((t) => t.code)).size !== d.templates.length ||
    [...d.templates, ...Object.values(d.shifts)].some((t) => working(t) && !duration(t))
  )
    throw Error('Invalid shift definitions.');
  return d;
}
export function plan(day: string, s: Shift, p: Settings) {
  const start = at(day, s.start),
    end = at(day, s.start + duration(s) + (s.overtime ?? 0));
  const travel = s.travel ?? p.travel,
    lead = s.lead ?? p.lead;
  const depart = new Date(+start - travel * 60000);
  const pickup = s.pickup == null ? null : at(day, s.pickup);
  const conflict = !!pickup && +pickup > +depart;
  const leave = pickup && !conflict ? pickup : depart;
  const remind = new Date(+leave - lead * 60000);
  const book = p.cutoff && (!pickup || conflict) ? new Date(+start - p.cutoff * 60000) : null;
  return { start, end, travel, lead, depart, pickup, conflict, leave, remind, book };
}
export function nextShift(data: Data, now: Date) {
  for (const day of Object.keys(data.shifts).sort()) {
    const s = data.shifts[day];
    if (!working(s)) continue;
    const trip = plan(day, s, data.prefs);
    if (trip.end > now) return { day, s, ...trip, live: trip.start <= now };
  }
  return null;
}
export function same(a?: Shift, b?: Shift) {
  if (!a || !b) return a === b;
  const all = new Set([...Object.keys(a), ...Object.keys(b)] as (keyof Shift)[]);
  return [...all].every((k) => a[k] === b[k]);
}
export function revise(data: Data, edits: Record<string, Shift | undefined>, source: string): Data {
  const changes: Change[] = [],
    shifts = { ...data.shifts };
  for (const day of Object.keys(edits).sort()) {
    const before = shifts[day],
      after = edits[day];
    if (!validDate(day)) throw Error('Check the roster dates.');
    if (after && working(after) && !duration(after)) throw Error('Start and end must be different.');
    if (same(before, after)) continue;
    changes.push({ day, before, after });
    if (after) shifts[day] = after;
    else delete shifts[day];
  }
  if (!changes.length) return data;
  return { ...data, shifts, logs: [{ ts: Date.now(), source, changes }, ...data.logs].slice(0, 100) };
}
export function swapTemplate(prev: Shift | undefined, t: Template): Shift {
  return {
    ...t,
    note: prev?.note,
    pickup: prev?.pickup,
    travel: prev?.travel,
    lead: prev?.lead,
    overtime: prev && working(t) && prev.code === t.code ? prev.overtime : undefined,
  };
}
export function overlaps(shifts: Data['shifts'], key: string) {
  const a = shifts[key];
  if (!a || !working(a)) return false;
  return [-2, -1, 1, 2].some((i) => {
    const b = shifts[plus(key, i)];
    return (
      b &&
      working(b) &&
      i * 1440 + b.start < a.start + duration(a) + (a.overtime ?? 0) &&
      i * 1440 + b.start + duration(b) + (b.overtime ?? 0) > a.start
    );
  });
}
export function earnings(d: Data, day: string) {
  const p = d.prefs,
    days = monthDays(day),
    total = { hours: 0, count: 0, nights: 0, weekends: 0, overtime: 0, absent: 0 };
  for (const id of days) {
    const s = d.shifts[id];
    if (!s) continue;
    if (s.kind === 'unpaid') total.absent++;
    if (!working(s)) continue;
    total.count++;
    total.hours += duration(s) / 60;
    total.overtime += (s.overtime ?? 0) / 60;
    if (s.kind === 'night') total.nights++;
    if (weekday(id) >= 5) total.weekends++;
  }
  const lines: [string, number][] = [
    ['Monthly base', p.monthly],
    ['Regular hours', p.hourly * total.hours],
    ['Night allowance', p.night * total.nights],
    ['Weekend bonus', p.weekend * total.weekends],
    ['Overtime', p.ot * total.overtime],
    ['Unpaid leave', -p.leave * total.absent],
  ];
  return { ...total, lines, gross: Math.round(lines.reduce((sum, [, n]) => sum + n, 0)) };
}
export function availabilityFor(data: Data, id: string) {
  const shifts: Record<string, Template & { workMinutes: number }> = {};
  for (const day of [plus(first(id), -1), ...monthDays(id)]) {
    const s = data.shifts[day];
    if (s)
      shifts[day] = {
        code: working(s) ? 'W' : 'OFF',
        name: working(s) ? 'Work' : 'Off',
        kind: working(s) ? 'day' : 'off',
        start: s.start,
        end: (s.end + (s.overtime ?? 0)) % 1440,
        workMinutes: duration(s) + (s.overtime ?? 0),
      };
  }
  return availability.parse({
    format: 'shiftsnap-availability-1',
    name: data.prefs.name || 'Partner',
    shifts,
  });
}
export function sharedWindows(d: Data, day: string) {
  const partner = d.partner?.shifts;
  if (!partner?.[day] || !d.shifts[day]) return [];
  let free = [[360, 1320]];
  for (const roster of [d.shifts, partner]) {
    for (const off of [-1, 0]) {
      const s = roster[plus(day, off)];
      if (!s || !working(s)) continue;
      const from = off * 1440 + s.start,
        to =
          from +
          ('workMinutes' in s && s.workMinutes != null
            ? s.workMinutes
            : duration(s) + ('overtime' in s ? Number(s.overtime ?? 0) : 0));
      free = free
        .flatMap(([a, b]) => [
          [a, Math.min(b, from)],
          [Math.max(a, to), b],
        ])
        .filter(([a, b]) => b - a >= 60);
    }
  }
  return free;
}
export function reminders(d: Data, now: Date) {
  const out: { id: string; at: Date; title: string; body: string }[] = [];
  if (!d.prefs.alerts) return out;
  for (const [day, s] of Object.entries(d.shifts)) {
    if (!working(s)) continue;
    const p = plan(day, s, d.prefs);
    const body = s.name + ' shift · ' + when(p.start);
    if (p.remind > now)
      out.push({ id: 'prep-' + day, at: p.remind, title: 'Leave by ' + when(p.leave), body });
    if (p.lead > 0 && p.leave > now)
      out.push({ id: 'leave-' + day, at: p.leave, title: 'Time to leave', body });
    if (p.book && p.book > now)
      out.push({
        id: 'cab-' + day,
        at: p.book,
        title: p.conflict ? 'Recheck your cab' : 'Book your cab',
        body,
      });
  }
  return out.sort((a, b) => +a.at - +b.at).slice(0, 60);
}
