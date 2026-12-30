import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  availabilityFor,
  defaults,
  duration,
  earnings,
  minutes,
  monthDays,
  nextShift,
  overlaps,
  plan,
  plus,
  readData,
  reminders,
  revise,
  same,
  sharedWindows,
  swapTemplate,
  time,
  validDate,
  when,
} from '../src/model';
import { decode, fromWords, parseGrid, parseText, readExcel, sample } from '../src/import';
const d = defaults(),
  [m, day, e, n, off, leave] = d.templates;
const wed = '2027-01-13',
  tue = plus(wed, -1),
  thu = plus(wed, 1);
test('local dates survive month ends and leap days', () => {
  assert.equal(monthDays('2028-02-01').length, 29);
  assert.equal(plus('2026-12-31', 1), '2027-01-01');
  assert.ok(!validDate('2025-02-29'));
  assert.equal(minutes('00:00'), 0);
  assert.ok(isNaN(minutes('24:00')));
  assert.equal(time(-1), '23:59');
});
test('midnight revision recalculates departure and warns about stale cab', () => {
  const s = swapTemplate({ ...day, pickup: 390 }, { ...n, start: 30, end: 510 });
  const p = plan(wed, s, d.prefs);
  assert.equal(when(p.leave), 'Tue 23:00');
  assert.equal(when(p.remind), 'Tue 22:30');
  assert.equal(p.conflict, true);
  assert.equal(when(plan(wed, { ...s, pickup: -90 }, d.prefs).leave), 'Tue 22:30');
});
test('end, prep and departure work across midnight', () => {
  const p = plan(wed, { ...n, overtime: 30 }, d.prefs);
  assert.equal(when(p.end), 'Thu 06:30');
  assert.equal(duration(n), 480);
  assert.equal(when(plan(wed, { ...n, start: 30, travel: 30 }, d.prefs).remind), 'Tue 23:30');
  assert.equal(nextShift({ ...d, shifts: { [wed]: n } }, new Date(2027, 0, 14, 2))?.live, true);
});
test('overlap catches night and extended overtime but allows adjacent shifts', () => {
  assert.ok(!overlaps({ [tue]: n, [wed]: m }, wed));
  assert.ok(overlaps({ [tue]: { ...n, overtime: 1 }, [wed]: m }, wed));
  assert.ok(!overlaps({ [tue]: n, [wed]: off }, tue));
});
test('revision history is idempotent and survives restoring persisted JSON', () => {
  const data = revise(d, { [wed]: m, [thu]: off }, 'Test');
  assert.equal(revise(data, { [wed]: m }, 'Repeat'), data);
  const change = revise(data, { [wed]: swapTemplate(data.shifts[wed], n) }, 'Revision');
  assert.equal(change.logs[0].changes[0].before?.code, 'M');
  const restored = readData(JSON.parse(JSON.stringify(change)));
  assert.ok(same(change.shifts[wed], restored.shifts[wed]));
  assert.equal(Object.keys(revise(restored, { [wed]: undefined }, 'Erase').shifts).length, 1);
  assert.throws(() => readData({ bad: 'data' }));
});
test('pay assigns night and weekend bonuses to start date', () => {
  const pay = earnings(
    {
      ...d,
      prefs: { ...d.prefs, monthly: 18000, hourly: 50, night: 100, weekend: 80, ot: 200, leave: 600 },
      shifts: { '2027-01-31': { ...n, overtime: 30 }, [wed]: leave, '2027-02-01': day },
    },
    wed,
  );
  assert.equal(pay.hours, 8);
  assert.equal(pay.gross, 18080);
});
test('availability excludes private fields and intersects previous overnight work', () => {
  const p = availabilityFor(
    { ...d, shifts: { [wed]: { ...off, note: 'private', pickup: 45 }, [tue]: { ...n, end: 540 } } },
    wed,
  );
  assert.ok(!JSON.stringify(p).includes('private'));
  assert.deepEqual(sharedWindows({ ...d, partner: p, shifts: { [wed]: e } }, wed), [[540, 840]]);
  assert.deepEqual(sharedWindows(d, wed), []);
});
test('future reminder queue is sorted, bounded, optional and refreshable', () => {
  const data = {
    ...d,
    shifts: Object.fromEntries(Array.from({ length: 45 }, (_, i) => [plus(wed, i), n])),
  };
  assert.equal(reminders(data, new Date(2027, 0, 1)).length, 0);
  const list = reminders(
    { ...data, prefs: { ...d.prefs, alerts: true, cutoff: 240 } },
    new Date(2027, 0, 1),
  );
  assert.equal(list.length, 60);
  assert.equal(list[0].id, 'cab-' + wed);
  assert.equal(new Set(list.map((x) => x.id)).size, 60);
});
test('dates in CSV, vertical OCR order, and manual rows', () => {
  const x = parseGrid(parseText('Name,Mon,Tue,Wed,Thu\nAsha,M,,OFF,E'), wed, d.templates);
  assert.equal(x.start, '2027-01-11');
  assert.equal(x.rows[0].cells[1], '');
  assert.deepEqual(parseGrid(parseText('M E OFF N'), wed, d.templates).rows[0].cells, [
    'M',
    'E',
    'OFF',
    'N',
  ]);
  const fixture = sample('2027-01-11');
  const words = fixture
    .flatMap((r, i) =>
      r.flatMap((v, j) =>
        i === 1 && j === 2 ? [] : [{ x: j * 50, y: i * 22 + (j % 2), w: 10, h: 14, text: v }],
      ),
    )
    .reverse();
  const o = parseGrid(fromWords(words), wed, d.templates);
  assert.deepEqual(o.rows[0].cells, ['N', '', 'M', 'M', 'E', 'E', 'OFF']);
  assert.equal(o.start, '2027-01-11');
});
test('invalid headings, unknown codes and missing dates are never guessed', () => {
  assert.throws(() => parseGrid(parseText('Name,Mon,Wed\nAsha,M,N'), wed, d.templates));
  assert.throws(() => parseGrid(parseText('Name,2027-01-01,2027-01-03\nAsha,M,N'), wed, d.templates));
  assert.equal(decode('ZZ', d.templates), undefined);
  assert.equal(decode('WO', d.templates)?.code, 'OFF');
  assert.equal(decode('23:30-07:15', d.templates)?.kind, 'night');
});
test('XLSX preserves first sheet, blank cells, and real Excel dates', () => {
  const raw = readExcel(readFileSync('samples/roster.xlsx'));
  const parsed = parseGrid(raw, wed, d.templates);
  assert.equal(parsed.start, '2027-01-11');
  assert.deepEqual(parsed.rows[0].cells, ['N', '', 'M', 'M', 'E', 'E', 'OFF']);
});
test('unknown leading codes never move later shifts to the wrong day', () => {
  const x = parseGrid(parseText('ZZ N OFF M'), wed, d.templates);
  assert.deepEqual(x.rows[0].cells, ['ZZ', 'N', 'OFF', 'M']);
});

test('extended shift duration survives sharing when it exceeds a day', () => {
  const shared = availabilityFor(
    { ...d, shifts: { [tue]: { ...day, start: 540, end: 420, overtime: 300 }, [wed]: off } },
    wed,
  );
  assert.deepEqual(sharedWindows({ ...d, shifts: { [wed]: off }, partner: shared }, wed), [[720, 1320]]);
});
test('a confirmed earlier cab replaces the estimated leave time and cancels booking alert', () => {
  const p = plan(wed, { ...m, pickup: 180 }, { ...d.prefs, cutoff: 180 });
  assert.equal(when(p.leave), 'Wed 03:00');
  assert.equal(when(p.remind), 'Wed 02:30');
  assert.equal(p.book, null);
});
test('a missing date remains unchanged when importing a partial revision', () => {
  const original = revise(d, { [tue]: { ...day, note: 'Desk 4', pickup: 390 }, [wed]: n }, 'Created');
  const next = revise(original, { [tue]: swapTemplate(original.shifts[tue], m) }, 'Revised');
  assert.equal(next.shifts[tue].note, 'Desk 4');
  assert.equal(next.shifts[wed], n);
  assert.equal(next.logs[0].changes.length, 1);
  assert.equal(plan(tue, next.shifts[tue], next.prefs).conflict, true);
});
