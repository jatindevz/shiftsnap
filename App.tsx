import 'react-native-url-polyfill/auto';
import { useEffect, useRef } from 'react';
import {
  AppState,
  BackHandler,
  KeyboardAvoidingView,
  ScrollView,
  View,
  Platform,
  ActivityIndicator,
  Image,
} from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import Bell from 'lucide-react-native/icons/bell';
import CalendarDays from 'lucide-react-native/icons/calendar-days';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import Ellipsis from 'lucide-react-native/icons/ellipsis';
import House from 'lucide-react-native/icons/house';
import ScanLine from 'lucide-react-native/icons/scan-line';
import Wallet from 'lucide-react-native/icons/wallet';
import SlidersHorizontal from 'lucide-react-native/icons/sliders-horizontal';
import type { LucideIcon } from 'lucide-react-native';
import Plus from 'lucide-react-native/icons/plus';
import UserRound from 'lucide-react-native/icons/user-round';
import { get, open, set, syncAlerts, tab, useApp, Tab } from './src/store';
import { key, today } from './src/model';
import { T, Tap, c, row, spread, center, Round, Notice } from './src/ui/kit';
import { CalendarScreen, Home } from './src/ui/Schedule';
import { ShiftEditor, Templates } from './src/ui/Editor';
import { Import } from './src/ui/Import';
import { Alerts, HistoryPage, More, Pay, SettingsPage } from './src/ui/Other';
import { Backup } from './src/ui/Backup';
const sections = { Home, Calendar: CalendarScreen, Pay, More };
const pages = {
  shift: ShiftEditor,
  templates: Templates,
  preferences: SettingsPage,
  import: Import,
  rates: () => <SettingsPage rates />,
  history: HistoryPage,
  alerts: Alerts,
  partner: () => <Backup partner />,
  backup: Backup,
};
const titles = {
  shift: 'Shift details',
  templates: 'Shift templates',
  preferences: 'Preferences',
  import: 'Import roster',
  rates: 'Pay settings',
  history: 'Change history',
  alerts: 'Reminders',
  partner: 'Time together',
  backup: 'Backup & restore',
};
const nav: [Tab | 'Scan', LucideIcon][] = [
  ['Home', House],
  ['Calendar', CalendarDays],
  ['Scan', ScanLine],
  ['Pay', Wallet],
  ['More', Ellipsis],
];

function Screen() {
  const state = useApp(),
    { tab: active, modal, data, msg, notice } = state;
  const insets = useSafeAreaInsets();
  const scroll = useRef<ScrollView>(null);
  const Page = modal ? pages[modal] : sections[active];
  const name = data.prefs.name.trim();

  useEffect(() => {
    const tick = () => {
      const newTime = new Date();
      const prev = get();
      if (key(prev.now) !== key(newTime) && prev.day === key(prev.now) && !prev.modal)
        set({ day: key(newTime) });
      set({ now: newTime });
    };
    const timer = setInterval(tick, 30000);
    const focus = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        tick();
        syncAlerts();
      }
    });
    const back = BackHandler.addEventListener('hardwareBackPress', () => {
      if (get().modal) {
        open();
        return true;
      }
      if (get().tab !== 'Home') {
        tab('Home', today());
        return true;
      }
      return false;
    });
    syncAlerts();
    return () => {
      focus.remove();
      back.remove();
      clearInterval(timer);
    };
  }, []);
  return (
    <View style={{ flex: 1, alignItems: 'center', backgroundColor: '#EBEBF4' }}>
      <StatusBar style="dark" />
      <KeyboardAvoidingView
        style={{ width: '100%', maxWidth: 510, flex: 1, backgroundColor: c.bg, paddingTop: insets.top }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={{ ...spread, paddingHorizontal: 20, height: 76 }}>
          {modal ? (
            <>
              <Round icon={ChevronLeft} on={() => open()} label="Back" />
              <T size={19} w={3} lines={1}>
                {titles[modal]}
              </T>
              <View style={{ width: 42 }} />
            </>
          ) : (
            <>
              {active === 'Home' ? (
                <View style={row}>
                  <Image
                    source={require('./assets/icon.png')}
                    style={{ width: 35, height: 35, borderRadius: 12 }}
                  />
                  <T size={23} w={4} style={{ letterSpacing: -1.2 }}>
                    ShiftSnap
                  </T>
                </View>
              ) : (
                <T size={28} w={4}>
                  {active === 'Pay' ? 'Earnings' : active}
                </T>
              )}
              <View style={{ ...row, gap: 9 }}>
                {active === 'Home' ? (
                  <>
                    <Round icon={Bell} label="Reminders" on={() => open('alerts')} />
                    <Tap
                      label="Profile"
                      on={() => open('preferences')}
                      style={{
                        ...center,
                        width: 42,
                        height: 42,
                        borderRadius: 22,
                        backgroundColor: '#E7E2FF',
                      }}
                    >
                      {name ? (
                        <T color={c.purple} w={4} size={16}>
                          {name
                            .split(/\s+/)
                            .slice(0, 2)
                            .map((x) => x[0])
                            .join('')
                            .toUpperCase()}
                        </T>
                      ) : (
                        <UserRound color={c.purple} size={21} />
                      )}
                    </Tap>
                  </>
                ) : active === 'Calendar' ? (
                  <Round
                    label="Add shift"
                    icon={Plus}
                    bg={c.purple}
                    color="white"
                    on={() => open('shift')}
                  />
                ) : active === 'Pay' ? (
                  <Round icon={SlidersHorizontal} label="Pay settings" on={() => open('rates')} />
                ) : null}
              </View>
            </>
          )}
        </View>
        <ScrollView
          key={modal || active}
          ref={scroll}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 19,
            paddingBottom: modal ? 36 + insets.bottom : 32,
            gap: 18,
            paddingTop: 4,
          }}
        >
          {!!notice && <Notice tone="error">{notice}</Notice>}
          <Page />
        </ScrollView>
        {!modal && (
          <View
            style={{
              ...row,
              backgroundColor: c.paper,
              borderTopWidth: 1,
              borderTopColor: c.line,
              paddingTop: 8,
              paddingBottom: Math.max(insets.bottom, 10),
              paddingHorizontal: 8,
              gap: 0,
            }}
          >
            {nav.map(([name, Icon]) => {
              const selected = name === active;
              if (name === 'Scan')
                return (
                  <Tap
                    key={name}
                    label="Scan roster"
                    on={() => open('import')}
                    style={{ flex: 1, ...center }}
                  >
                    <View
                      style={{
                        ...center,
                        backgroundColor: c.purple,
                        borderRadius: 19,
                        width: 54,
                        height: 53,
                        boxShadow: '0 5px 12px #5044D338',
                      }}
                    >
                      <Icon size={27} color="white" />
                    </View>
                  </Tap>
                );
              return (
                <Tap
                  key={name}
                  selected={selected}
                  label={name}
                  on={() => {
                    if (selected) scroll.current?.scrollTo({ y: 0 });
                    tab(name, name === 'Home' ? today() : undefined);
                  }}
                  style={{ flex: 1, ...center, gap: 4, height: 55 }}
                >
                  <Icon
                    size={22}
                    strokeWidth={selected ? 2.5 : 1.9}
                    color={selected ? c.purple : c.muted}
                  />
                  <T size={11} w={selected ? 3 : 2} color={selected ? c.purple : c.muted}>
                    {name}
                  </T>
                </Tap>
              );
            })}
          </View>
        )}
        {!!msg && (
          <Tap
            label="Dismiss message"
            on={() => set({ msg: '' })}
            style={{
              position: 'absolute',
              bottom: insets.bottom + (modal ? 16 : 82),
              marginHorizontal: 18,
              borderRadius: 14,
              paddingVertical: 13,
              paddingHorizontal: 18,
              backgroundColor: c.ink,
              alignSelf: 'center',
            }}
          >
            <T color="white" size={14}>
              {msg}
            </T>
          </Tap>
        )}
      </KeyboardAvoidingView>
    </View>
  );
}
export default function App() {
  const [loaded, error] = useFonts({
    Regular: require('@expo-google-fonts/dm-sans/400Regular/DMSans_400Regular.ttf'),
    Medium: require('@expo-google-fonts/dm-sans/500Medium/DMSans_500Medium.ttf'),
    Semi: require('@expo-google-fonts/dm-sans/600SemiBold/DMSans_600SemiBold.ttf'),
    Bold: require('@expo-google-fonts/dm-sans/700Bold/DMSans_700Bold.ttf'),
    Extra: require('@expo-google-fonts/dm-sans/800ExtraBold/DMSans_800ExtraBold.ttf'),
  });
  if (!loaded && !error)
    return (
      <View style={{ flex: 1, ...center }}>
        <ActivityIndicator color={c.purple} />
      </View>
    );
  return (
    <SafeAreaProvider>
      <Screen />
    </SafeAreaProvider>
  );
}
