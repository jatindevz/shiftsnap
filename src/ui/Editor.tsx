import { useState } from 'react';
import { View } from 'react-native';
import Plus from 'lucide-react-native/icons/plus';
import Trash2 from 'lucide-react-native/icons/trash-2';
import Check from 'lucide-react-native/icons/check';
import {
  Template,
  Shift,
  kinds,
  dayTitle,
  minutes,
  time,
  when,
  plan,
  working,
  hours,
  swapTemplate,
  revise,
  overlaps,
  plus,
} from '../model';
import { commit, set, useApp } from '../store';
import {
  c,
  T,
  Muted,
  Btn,
  Card,
  Clock,
  DateNav,
  Notice,
  IntField,
  Item,
  Chip,
  Field,
  row,
  wrap,
  themes,
  Tap,
} from './kit';
function Times({
  start,
  end,
  from,
  to,
}: {
  start: string;
  end: string;
  from: (s: string) => void;
  to: (s: string) => void;
}) {
  return (
    <View style={row}>
      <Clock label="Start · 24h" value={start} on={from} />
      <Clock
        label={'End' + (minutes(end) < minutes(start) ? ' · next day' : ' · 24h')}
        value={end}
        on={to}
      />
    </View>
  );
}
export function ShiftEditor() {
  const { day } = useApp();
  return (
    <View style={{ gap: 16 }}>
      <DateNav day={day} on={(day) => set({ day })} />
      <Editor key={day} />
    </View>
  );
}
function Editor() {
  const { data: d, day } = useApp(),
    old = d.shifts[day];
  const [s, edit] = useState<Shift>(old ?? d.templates[0]);
  const [start, setStart] = useState(time(s.start)),
    [end, setEnd] = useState(time(s.end));
  const [pickup, setPickup] = useState(s.pickup == null ? '' : time(s.pickup)),
    [prior, setPrior] = useState((s.pickup ?? 0) < 0);
  const [remove, confirmRemove] = useState(false);
  const [repeat, setRepeat] = useState(1);
  const work = working(s);
  const item: Shift = {
    ...s,
    start: work ? minutes(start) : 0,
    end: work ? minutes(end) : 0,
    pickup: pickup ? minutes(pickup) - (prior ? 1440 : 0) : undefined,
    overtime: work ? s.overtime : undefined,
  };
  const invalid =
    !Number.isFinite(item.start + item.end + (item.pickup ?? 0)) || (work && item.start === item.end);
  const p = plan(day, item, d.prefs);
  const edits = Object.fromEntries(Array.from({ length: repeat }, (_, i) => [plus(day, i), item]));
  const revised = { ...d.shifts, ...edits };
  const overlap = !invalid && Object.keys(edits).some((k) => overlaps(revised, k));
  const replace = Object.keys(edits)
    .slice(1)
    .filter((k) => d.shifts[k]).length;
  function pick(t: Template) {
    edit(swapTemplate(s, t));
    setStart(time(t.start));
    setEnd(time(t.end));
    confirmRemove(false);
  }
  return (
    <>
      <Card>
        <T w={3} size={16}>
          Shift type
        </T>
        <View style={wrap}>
          {d.templates.map((t) => (
            <Chip
              key={t.code}
              label={t.name}
              color={themes[t.kind][0]}
              bg={themes[t.kind][1]}
              active={s.code === t.code}
              on={() => pick(t)}
            />
          ))}
        </View>
        {work && <Times start={start} end={end} from={setStart} to={setEnd} />}
        {work && (
          <IntField
            label="Extra overtime · minutes"
            value={s.overtime ?? 0}
            on={(overtime) => edit({ ...s, overtime })}
          />
        )}
        <Field
          label="Note"
          maxLength={300}
          value={s.note || ''}
          onChangeText={(note) => edit({ ...s, note })}
          placeholder="Location, swap or handover"
        />
      </Card>
      {(work || !!pickup) && (
        <Card>
          <T w={3} size={16}>
            Commute
          </T>
          {work && (
            <View style={row}>
              <IntField
                flex={1}
                label="Travel · min"
                value={p.travel}
                on={(travel) => edit({ ...s, travel })}
              />
              <IntField flex={1} label="Prep · min" value={p.lead} on={(lead) => edit({ ...s, lead })} />
            </View>
          )}
          {work && (s.travel != null || s.lead != null) && (
            <Tap on={() => edit({ ...s, travel: undefined, lead: undefined })}>
              <T size={13} w={3} color={c.purple}>
                Use default travel and prep
              </T>
            </Tap>
          )}
          <View style={{ ...row, alignItems: 'flex-end' }}>
            <Clock label="Booked cab · optional" value={pickup} on={setPickup} />
            {!!pickup && <Chip active={prior} label="Day before" on={() => setPrior(!prior)} />}
          </View>
          {work && !invalid && (
            <Notice tone="soft">
              Leave by {when(p.leave)} · Get ready {when(p.remind)}
            </Notice>
          )}
          {!invalid && !!pickup && (!work || p.conflict) && (
            <Notice>
              {work
                ? 'The booked cab arrives too late. Recheck the pickup.'
                : 'Check whether your previous cab needs cancelling.'}
            </Notice>
          )}
        </Card>
      )}
      <Card>
        <T w={3}>Repeat on consecutive days</T>
        <View style={wrap}>
          {[1, 2, 3, 5, 7].map((n) => (
            <Chip
              label={n === 1 ? 'Once' : n + ' days'}
              key={n}
              active={n === repeat}
              on={() => setRepeat(n)}
            />
          ))}
        </View>
        {repeat > 1 && (
          <Muted>
            Through {dayTitle(plus(day, repeat - 1))}, including the same notes and pickup settings.
          </Muted>
        )}
      </Card>
      {invalid && (
        <Notice tone="error">Enter valid 24-hour times with different start and end times.</Notice>
      )}
      {overlap && (
        <Notice tone="error">These times overlap another shift. Adjust your hours to continue.</Notice>
      )}
      {!!replace && (
        <Notice>
          This will also replace {replace} existing {replace === 1 ? 'entry' : 'entries'}.
        </Notice>
      )}
      <Btn
        title={repeat > 1 ? 'Save ' + repeat + ' days' : 'Save shift'}
        disabled={invalid || overlap}
        icon={Check}
        on={() => commit(revise(d, edits, 'Manual edit'), 'Schedule saved')}
      />
      {old && (
        <Btn
          title={remove ? 'Confirm removal' : 'Remove shift'}
          kind="red"
          icon={Trash2}
          on={() =>
            remove
              ? commit(revise(d, { [day]: undefined }, 'Removed shift'), 'Shift removed')
              : confirmRemove(true)
          }
        />
      )}
    </>
  );
}
export function Templates() {
  const data = useApp((s) => s.data);
  const [t, update] = useState<Template | null>(null),
    [index, select] = useState(-1);
  const [start, from] = useState(''),
    [end, to] = useState('');
  function edit(x: Template, i: number) {
    update(x);
    select(i);
    from(time(x.start));
    to(time(x.end));
  }
  if (t) {
    const work = working(t),
      newT = {
        ...t,
        code: t.code.trim(),
        name: t.name.trim(),
        start: work ? minutes(start) : 0,
        end: work ? minutes(end) : 0,
      };
    const dup = data.templates.some((x, i) => i !== index && x.code === newT.code);
    const ok =
      /^[A-Z0-9_-]{1,8}$/.test(newT.code) &&
      newT.name &&
      (!work || (Number.isFinite(newT.start + newT.end) && newT.start !== newT.end)) &&
      !dup;
    return (
      <>
        <Card>
          <Field
            label="Roster code"
            maxLength={8}
            value={t.code}
            onChangeText={(code) => update({ ...t, code: code.toUpperCase().replace(/[^A-Z0-9_-]/g, '') })}
          />
          <Field
            label="Name"
            maxLength={36}
            value={t.name}
            onChangeText={(name) => update({ ...t, name })}
          />
          <View style={wrap}>
            {kinds.map((k) => (
              <Chip
                key={k}
                label={k[0].toUpperCase() + k.slice(1)}
                on={() => update({ ...t, kind: k })}
                active={k === t.kind}
              />
            ))}
          </View>
          {work && <Times start={start} end={end} from={from} to={to} />}
        </Card>
        {dup && <Notice>Code already exists.</Notice>}
        <Btn
          title="Save template"
          disabled={!ok}
          on={() => {
            const templates = [...data.templates];
            templates[index < 0 ? templates.length : index] = newT;
            if (commit({ ...data, templates }, 'Template saved', false)) update(null);
          }}
        />
        <Btn title="Cancel" kind="plain" on={() => update(null)} />
        {index >= 0 && data.templates.length > 1 && (
          <Btn
            title="Delete template"
            kind="red"
            on={() => {
              commit(
                { ...data, templates: data.templates.filter((_, i) => i !== index) },
                'Template deleted',
                false,
              );
              update(null);
            }}
          />
        )}
      </>
    );
  }
  return (
    <>
      <Muted>
        Match the codes on your roster. Changes apply to future imports and new entries. Existing shifts
        retain their hours.
      </Muted>
      <Card>
        {data.templates.map((x, i) => {
          const [color, bg, icon] = themes[x.kind];
          return (
            <Item
              key={x.code}
              color={color}
              bg={bg}
              icon={icon}
              title={x.code + ' · ' + x.name}
              detail={working(x) ? hours(x) : undefined}
              on={() => edit(x, i)}
            />
          );
        })}
      </Card>
      <Btn
        icon={Plus}
        title="New template"
        on={() => edit({ code: '', name: '', kind: 'day', start: 540, end: 1020 }, -1)}
      />
    </>
  );
}
