import Papa from 'papaparse';
import { unzipSync, strFromU8 } from 'fflate';
import { XMLParser } from 'fast-xml-parser';
import { Template, date, key, minutes, monday, plus, range, validDate, weekday, weekdays } from './model';
export type Line = { name: string; cells: string[] };
export type Sheet = { rows: Line[]; head: string[]; start: string; assumed: boolean };
export type Word = { text: string; x: number; y: number; w: number; h: number };
export const clean = (s: string) => s.trim().toUpperCase().replace(/[|.]/g, '');
export function decode(s: string, types: Template[]): Template | undefined {
  const v = clean(s);
  if (!v || v === '?') return;
  const t = types.find((t) => t.code === v || t.name.toUpperCase() === v);
  if (t) return t;
  if (['WO', 'O', 'REST', '-', 'W/O', '—', 'OFF'].includes(v)) return types.find((t) => t.kind === 'off');
  const m = v.match(/^(\d{1,2}:\d{2})\s*[-–]\s*(\d{1,2}:\d{2})$/);
  if (!m) return;
  const start = minutes(m[1]),
    end = minutes(m[2]);
  if (!Number.isFinite(start + end) || start === end) return;
  return (
    types.find((t) => t.start === start && t.end === end) ?? {
      code: 'CUSTOM',
      kind:
        end < start || start < 300 ? 'night' : start < 480 ? 'morning' : start >= 780 ? 'evening' : 'day',
      name: 'Custom',
      start,
      end,
    }
  );
}
export function parseText(raw: string) {
  if (raw.length > 500000) throw Error('Use a smaller table.');
  const text = raw.trim().replace(/^\uFEFF/, '');
  if (!text) throw Error('Paste a row of codes or a timetable first.');
  const delimiter = ['\t', ',', ';'].find((d) => text.includes(d));
  const table = delimiter
    ? Papa.parse<string[]>(text, { delimiter, skipEmptyLines: 'greedy' }).data
    : text.split(/\r?\n/).map((x) => x.trim().split(/\s+/));
  return table.map((row) => row.map((v) => v.trim()));
}
const weekdayIndex = (s: string) =>
  weekdays.findIndex((d) => s.slice(0, 3).toLowerCase() === d.toLowerCase());
const heading = (s: string) =>
  weekdayIndex(s) >= 0 || validDate(s) || /^\d{1,2}([/.-]\d{1,2}([/.-]\d{2,4})?)?$/.test(s);
export function parseGrid(table: string[][], anchor: string, types: Template[]): Sheet {
  const grid = table.filter((r) => r.some((v) => !!v));
  if (grid.length > 500 || grid.some((r) => r.length > 70))
    throw Error('Choose a roster with up to 500 rows and 62 days.');
  const h = grid.findIndex((r) => r.filter(heading).length >= 2);
  let head: string[] = [],
    offset = 0,
    start = anchor,
    assumed = true;
  if (h >= 0) {
    offset = grid[h].findIndex(heading);
    head = grid[h].slice(offset);
    while (head.length && !heading(head[head.length - 1])) head.pop();
    if (head.some((v) => !heading(v)))
      throw Error('Dates must be consecutive. Check the header or paste your shift codes only.');
    if (validDate(head[0])) {
      start = head[0];
      assumed = false;
      if (head.some((x, i) => x !== plus(start, i)))
        throw Error('Dates are out of order or missing. Import one continuous date range.');
    } else if (weekdayIndex(head[0]) !== -1) {
      start = plus(monday(anchor), weekdayIndex(head[0]));
      if (head.some((x, i) => weekdayIndex(x) !== weekday(plus(start, i))))
        throw Error('Check for missing weekdays in your table.');
    } else {
      const fields = head[0].split(/[/.-]/).map(Number);
      const d = date(anchor);
      const year = fields[2] ? (fields[2] < 100 ? 2000 + fields[2] : fields[2]) : d.getFullYear();
      const candidate = key(new Date(year, (fields[1] || d.getMonth() + 1) - 1, fields[0]));
      if (
        !validDate(candidate) ||
        head.some((x, i) => {
          const [n, m, y] = x.split(/[/.-]/).map(Number),
            actual = date(plus(candidate, i));
          return (
            n !== actual.getDate() ||
            !!(m && m !== actual.getMonth() + 1) ||
            !!(y && y % 100 !== actual.getFullYear() % 100)
          );
        })
      )
        throw Error('Use continuous dates in day/month order, or paste only your shift codes.');
      start = candidate;
      assumed = !fields[2];
    }
  }
  const rows = grid
    .slice(h + 1)
    .map((r, i) => {
      let off = h >= 0 ? offset : 0;
      if (h >= 0 && offset === 0 && r.length === head.length + 1) off = 1;
      // A partial row may start with a cropped cell or an unknown code.
      // Never collapse the leading columns just to find a known code.

      const cells = r.slice(off);
      if (head.length && cells.length > head.length && cells.slice(head.length).some(Boolean))
        return { name: '', cells: [] };
      const name = r.slice(0, off).join(' ').trim() || 'Row ' + (i + 1);
      return { name, cells: head.length ? head.map((_, i) => cells[i] || '') : cells };
    })
    .filter((row) => row.cells.some(Boolean));
  if (!rows.length || rows.some((row) => row.cells.length > 62))
    throw Error('No usable rows. Check the columns or paste just your own codes.');
  return { rows, head, start, assumed };
}
export function fromWords(words: Word[]): string[][] {
  if (!words.length || words.length > 4500)
    throw Error('No clear timetable found. Crop to the date header and your row.');
  const lines: Word[][] = [];
  for (const item of [...words].sort((a, b) => a.y - b.y)) {
    const last = lines[lines.length - 1];
    if (last && Math.abs(last[0].y - item.y) < Math.max(last[0].h, item.h) * 0.65) last.push(item);
    else lines.push([item]);
  }
  for (const row of lines) row.sort((a, b) => a.x - b.x);
  const i = lines.findIndex((row) => row.filter((w) => heading(w.text)).length >= 2);
  if (i < 0) throw Error('Include the dates or weekdays above each column. You can also paste codes.');
  const cols = lines[i].filter((w) => heading(w.text));
  const margin = (cols[1].x - cols[0].x) * 0.5;
  return [
    ['Name', ...cols.map((c) => c.text)],
    ...lines.slice(i + 1).map((row) => {
      const cells = cols.map(() => ''),
        prefix: string[] = [];
      for (const w of row) {
        if (w.x < cols[0].x - margin) {
          prefix.push(w.text);
          continue;
        }
        if (w.x > cols[cols.length - 1].x + margin) continue;
        const n = cols.reduce((j, c, k) => (Math.abs(w.x - c.x) < Math.abs(w.x - cols[j].x) ? k : j), 0);
        cells[n] = cells[n] ? cells[n] + ' ' + w.text : w.text;
      }
      return [prefix.join(' '), ...cells];
    }),
  ];
}
export function readExcel(bytes: Uint8Array) {
  let total = 0;
  const files = unzipSync(bytes, {
    filter: (f) => {
      if (!/^xl\/(sharedStrings|worksheets\/sheet1)\.xml$/.test(f.name)) return false;
      total += f.originalSize;
      if (total > 8000000) throw Error('Workbook too large. Export just your roster to CSV.');
      return true;
    },
  });
  const parser = new XMLParser({
    ignoreAttributes: false,
    parseTagValue: false,
    processEntities: false,
    removeNSPrefix: true,
    isArray: (n) => ['si', 'row', 'c', 'r'].includes(n),
  });
  const doc = (path: string) => {
    const f = files['xl/' + path + '.xml'];
    return f ? parser.parse(strFromU8(f)) : null;
  };
  const cellText = (v: any) => v?.t?.['#text'] ?? v?.t ?? v?.r?.map((r: any) => r.t).join('') ?? '';
  const strings = doc('sharedStrings')?.sst?.si?.map(cellText) ?? [];
  const sheet = doc('worksheets/sheet1')?.worksheet?.sheetData?.row ?? [];
  if (!sheet.length || sheet.length > 500) throw Error('Use a smaller first worksheet or CSV.');
  return sheet.map((row: any) => {
    const line: string[] = [];
    for (const cell of row.c ?? []) {
      const ref = String(cell['@_r'] ?? '').replace(/\d/g, '');
      const i = ref ? [...ref].reduce((x, c) => x * 26 + c.charCodeAt(0) - 64, 0) - 1 : line.length;
      if (i > 69 || i < 0) throw Error('Remove extra columns or export the roster to CSV.');
      const t = cell['@_t'];
      let v = t === 's' ? strings[+cell.v] : t === 'inlineStr' ? cellText(cell.is) : cell.v;
      if ((!t || t === 'n') && +v >= 36526 && +v < 73051)
        v = new Date((+v - 25569) * 86400000).toISOString().slice(0, 10);
      line[i] = String(v ?? '').trim();
    }
    return Array.from(line, (x) => x || '');
  }) as string[][];
}
export function sample(start: string) {
  return [
    ['Name', ...range(7).map((n) => plus(start, n))],
    ['Asha', 'N', 'OFF', 'M', 'M', 'E', 'E', 'OFF'],
    ['Dev', 'D', 'E', 'OFF', 'N', 'N', 'OFF', 'D'],
    ['Mira', 'M', 'M', 'D', 'OFF', 'D', 'E', 'OFF'],
  ];
}
