import { ReactNode, useState } from 'react';
import {
  Pressable,
  View,
  Text,
  TextStyle,
  ViewStyle,
  TextInput,
  TextInputProps,
  Platform,
  StyleSheet,
} from 'react-native';
import ChevronLeft from 'lucide-react-native/icons/chevron-left';
import ChevronRight from 'lucide-react-native/icons/chevron-right';
import Sun from 'lucide-react-native/icons/sun';
import Moon from 'lucide-react-native/icons/moon';
import Sunrise from 'lucide-react-native/icons/sunrise';
import Sunset from 'lucide-react-native/icons/sunset';
import Coffee from 'lucide-react-native/icons/coffee';
import BriefcaseBusiness from 'lucide-react-native/icons/briefcase-business';
import type { LucideIcon } from 'lucide-react-native';
import Check from 'lucide-react-native/icons/check';
import { Template, monthTitle, shiftMonth, plus, dayTitle } from '../model';
export const c = {
  bg: '#F6F6FB',
  paper: '#FFFFFF',
  ink: '#1B1D33',
  muted: '#686C82',
  line: '#E7E7F0',
  purple: '#5343D7',
  tint: '#EEECFF',
  warn: '#9C520C',
  amber: '#FFF3DF',
  red: '#B83843',
  green: '#147356',
  mint: '#E0F5ED',
};
export const themes: Record<Template['kind'], [string, string, LucideIcon]> = {
  morning: ['#A05A05', '#FFF0CE', Sunrise],
  day: ['#14678F', '#E1F1FF', Sun],
  evening: ['#B34329', '#FFE9DE', Sunset],
  night: ['#5541BD', '#ECE9FE', Moon],
  off: ['#17725C', '#DDF5ED', Coffee],
  unpaid: ['#535872', '#E7E9F1', BriefcaseBusiness],
};
export const row: ViewStyle = { flexDirection: 'row', alignItems: 'center', gap: 10 };
export const spread: ViewStyle = { ...row, justifyContent: 'space-between' };
export const center: ViewStyle = { justifyContent: 'center', alignItems: 'center' };
export const fonts = ['Regular', 'Medium', 'Semi', 'Bold', 'Extra'];
export function T({
  children,
  size = 15,
  w = 1,
  color = c.ink,
  style,
  lines,
}: {
  children?: ReactNode;
  size?: number;
  w?: number;
  color?: string;
  style?: TextStyle;
  lines?: number;
}) {
  return (
    <Text
      numberOfLines={lines}
      maxFontSizeMultiplier={1.35}
      style={{
        fontSize: size,
        fontFamily: fonts[w],
        color,
        letterSpacing: size > 25 ? -1 : size >= 16 ? -0.34 : -0.08,
        lineHeight: Math.round(size * 1.34),
        includeFontPadding: false,
        ...style,
      }}
    >
      {children}
    </Text>
  );
}
export function Muted({ children }: { children: ReactNode }) {
  return (
    <T color={c.muted} size={13}>
      {children}
    </T>
  );
}
export function Tap({
  children,
  on,
  style,
  label,
  disabled = false,
  selected,
}: {
  children: ReactNode;
  on: () => void;
  style?: ViewStyle;
  label?: string;
  disabled?: boolean;
  selected?: boolean;
}) {
  return (
    <Pressable
      disabled={disabled}
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={{ disabled, selected }}
      hitSlop={2}
      onPress={on}
      style={({ pressed }) => ({ opacity: disabled ? 0.48 : pressed ? 0.68 : 1, ...style })}
    >
      {children}
    </Pressable>
  );
}
export function Btn({
  title,
  on,
  icon: Icon,
  kind = 'solid',
  disabled = false,
  style,
}: {
  title: string;
  on: () => void;
  icon?: LucideIcon;
  kind?: 'solid' | 'soft' | 'plain' | 'red' | 'white';
  disabled?: boolean;
  style?: ViewStyle;
}) {
  const color = kind === 'solid' ? c.paper : kind === 'red' ? c.red : c.purple;
  return (
    <Tap
      disabled={disabled}
      on={on}
      style={{
        ...row,
        ...center,
        minHeight: 50,
        paddingHorizontal: 14,
        borderRadius: 16,
        backgroundColor:
          kind === 'solid'
            ? c.purple
            : kind === 'soft'
              ? c.tint
              : kind === 'white'
                ? c.paper
                : 'transparent',
        ...style,
      }}
    >
      {Icon && <Icon color={color} size={19} />}
      <T style={{ flexShrink: 1, textAlign: 'center' }} w={3} color={color}>
        {title}
      </T>
    </Tap>
  );
}
export function Round({
  icon: Icon,
  on,
  label,
  color = c.ink,
  bg = c.paper,
  size = 42,
}: {
  icon: LucideIcon;
  on: () => void;
  label: string;
  color?: string;
  bg?: string;
  size?: number;
}) {
  return (
    <Tap
      label={label}
      on={on}
      style={{ ...center, width: size, height: size, borderRadius: size / 2, backgroundColor: bg }}
    >
      <Icon size={21} strokeWidth={1.9} color={color} />
    </Tap>
  );
}
export function Card({ children, style }: { children: ReactNode; style?: ViewStyle }) {
  return (
    <View
      style={{
        backgroundColor: c.paper,
        borderRadius: 22,
        borderWidth: 1,
        borderColor: '#ECECF3',
        padding: 17,
        gap: 14,
        ...style,
      }}
    >
      {children}
    </View>
  );
}
export function Section({ title, action, on }: { title: string; action?: string; on?: () => void }) {
  return (
    <View style={{ ...spread, minHeight: 32 }}>
      <T size={19} w={3} style={{ flex: 1 }}>
        {title}
      </T>
      {action && on && (
        <Tap on={on} style={{ paddingVertical: 8 }}>
          <T color={c.purple} size={13} w={3}>
            {action}
          </T>
        </Tap>
      )}
    </View>
  );
}
export function Notice({
  children,
  tone = 'warm',
}: {
  children: ReactNode;
  tone?: 'warm' | 'soft' | 'good' | 'error';
}) {
  const [color, bg] =
    tone === 'good'
      ? [c.green, c.mint]
      : tone === 'soft'
        ? [c.purple, c.tint]
        : tone === 'error'
          ? [c.red, '#FEECEF']
          : [c.warn, c.amber];
  return (
    <View style={{ backgroundColor: bg, borderRadius: 15, padding: 13 }}>
      <T color={color} size={13} w={2}>
        {children}
      </T>
    </View>
  );
}
export function Tile({
  icon: Icon,
  color = c.purple,
  bg = c.tint,
  size = 42,
}: {
  icon: LucideIcon;
  color?: string;
  bg?: string;
  size?: number;
}) {
  return (
    <View style={{ ...center, width: size, height: size, borderRadius: size * 0.34, backgroundColor: bg }}>
      <Icon color={color} size={size * 0.5} strokeWidth={2} />
    </View>
  );
}
export function Item({
  icon,
  title,
  detail,
  on,
  color,
  bg,
  right,
}: {
  icon: LucideIcon;
  title: string;
  detail?: string;
  on?: () => void;
  color?: string;
  bg?: string;
  right?: ReactNode;
}) {
  const inside = (
    <>
      <Tile icon={icon} color={color} bg={bg} />
      <View style={{ flex: 1, gap: 2 }}>
        <T w={3}>{title}</T>
        {detail && <Muted>{detail}</Muted>}
      </View>
      {right ?? (on && <ChevronRight color={c.muted} size={18} />)}
    </>
  );
  return on ? (
    <Tap on={on} style={{ ...row, gap: 13, minHeight: 52 }}>
      {inside}
    </Tap>
  ) : (
    <View style={{ ...row, gap: 13 }}>{inside}</View>
  );
}
export function Field({ label, flex, ...props }: TextInputProps & { label: string; flex?: number }) {
  return (
    <View style={{ gap: 6, flex }}>
      <T size={13} w={2} color={c.muted}>
        {label}
      </T>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor="#888BA0"
        maxFontSizeMultiplier={1.25}
        autoCorrect={false}
        autoCapitalize="none"
        {...props}
        style={{
          minHeight: 48,
          borderWidth: 1,
          borderColor: '#DBDDE9',
          backgroundColor: c.paper,
          paddingHorizontal: 13,
          paddingVertical: 11,
          fontFamily: 'Medium',
          fontSize: 16,
          color: c.ink,
          borderRadius: 13,
          textAlignVertical: props.multiline ? 'top' : 'center',
          ...StyleSheet.flatten(props.style),
        }}
      />
    </View>
  );
}
export function Chip({
  label,
  active,
  on,
  bg = c.tint,
  color = c.purple,
}: {
  label: string;
  active?: boolean;
  on: () => void;
  bg?: string;
  color?: string;
}) {
  return (
    <Tap
      on={on}
      selected={!!active}
      style={{
        ...row,
        ...center,
        gap: 5,
        paddingHorizontal: 12,
        paddingVertical: 9,
        minHeight: 41,
        borderColor: active ? color : c.line,
        borderWidth: 1,
        borderRadius: 13,
        backgroundColor: active ? bg : c.paper,
      }}
    >
      {active && <Check size={14} color={color} />}
      <T color={active ? color : c.ink} w={3} size={13}>
        {label}
      </T>
    </Tap>
  );
}
export function MonthNav({ day, on }: { day: string; on: (v: string) => void }) {
  return (
    <View style={spread}>
      <Round icon={ChevronLeft} on={() => on(shiftMonth(day, -1))} label="Previous month" />
      <T size={18} w={3}>
        {monthTitle(day)}
      </T>
      <Round icon={ChevronRight} on={() => on(shiftMonth(day, 1))} label="Next month" />
    </View>
  );
}
export function DateNav({ day, on }: { day: string; on: (v: string) => void }) {
  return (
    <View style={spread}>
      <Round icon={ChevronLeft} on={() => on(plus(day, -1))} label="Previous day" />
      <T size={17} w={3}>
        {dayTitle(day)} {day.slice(0, 4)}
      </T>
      <Round icon={ChevronRight} on={() => on(plus(day, 1))} label="Next day" />
    </View>
  );
}
export const wrap: ViewStyle = { ...row, flexWrap: 'wrap', gap: 8 };
export const line = <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: c.line }} />;
export function IntField({
  label,
  value,
  on,
  max = 720,
  flex,
}: {
  label: string;
  value: number;
  on: (n: number) => void;
  max?: number;
  flex?: number;
}) {
  const [empty, emptySet] = useState(false);
  return (
    <Field
      label={label}
      keyboardType="number-pad"
      value={empty && !value ? '' : String(value)}
      onBlur={() => emptySet(false)}
      flex={flex}
      selectTextOnFocus
      onChangeText={(s) => {
        if (/^\d*$/.test(s) && +s <= max) {
          emptySet(!s);
          on(+s);
        }
      }}
    />
  );
}
export function Clock({
  label,
  value,
  on,
  flex = 1,
  placeholder = 'HH:MM',
}: {
  label: string;
  value: string;
  on: (v: string) => void;
  flex?: number;
  placeholder?: string;
}) {
  return (
    <Field
      label={label}
      value={value}
      onChangeText={(s) => {
        const input = s.replace(/[^0-9:]/g, '');
        on(input.includes(':') || input.length <= 2 ? input : input.slice(0, 2) + ':' + input.slice(2));
      }}
      flex={flex}
      maxLength={5}
      placeholder={placeholder}
      keyboardType={Platform.OS === 'web' ? 'default' : 'numbers-and-punctuation'}
    />
  );
}
export const num = (v: number) => Number(v.toFixed(2));
