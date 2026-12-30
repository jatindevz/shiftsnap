import { View } from 'react-native';
import Bell from 'lucide-react-native/icons/bell';
import CalendarPlus from 'lucide-react-native/icons/calendar-plus';
import CarFront from 'lucide-react-native/icons/car-front';

import Clock3 from 'lucide-react-native/icons/clock-3';
import FileSpreadsheet from 'lucide-react-native/icons/file-spreadsheet';
import MapPin from 'lucide-react-native/icons/map-pin';
import Plus from 'lucide-react-native/icons/plus';
import ScanLine from 'lucide-react-native/icons/scan-line';
import Sparkles from 'lucide-react-native/icons/sparkles';
import {
  date,
  dayTitle,
  duration,
  hours,
  key,
  monthDays,
  monday,
  nextShift,
  overlaps,
  plan,
  plus,
  range,
  span,
  time,
  today,
  weekday,
  weekdays,
  when,
  working,
} from '../model';
import { useApp, open, set, tab, failure } from '../store';
import { Scene } from './Scene';
import {
  T,
  c,
  Muted,
  Tap,
  Card,
  Section,
  Btn,
  Item,
  Notice,
  row,
  spread,
  center,
  wrap,
  line,
  MonthNav,
  themes,
} from './kit';
import { calendar } from '../device';

function DayButton({
  id,
  active,
  on,
  weekly = false,
}: {
  id: string;
  active: string;
  on: (id: string) => void;
  weekly?: boolean;
}) {
  const s = useApp((x) => x.data.shifts[id]),
    isToday = id === today(),
    chosen = active === id;
  const [color, tint] = s ? themes[s.kind] : [c.ink, 'transparent'];
  return (
    <Tap
      label={dayTitle(id) + (s ? ' ' + s.name : '')}
      selected={chosen}
      on={() => on(id)}
      style={{
        ...center,
        flex: 1,
        minHeight: weekly ? 70 : 54,
        gap: weekly ? 4 : 3,
        backgroundColor: chosen ? c.purple : !weekly && s ? tint : 'transparent',
        borderRadius: weekly ? 16 : 12,
        borderWidth: 1,
        borderColor: !chosen && isToday ? c.purple : 'transparent',
      }}
    >
      {weekly && (
        <T color={chosen ? '#E5DFFF' : c.muted} w={2} size={12}>
          {weekdays[weekday(id)][0]}
        </T>
      )}
      <T color={chosen ? c.paper : c.ink} size={weekly ? 17 : 15} w={3}>
        {date(id).getDate()}
      </T>
      {weekly ? (
        <View
          style={{
            height: 5,
            width: 5,
            borderRadius: 4,
            backgroundColor: s ? (chosen ? '#FFD493' : color) : 'transparent',
          }}
        />
      ) : (
        <T lines={1} color={chosen ? c.paper : color} size={10} w={3}>
          {s?.code || ' '}
        </T>
      )}
    </Tap>
  );
}
function Slot({ day }: { day: string }) {
  const d = useApp((x) => x.data);
  const s = d.shifts[day];
  if (!s)
    return (
      <Card style={{ padding: 14 }}>
        <Item
          icon={CalendarPlus}
          title="Add a shift"
          detail={dayTitle(day) + ' · Nothing scheduled'}
          on={() => open('shift', day)}
        />
      </Card>
    );
  const [color, bg, Icon] = themes[s.kind],
    p = plan(day, s, d.prefs);
  return (
    <Card>
      <Item
        icon={Icon}
        title={s.name + (working(s) ? ' shift' : '')}
        color={color}
        bg={bg}
        detail={dayTitle(day) + (working(s) ? '  ·  ' + hours(s) : '')}
        on={() => open('shift', day)}
      />
      {overlaps(d.shifts, day) && <Notice>Two shifts overlap. Review their times.</Notice>}
      {working(s) ? (
        <>
          {line}
          {[
            [Bell, 'Get ready', when(p.remind)],
            [CarFront, 'Leave by', when(p.leave)],
            [MapPin, 'Finish', when(p.end)],
          ].map(([I, label, value]: any) => (
            <View key={label} style={row}>
              <I size={17} color={c.muted} />
              <T style={{ flex: 1 }} color={c.muted} size={14}>
                {label}
              </T>
              <T w={3} size={14}>
                {value}
              </T>
            </View>
          ))}
          {p.conflict && (
            <Notice>Your saved pickup at {when(p.pickup!)} is too late. Recheck your cab.</Notice>
          )}
          {p.book && <Notice tone="soft">Cab booking deadline · {when(p.book)}</Notice>}
          <Tap
            on={() => calendar(day, s, d).catch(failure)}
            style={{ ...row, alignSelf: 'flex-start', paddingVertical: 6 }}
          >
            <CalendarPlus color={c.purple} size={17} />
            <T color={c.purple} w={3} size={13}>
              Add to device calendar
            </T>
          </Tap>
        </>
      ) : s.pickup !== undefined ? (
        <Notice>There’s a cab saved for this day off. Check if you need to cancel it.</Notice>
      ) : null}
      {!!s.note && <Muted>{s.note}</Muted>}
    </Card>
  );
}

function Hero() {
  const { data, now } = useApp(),
    next = nextShift(data, now);
  const hasRoster = Object.keys(data.shifts).length > 0;
  const title = next
    ? next.live
      ? 'On shift'
      : next.leave > now
        ? 'Leave by'
        : 'Starts at'
    : 'Your schedule';
  const value = next ? (next.live ? next.end : next.leave > now ? next.leave : next.start) : null;
  const day = value && key(value);
  const [, , I] = themes[next?.s.kind ?? 'night'];
  return (
    <Tap
      on={() => (next ? open('shift', next.day) : open('import'))}
      label={next ? 'Review next shift' : 'Import roster'}
      style={{
        backgroundColor: '#302B70',
        borderRadius: 26,
        minHeight: 211,
        overflow: 'hidden',
        padding: 21,
        justifyContent: 'space-between',
        gap: 14,
      }}
    >
      <Scene day={!!next && next.s.kind !== 'night' && next.s.start >= 360 && next.s.start < 840} />
      {next && value ? (
        <>
          <View style={{ ...row, gap: 7 }}>
            <I color="#FFD791" size={17} />
            <T size={14} w={2} color="#FFEDCF">
              {next.s.name} shift · {dayTitle(next.day)}
            </T>
          </View>
          <View>
            <T color="#E8E5FF" size={14} w={2}>
              {next.live ? 'Finish at' : title}
              {day !== today()
                ? ' · ' + (day === plus(today(), 1) ? 'Tomorrow' : dayTitle(day!))
                : ' · Today'}
            </T>
            <T size={45} color="white" w={4} style={{ letterSpacing: -2 }}>
              {time(value.getHours() * 60 + value.getMinutes())}
            </T>
          </View>
          <View style={{ ...row, gap: 6 }}>
            <Clock3 size={15} color="#FFF" />
            <T w={2} size={13} color="white">
              {hours(next.s)}
            </T>
          </View>
        </>
      ) : (
        <>
          <View style={{ ...row, gap: 6 }}>
            <Sparkles color="#FFDC98" size={15} />
            <T size={12} color="#F9EED8" w={3} style={{ letterSpacing: 1.2 }}>
              {hasRoster ? 'UP NEXT' : 'GET STARTED'}
            </T>
          </View>
          <T size={28} w={4} color="white" style={{ lineHeight: 34, letterSpacing: -1.1 }}>
            {hasRoster ? 'No upcoming\nshifts' : 'Your shifts,\nin one place.'}
          </T>
          <View
            style={{
              ...row,
              alignSelf: 'flex-start',
              borderRadius: 14,
              paddingVertical: 12,
              paddingHorizontal: 15,
              backgroundColor: c.paper,
              gap: 8,
            }}
          >
            <ScanLine size={18} color={c.purple} />
            <T color={c.purple} w={3} size={14}>
              Import roster
            </T>
          </View>
        </>
      )}
    </Tap>
  );
}
export function Home() {
  const { data, day, now } = useApp(),
    id = key(now);
  const active = monday(day) === monday(id) ? day : id;
  const next = nextShift(data, now);
  const week = range(7).map((i) => plus(monday(id), i));
  const has = Object.keys(data.shifts).length > 0;
  const count = week.filter((x) => data.shifts[x] && working(data.shifts[x])).length;
  return (
    <>
      <Hero />
      {next?.conflict && (
        <Tap on={() => open('shift', next.day)}>
          <Notice>Cab scheduled after departure. Tap to review pickup.</Notice>
        </Tap>
      )}
      <View style={{ gap: 7 }}>
        <Section title="This week" action="View calendar" on={() => tab('Calendar', active)} />
        <Card style={{ padding: 10, gap: 7 }}>
          <View style={{ ...row, gap: 2 }}>
            {week.map((d) => (
              <DayButton key={d} id={d} weekly active={active} on={(day) => set({ day })} />
            ))}
          </View>
          {has && (
            <>
              <View style={{ height: 1, backgroundColor: c.line, marginHorizontal: 7 }} />
              <View style={{ ...spread, paddingHorizontal: 10, paddingVertical: 4 }}>
                <Muted>
                  {count} {count === 1 ? 'shift' : 'shifts'} this week
                </Muted>
                <T size={13} w={3}>
                  {span(
                    week.reduce(
                      (v, x) =>
                        v +
                        (data.shifts[x] ? duration(data.shifts[x]) + (data.shifts[x].overtime || 0) : 0),
                      0,
                    ),
                  )}{' '}
                  scheduled
                </T>
              </View>
            </>
          )}
        </Card>
      </View>
      {has ? (
        <View style={{ gap: 8 }}>
          <Section
            title={active === id ? 'Today’s plan' : dayTitle(active)}
            action={data.shifts[active] ? 'Edit shift' : undefined}
            on={() => open('shift', active)}
          />
          <Slot day={active} />
        </View>
      ) : (
        <View style={{ gap: 9 }}>
          <Section title={active === id ? 'Plan your first shift' : dayTitle(active)} />
          <Card style={{ gap: 12 }}>
            <Item
              icon={Plus}
              title="Add manually"
              detail={'Set hours for ' + dayTitle(active)}
              on={() => open('shift', active)}
            />
            {line}
            <Item
              icon={FileSpreadsheet}
              color="#137560"
              bg="#E2F5ED"
              title="Try a sample roster"
              detail="Preview a week before saving"
              on={() => open('import', 'sample')}
            />
          </Card>
        </View>
      )}
      {has && <Btn title="Import another roster" icon={ScanLine} kind="soft" on={() => open('import')} />}
    </>
  );
}
export function CalendarScreen() {
  const day = useApp((s) => s.day),
    d = useApp((s) => s.data);
  const days = monthDays(day),
    lead = weekday(days[0]),
    slots = Math.ceil((lead + days.length) / 7);
  const legend = [
    ...new Map(
      days
        .map((k) => d.shifts[k])
        .filter(Boolean)
        .map((t) => [t.code, t]),
    ).values(),
  ];
  return (
    <>
      <MonthNav day={day} on={(day) => set({ day })} />
      <Card style={{ padding: 12, gap: 5 }}>
        <View style={{ ...row, gap: 4, marginVertical: 7 }}>
          {weekdays.map((w) => (
            <View key={w} style={{ ...center, flex: 1 }}>
              <T size={11} color={c.muted} w={3}>
                {w}
              </T>
            </View>
          ))}
        </View>
        {range(slots).map((w) => (
          <View key={w} style={{ ...row, gap: 4 }}>
            {range(7).map((i) => {
              const id = days[w * 7 + i - lead];
              return id ? (
                <DayButton key={id} id={id} active={day} on={(day) => set({ day })} />
              ) : (
                <View key={i} style={{ flex: 1, borderWidth: 1, borderColor: 'transparent' }} />
              );
            })}
          </View>
        ))}
        {!!legend.length && (
          <View style={{ ...wrap, paddingTop: 8 }}>
            {legend.map((t) => (
              <View key={t.code} style={{ ...row, gap: 4 }}>
                <View
                  style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: themes[t.kind][0] }}
                />
                <T size={11} color={c.muted}>
                  {t.code} · {t.name}
                </T>
              </View>
            ))}
          </View>
        )}
      </Card>
      <View style={{ gap: 9 }}>
        <Section title={dayTitle(day)} action="Today" on={() => set({ day: today() })} />
        <Slot day={day} />
      </View>
      <Btn title="Import roster" icon={ScanLine} on={() => open('import')} kind="soft" />
    </>
  );
}
