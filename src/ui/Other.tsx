import { useState } from 'react';
import { View, Switch, Platform } from 'react-native';
import Bell from 'lucide-react-native/icons/bell';
import Download from 'lucide-react-native/icons/download';
import FileClock from 'lucide-react-native/icons/file-clock';
import History from 'lucide-react-native/icons/history';
import IndianRupee from 'lucide-react-native/icons/indian-rupee';
import Layers from 'lucide-react-native/icons/layers';
import LockKeyhole from 'lucide-react-native/icons/lock-keyhole';
import ReceiptText from 'lucide-react-native/icons/receipt-text';
import SlidersHorizontal from 'lucide-react-native/icons/sliders-horizontal';
import UserRound from 'lucide-react-native/icons/user-round';
import Users from 'lucide-react-native/icons/users';
import Wallet from 'lucide-react-native/icons/wallet';
import {
  Settings,
  cash,
  dayTitle,
  earnings,
  hours,
  overlaps,
  reminders,
  revise,
  same,
  span,
  when,
} from '../model';
import { commit, open, tab, useApp, failure } from '../store';
import { enableAlerts } from '../device';
import {
  T,
  c,
  Muted,
  Card,
  Section,
  Btn,
  Item,
  Notice,
  row,
  spread,
  center,
  line,
  MonthNav,
  IntField,
  num,
  Field,
} from './kit';
import { LinearGradient } from 'expo-linear-gradient';
export function More() {
  const d = useApp((s) => s.data);
  return (
    <>
      <Card>
        <Item
          icon={UserRound}
          title={d.prefs.name || 'Your profile'}
          detail="Name, commute and cab deadlines"
          on={() => open('preferences')}
        />
        {line}
        <Item
          icon={Bell}
          title="Reminders"
          detail={d.prefs.alerts ? 'On · View upcoming reminders' : 'Off'}
          on={() => open('alerts')}
        />
      </Card>
      <Card>
        <Item
          icon={Layers}
          title="Shift templates"
          detail={d.templates.length + ' saved codes'}
          on={() => open('templates')}
        />
        {line}
        <Item
          icon={History}
          title="Change history"
          detail="Review and undo edits"
          on={() => open('history')}
        />
        {line}
        <Item
          icon={Users}
          title="Time together"
          detail="Compare with a partner"
          on={() => open('partner')}
        />
        {line}
        <Item
          icon={Wallet}
          title="Pay settings"
          detail="Base pay, bonuses and overtime"
          on={() => open('rates')}
        />
      </Card>
      <Card>
        <Item
          icon={Download}
          title="Backup & restore"
          detail="Local files and private server"
          on={() => open('backup')}
        />
      </Card>
      <View style={{ ...row, ...center }}>
        <LockKeyhole size={14} color={c.muted} />
        <Muted>Stored on this device · ShiftSnap 1.0</Muted>
      </View>
    </>
  );
}
const prefFields: [keyof Settings, string][] = [
  ['travel', 'Travel time · minutes'],
  ['lead', 'Get ready before leaving · minutes'],
  ['cutoff', 'Cab booking reminder · minutes before shift'],
];
const rateFields: [keyof Settings, string][] = [
  ['monthly', 'Monthly base · ₹'],
  ['hourly', 'Regular hours · ₹ per hour'],
  ['night', 'Night allowance · ₹ per shift'],
  ['weekend', 'Weekend bonus · ₹ per shift'],
  ['ot', 'Overtime · ₹ per extra hour'],
  ['leave', 'Unpaid leave deduction · ₹ per day'],
];
export function SettingsPage({ rates = false }: { rates?: boolean }) {
  const d = useApp((s) => s.data);
  const [p, edit] = useState(d.prefs);
  return (
    <>
      <Notice tone="soft">
        {rates
          ? 'Use monthly base or hourly pay. If both are set, they are added together. Allowances apply to the date a shift starts.'
          : 'Your saved name helps select your row. Set a cab reminder to 0 to turn it off. Travel and prep apply unless overridden on a shift.'}
      </Notice>
      <Card>
        {!rates && (
          <Field
            label="Name as shown on roster"
            value={p.name}
            onChangeText={(name) => edit({ ...p, name })}
            placeholder="Your name"
            maxLength={36}
            autoCapitalize="words"
          />
        )}
        {(rates ? rateFields : prefFields).map(([k, label]) => (
          <IntField
            key={k}
            label={label}
            value={Number(p[k])}
            on={(n) => edit({ ...p, [k]: n })}
            max={rates ? 100000000 : k === 'cutoff' ? 10080 : 720}
          />
        ))}
      </Card>
      <Btn
        title={rates ? 'Save pay settings' : 'Save preferences'}
        on={() => commit({ ...d, prefs: { ...p, name: p.name.trim() } })}
      />
    </>
  );
}
export function Alerts() {
  const { data: d, now } = useApp(),
    p = d.prefs;
  const [busy, setBusy] = useState(false);
  const tasks = reminders(d, now);
  async function toggle() {
    setBusy(true);
    try {
      if (!p.alerts) await enableAlerts();
      commit(
        { ...d, prefs: { ...p, alerts: !p.alerts } },
        p.alerts ? 'Reminders off' : 'Reminders on',
        false,
      );
    } catch (e) {
      failure(e);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Card>
        <Item
          icon={Bell}
          title="Shift reminders"
          detail="Preparation, departure and cab booking"
          right={
            <Switch
              accessibilityLabel="Shift reminders"
              value={p.alerts}
              onValueChange={toggle}
              disabled={busy}
              trackColor={{ true: c.purple }}
            />
          }
        />
        {line}
        <Item
          icon={SlidersHorizontal}
          title="Default timing"
          detail={span(p.travel) + ' travel · ' + span(p.lead) + ' prep'}
          on={() => open('preferences')}
        />
      </Card>
      <Muted>
        {Platform.OS === 'web'
          ? 'Notifications require the installed mobile app.'
          : 'These are local notifications, not wake-up alarms. Your phone can delay or silence them. Open ShiftSnap to refresh the next 60 reminders.'}
      </Muted>
      {tasks.length > 0 && (
        <>
          <Section title="Upcoming" />
          <Card>
            {tasks.map((t) => (
              <View key={t.id} style={{ gap: 3 }}>
                <T w={3} size={14}>
                  {t.title}
                </T>
                <Muted>
                  {dayTitle(
                    t.at.getFullYear() +
                      '-' +
                      String(t.at.getMonth() + 1).padStart(2, '0') +
                      '-' +
                      String(t.at.getDate()).padStart(2, '0'),
                  )}{' '}
                  · {when(t.at).slice(4)} · {t.body}
                </Muted>
              </View>
            ))}
          </Card>
        </>
      )}
      {p.alerts && !tasks.length && (
        <Notice tone="soft">No upcoming reminders. Schedule a future shift.</Notice>
      )}
    </>
  );
}
export function Pay() {
  const { data: d, day } = useApp(),
    m = day.slice(0, 7);
  const totals = earnings(d, day),
    paid = d.paid[m];
  const [editing, edit] = useState(false),
    [received, change] = useState(paid ?? 0);
  return (
    <>
      <MonthNav
        day={day}
        on={(day) => {
          tab('Pay', day);
          edit(false);
        }}
      />
      <LinearGradient
        colors={['#332B83', '#5946D8']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ borderRadius: 25, padding: 21, gap: 7 }}
      >
        <View style={spread}>
          <T color="#E8E1FF" w={2}>
            Estimated gross pay
          </T>
          <Wallet size={22} color="#F8D899" />
        </View>
        <T size={37} w={4} color="white">
          {cash(totals.gross)}
        </T>
        <View style={{ ...spread, marginTop: 12 }}>
          {[
            ['Shifts', totals.count],
            ['Regular hours', num(totals.hours)],
            ['Overtime', num(totals.overtime) + 'h'],
          ].map(([k, v]) => (
            <View key={k}>
              <T color="#E2DEFF" size={12}>
                {k}
              </T>
              <T size={19} w={3} color="white">
                {v}
              </T>
            </View>
          ))}
        </View>
      </LinearGradient>
      <View style={{ gap: 9 }}>
        <Section title="Breakdown" action="Edit rates" on={() => open('rates')} />
        <Card>
          {totals.lines.map(([name, n]) => (
            <View key={name} style={spread}>
              <T size={14} color={c.muted}>
                {name}
                {name === 'Night allowance'
                  ? ' × ' + totals.nights
                  : name === 'Weekend bonus'
                    ? ' × ' + totals.weekends
                    : name === 'Unpaid leave'
                      ? ' × ' + totals.absent
                      : ''}
              </T>
              <T w={3} color={n < 0 ? c.red : c.ink}>
                {cash(n)}
              </T>
            </View>
          ))}
          {totals.lines.every((x) => x[1] === 0) && (
            <Btn title="Set up pay" icon={IndianRupee} kind="soft" on={() => open('rates')} />
          )}
        </Card>
      </View>
      <Card>
        {editing ? (
          <>
            <IntField label="Actual gross pay · ₹" value={received} on={change} max={100000000} />
            <Btn
              title="Save amount"
              on={() => {
                commit({ ...d, paid: { ...d.paid, [m]: received } }, 'Recorded', false);
                edit(false);
              }}
            />
            <Btn title="Cancel" kind="plain" on={() => edit(false)} />
          </>
        ) : (
          <Item
            title={paid === undefined ? 'Enter actual pay' : 'Received ' + cash(paid)}
            detail={
              paid === undefined
                ? 'Compare against this month’s estimate'
                : cash(Math.abs(totals.gross - paid)) +
                  (paid < totals.gross
                    ? ' below estimate'
                    : paid > totals.gross
                      ? ' above estimate'
                      : ' difference')
            }
            icon={ReceiptText}
            on={() => {
              change(paid ?? 0);
              edit(true);
            }}
          />
        )}
      </Card>
      <Muted>
        Based on scheduled hours, including future shifts. Excludes taxes, payroll deductions and any
        unrecorded breaks.
      </Muted>
    </>
  );
}
export function HistoryPage() {
  const d = useApp((s) => s.data);
  const [show, expand] = useState(0),
    [limit, more] = useState(10);
  if (!d.logs.length)
    return (
      <Card>
        <Item
          icon={FileClock}
          title="No changes yet"
          detail="Manual edits and approved imports will appear here."
        />
      </Card>
    );
  return (
    <>
      {d.logs.slice(0, limit).map((log, i) => {
        const unchanged = log.changes.every((x) => same(x.after, d.shifts[x.day]));
        const edits = Object.fromEntries(log.changes.map((x) => [x.day, x.before]));
        const restored = { ...d.shifts, ...edits } as typeof d.shifts;
        const can = unchanged && !log.changes.some((x) => overlaps(restored, x.day));
        const action = () => {
          commit(revise(d, edits, 'Restored previous version'), 'Changes reversed', false);
          expand(0);
        };
        return (
          <Card key={log.ts}>
            <Item
              icon={History}
              title={log.source}
              detail={
                new Date(log.ts).toLocaleString() +
                ' · ' +
                log.changes.length +
                (log.changes.length === 1 ? ' edit' : ' edits')
              }
              on={() => expand(show === i ? -1 : i)}
            />
            {show === i && (
              <>
                {line}
                {log.changes.map((x) => (
                  <View key={x.day}>
                    <T w={3} size={14}>
                      {dayTitle(x.day)} {x.day.slice(0, 4)}
                    </T>
                    <Muted>
                      {x.before ? x.before.code + ' ' + hours(x.before) : 'Empty'} →{' '}
                      {x.after ? x.after.code + ' ' + hours(x.after) : 'Removed'}
                    </Muted>
                    {x.before?.note !== x.after?.note && <Muted>Note · {x.after?.note || 'Cleared'}</Muted>}
                  </View>
                ))}
                {can ? (
                  <Btn title="Undo this edit" kind="soft" on={action} />
                ) : (
                  <Muted>Later edits affect these dates or overlap the previous shifts.</Muted>
                )}
              </>
            )}
          </Card>
        );
      })}
      {limit < d.logs.length && <Btn kind="plain" title="Show older changes" on={() => more(limit + 10)} />}
    </>
  );
}
