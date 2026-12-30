import { useState } from 'react';
import { View, Platform, ScrollView, ActivityIndicator } from 'react-native';
import ImageIcon from 'lucide-react-native/icons/image';
import Camera from 'lucide-react-native/icons/camera';
import FileSpreadsheet from 'lucide-react-native/icons/file-spreadsheet';
import ScanLine from 'lucide-react-native/icons/scan-line';
import Check from 'lucide-react-native/icons/check';
import ChevronDown from 'lucide-react-native/icons/chevron-down';
import Minus from 'lucide-react-native/icons/minus';
import ShieldCheck from 'lucide-react-native/icons/shield-check';
import { fromWords, Sheet, decode, parseGrid, parseText, sample } from '../import';
import {
  today,
  hours,
  Template,
  validDate,
  dayTitle,
  plus,
  swapTemplate,
  same,
  working,
  overlaps,
  revise,
  plan,
  when,
  range,
} from '../model';
import { commit, open, tab, useApp } from '../store';
import { photo, scan, readTable, choose } from '../files';
import {
  Btn,
  c,
  row,
  wrap,
  center,
  spread,
  Card,
  T,
  Tile,
  Tap,
  Muted,
  Notice,
  Field,
  Item,
  Chip,
  themes,
  line,
} from './kit';

type Input = { sheet: Sheet; source: string };
export function Import() {
  const d = useApp((s) => s.data),
    initial = useApp((s) => s.sample);
  const [input, load] = useState<Input | null>(() => (initial ? demo() : null));
  const [raw, text] = useState(''),
    [err, error] = useState(''),
    [busy, setBusy] = useState(false);
  const [pdf, page] = useState<{ uri: string; n: number; count: number } | null>(null);
  function demo() {
    return { sheet: parseGrid(sample(today()), today(), d.templates), source: 'Sample roster' };
  }
  const submit = (grid: string[][], source: string) =>
    load({ sheet: parseGrid(grid, today(), d.templates), source });
  async function read(uri: string, n: number) {
    load(null);
    const result = await scan(uri, n);
    if (n >= 0) page({ n, uri, count: result.pages });
    submit(fromWords(result.words), n < 0 ? 'Image scan' : 'PDF page ' + (n + 1));
  }
  async function run(action: () => Promise<void>) {
    setBusy(true);
    error('');
    try {
      await action();
    } catch (e) {
      error((e instanceof Error ? e.message : 'Could not read this roster.').slice(0, 200));
    } finally {
      setBusy(false);
    }
  }
  function snap(cam: boolean) {
    run(async () => {
      page(null);
      const uri = await photo(cam);
      if (uri) await read(uri, -1);
    });
  }
  function browse() {
    run(async () => {
      const f = await choose();
      if (!f) return;
      page(null);
      if (/\.pdf$/i.test(f.name)) await read(f.uri, 0);
      else if (/\.(jpg|jpeg|png|webp)$/i.test(f.name)) await read(f.uri, -1);
      else submit(await readTable(f), 'Spreadsheet');
    });
  }
  if (busy)
    return (
      <Card style={{ ...center, padding: 40 }}>
        <ActivityIndicator color={c.purple} />
        <T>Reading roster on device…</T>
      </Card>
    );
  return (
    <>
      {!!err && <Notice tone="error">{err}</Notice>}
      {pdf && pdf.count > 1 && (
        <ScrollView horizontal>
          <View style={row}>
            {range(pdf.count).map((i) => (
              <Chip
                key={i}
                active={pdf.n === i}
                on={() => run(() => read(pdf.uri, i))}
                label={'Page ' + (i + 1)}
              />
            ))}
          </View>
        </ScrollView>
      )}
      {input ? (
        <Review
          input={input}
          onBack={() => {
            load(null);
            page(null);
            error('');
          }}
        />
      ) : (
        <>
          {Platform.OS !== 'web' && (
            <View style={row}>
              {[false, true].map((cam) => {
                const Icon = cam ? Camera : ImageIcon;
                return (
                  <Tap
                    key={String(cam)}
                    on={() => snap(cam)}
                    style={{
                      flex: 1,
                      backgroundColor: cam ? c.paper : c.purple,
                      justifyContent: 'center',
                      borderRadius: 20,
                      padding: 19,
                      gap: 12,
                      minHeight: 115,
                    }}
                  >
                    <Icon color={cam ? c.purple : c.paper} size={26} />
                    <T w={3} size={16} color={cam ? c.ink : c.paper}>
                      {cam ? 'Camera' : 'Screenshot'}
                    </T>
                  </Tap>
                );
              })}
            </View>
          )}
          <Card>
            <Item
              title="Choose file"
              icon={FileSpreadsheet}
              detail={
                Platform.OS === 'web' ? 'Excel (.xlsx), CSV or text' : 'PDF, Excel (.xlsx), CSV or text'
              }
              on={browse}
            />
            {line}
            <Item
              title="Try sample roster"
              icon={ScanLine}
              detail="Practice with a 7-day team schedule"
              on={() => {
                load(demo());
                error('');
              }}
            />
          </Card>
          <Card>
            <Field
              label="Paste a table or your shift codes"
              multiline
              style={{ minHeight: 94 }}
              placeholder={'Name,Mon,Tue,Wed,Thu,Fri,Sat,Sun\nAsha,M,M,E,N,OFF,OFF,D'}
              value={raw}
              onChangeText={text}
            />
            <Btn
              title="Review pasted roster"
              kind="soft"
              disabled={!raw.trim()}
              on={() => run(async () => submit(parseText(raw), 'Pasted roster'))}
            />
          </Card>
          <View style={row}>
            <ShieldCheck color={c.green} size={18} />
            <T color={c.green} w={2} size={13}>
              Read locally. Only confirmed shifts are saved.
            </T>
          </View>
          <Muted>
            Use consecutive columns, one person per row, dates or weekdays at the top. Crop photos tightly
            and keep all date headings visible. For spreadsheets use the first sheet.
          </Muted>
          <Btn kind="plain" title="Manage shift codes" on={() => open('templates')} />
        </>
      )}
    </>
  );
}
function Review({ input, onBack }: { input: Input; onBack: () => void }) {
  const { sheet, source } = input,
    d = useApp((s) => s.data);
  const [start, change] = useState(sheet.start);
  const [which, select] = useState(() =>
    sheet.rows.length === 1
      ? 0
      : sheet.rows.findIndex((x) => x.name.toLowerCase() === d.prefs.name.toLowerCase()),
  );
  const [edits, edit] = useState<Record<number, Template | null>>({});
  const [active, expand] = useState(-1),
    [agree, confirm] = useState(false);
  const cells = sheet.rows[which]?.cells || [];
  const ok = validDate(start) && validDate(plus(start, Math.max(cells.length - 1, 0)));
  const rows = ok
    ? cells.map((raw, i) => {
        const day = plus(start, i),
          old = d.shifts[day];
        const picked = i in edits ? edits[i] : decode(raw, d.templates);
        const skip = picked === null || (!raw && !picked);
        const s = picked ? swapTemplate(old, picked) : undefined;
        return { raw, day, s, old, skip, unknown: !s && !skip, changed: !!s && !same(old, s) };
      })
    : [];
  const updates = rows.filter((r) => r.changed);
  const unknown = rows.filter((r) => r.unknown).length;
  const patch = Object.fromEntries(updates.map((r) => [r.day, r.s!]));
  const schedule = { ...d.shifts, ...patch };
  const overlap = updates.some((r) => overlaps(schedule, r.day));
  const overwritten = updates.filter((r) => r.old).length;
  const save = () => {
    if (!ok || unknown || !updates.length || overlap || !agree) return;
    const data = revise(d, patch, source);
    if (commit(data, 'Saved ' + updates.length + (updates.length === 1 ? ' change' : ' changes')))
      tab('Calendar', updates[0].day);
  };
  return (
    <>
      <View style={spread}>
        <T w={3} size={17}>
          {source}
        </T>
        <Tap on={onBack}>
          <T color={c.purple} w={3}>
            Change source
          </T>
        </Tap>
      </View>
      <Card>
        <T w={3}>Choose your row</T>
        <View style={wrap}>
          {sheet.rows.map((r, i) => (
            <Chip
              key={i}
              label={r.name.slice(0, 40)}
              active={which === i}
              on={() => {
                select(i);
                edit({});
                confirm(false);
                expand(-1);
              }}
            />
          ))}
        </View>
        <Field
          label="First column date · YYYY-MM-DD"
          value={start}
          onChangeText={(s) => {
            change(s);
            confirm(false);
          }}
          maxLength={10}
        />
        {!ok ? (
          <Notice>Use a valid date, for example 2027-01-18.</Notice>
        ) : (
          <Muted>
            {sheet.assumed ? 'Confirm the first date. ' : ''}
            {dayTitle(start)}
            {cells.length > 1 ? ' to ' + dayTitle(plus(start, cells.length - 1)) : ''}
          </Muted>
        )}
      </Card>
      {!!rows.length && (
        <>
          <Muted>
            Tap any row to correct a code or keep the saved shift. Check the dates against your original
            roster.
          </Muted>
          <Card style={{ gap: 8, padding: 14 }}>
            {rows.map((r, i) => {
              const [color, bg, Icon] = r.s ? themes[r.s.kind] : [c.muted, c.bg, Minus];
              const trip = r.s && working(r.s) ? plan(r.day, r.s, d.prefs) : undefined;
              const previous = r.old && working(r.old) ? plan(r.day, r.old, d.prefs) : undefined;
              const conflict = trip?.conflict || (!trip && r.old?.pickup != null);
              return (
                <View key={i} style={{ gap: 7 }}>
                  {i !== 0 && line}
                  <Tap
                    label={'Review ' + r.day}
                    on={() => expand(active === i ? -1 : i)}
                    style={{ ...row, paddingVertical: 6 }}
                  >
                    <Tile icon={Icon} size={36} bg={bg} color={color} />
                    <View style={{ flex: 1, gap: 2 }}>
                      <T size={14} w={3}>
                        {dayTitle(r.day)} · {r.raw || 'Blank'}
                      </T>
                      {r.changed && r.old && (
                        <T size={12} color={c.warn}>
                          Saved {r.old.code} · {hours(r.old)}
                        </T>
                      )}
                      <T size={13} color={r.unknown ? c.red : color} w={2}>
                        {r.skip
                          ? 'Skip · no change'
                          : r.s
                            ? r.s.code + ' · ' + hours(r.s) + (r.changed ? '' : ' ✓')
                            : 'Choose a shift or skip'}
                      </T>
                      {previous && trip && +previous.leave !== +trip.leave && (
                        <T color={c.muted} size={12}>
                          Leave {when(previous.leave)} → {when(trip.leave)}
                        </T>
                      )}
                      {!!conflict && (
                        <T color={c.warn} size={12}>
                          Check your cab pickup
                        </T>
                      )}
                    </View>
                    <ChevronDown size={17} color={c.muted} />
                  </Tap>
                  {active === i && (
                    <View style={wrap}>
                      {[...d.templates, null].map((t) => (
                        <Chip
                          key={t?.code || 'skip'}
                          label={t?.name || 'Skip'}
                          active={t ? r.s?.code === t.code : r.skip}
                          on={() => {
                            edit({ ...edits, [i]: t });
                            confirm(false);
                            expand(-1);
                          }}
                        />
                      ))}
                    </View>
                  )}
                </View>
              );
            })}
          </Card>
          {overlap && <Notice tone="error">Overlapping shifts. Correct or skip the affected days.</Notice>}
          {!!unknown && (
            <Notice>{unknown} unrecognized codes. Choose the correct shifts or skip them.</Notice>
          )}
          {!!overwritten && (
            <Notice>
              Replaces {overwritten} existing {overwritten === 1 ? 'entry' : 'entries'}. Notes and pickup
              times stay attached to their dates.
            </Notice>
          )}
          {!updates.length && !unknown ? (
            <Notice tone="good">No changes to save.</Notice>
          ) : (
            <>
              <Tap
                label="Confirm roster review"
                on={() => confirm(!agree)}
                style={{ ...row, minHeight: 46 }}
              >
                <View
                  style={{
                    ...center,
                    width: 25,
                    height: 25,
                    borderRadius: 8,
                    borderWidth: 1.5,
                    borderColor: c.purple,
                    backgroundColor: agree ? c.purple : c.paper,
                  }}
                >
                  {agree && <Check color={c.paper} size={16} />}
                </View>
                <T style={{ flex: 1 }} size={14} w={2}>
                  I checked the row, dates and shift times.
                </T>
              </Tap>
              <Btn
                title={'Save ' + updates.length + ' ' + (updates.length === 1 ? 'change' : 'changes')}
                disabled={!ok || !agree || !!unknown || overlap || !updates.length}
                on={save}
              />
            </>
          )}
        </>
      )}
    </>
  );
}
