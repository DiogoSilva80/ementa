import { ReactNode, useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleProp, Text, TextInput, TextInputProps, TextProps, TextStyle, View, ViewStyle } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon, IconName } from './icons';
import { F, useSize, useT } from './theme';

type V = 'h1' | 'h2' | 'h3' | 'body' | 'small' | 'strong';
const T: Record<V, TextStyle> = {
  h1: { fontFamily: F.b, fontSize: 32, lineHeight: 36, letterSpacing: -.4 },
  h2: { fontFamily: F.b, fontSize: 22, lineHeight: 27 },
  h3: { fontFamily: F.s, fontSize: 17, lineHeight: 21 },
  body: { fontSize: 16, lineHeight: 23 }, strong: { fontSize: 16, lineHeight: 22, fontWeight: '600' }, small: { fontSize: 14, lineHeight: 19 },
};
export function Txt({ v = 'body', dim, color, style, ...p }: TextProps & { v?: V; dim?: boolean; color?: string }) {
  const t = useT();
  return <Text accessibilityRole={v === 'h1' || v === 'h2' ? 'header' : undefined} {...p} style={[T[v], { color: color ?? (dim ? t.dim : t.ink) }, style]} />;
}

export function Btn({ label, icon, iconRight, onPress, kind = 'main', disabled, style }: { label: string; icon?: IconName; iconRight?: IconName; onPress: () => void; kind?: 'main' | 'soft' | 'plain' | 'danger'; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useT();
  const bg = { main: t.blue, soft: t.soft, plain: 'transparent', danger: t.red }[kind], fg = { main: t.onBlue, soft: t.blue, plain: t.blue, danger: t.onRed }[kind];
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => [{ minHeight: 48, paddingHorizontal: kind === 'plain' ? 8 : 18, borderRadius: 10, backgroundColor: bg, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, opacity: disabled ? .4 : pressed ? .75 : 1 }, style]}>
      {icon && <Icon name={icon} size={20} color={fg} />}
      <Text numberOfLines={1} style={{ fontFamily: F.s, fontSize: 16, color: fg, flexShrink: 1 }}>{label}</Text>
      {iconRight && <Icon name={iconRight} size={20} color={fg} />}
    </Pressable>
  );
}
export function IconBtn({ icon, label, onPress, color, fill, disabled, style }: { icon: IconName; label: string; onPress: () => void; color?: string; fill?: boolean; disabled?: boolean; style?: StyleProp<ViewStyle> }) {
  const t = useT();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} disabled={disabled} onPress={onPress} hitSlop={4}
      style={({ pressed }) => [{ width: 44, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center', opacity: disabled ? .3 : pressed ? .5 : 1 }, style]}>
      <Icon name={icon} color={color ?? t.blue} fill={fill} />
    </Pressable>
  );
}
export function Chip({ label, on, onPress }: { label: string; on?: boolean; onPress: () => void }) {
  const t = useT();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ selected: !!on }} onPress={onPress}
      style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', paddingHorizontal: 14, borderRadius: 8, borderWidth: 1.5, borderColor: on ? t.blue : t.line, backgroundColor: on ? t.blue : t.bg, opacity: pressed ? .7 : 1 })}>
      <Text style={{ fontFamily: F.m, fontSize: 15, color: on ? t.onBlue : t.ink }}>{label}</Text>
    </Pressable>
  );
}
export function Stepper({ value, onChange, min = 1, max = 30, step = 1, text, label }: { value: number; step?: number; text?: string; onChange: (n: number) => void; min?: number; max?: number; label: string }) {
  const t = useT();
  return (
    <View accessible accessibilityRole="adjustable" accessibilityLabel={label} accessibilityValue={{ text: text ?? String(value) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]} onAccessibilityAction={e => onChange(Math.min(max, Math.max(min, value + (e.nativeEvent.actionName === 'increment' ? step : -step))))}
      style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: t.soft, borderRadius: 10, alignSelf: 'flex-start' }}>
      <IconBtn icon="minus" label={`${label}: menos`} disabled={value <= min} onPress={() => onChange(value - step)} />
      <Text style={{ fontFamily: F.b, fontSize: 18, color: t.ink, minWidth: 26, textAlign: 'center' }}>{text ?? value}</Text>
      <IconBtn icon="plus" label={`${label}: mais`} disabled={value >= max} onPress={() => onChange(value + step)} />
    </View>
  );
}
export function Field({ label, hint, style, ...p }: TextInputProps & { label: string; hint?: string }) {
  const t = useT(), [on, set] = useState(false);
  return (
    <View style={{ gap: 6 }}>
      <Txt v="h3">{label}</Txt>
      <TextInput accessibilityLabel={label} placeholderTextColor={t.dim} {...p} onFocus={e => { set(true); p.onFocus?.(e); }} onBlur={e => { set(false); p.onBlur?.(e); }}
        style={[{ borderWidth: 1.5, borderColor: on ? t.blue : t.line, borderRadius: 10, backgroundColor: t.bg, color: t.ink, fontSize: 16, lineHeight: 23, paddingHorizontal: 12, paddingVertical: 11, minHeight: 48, textAlignVertical: p.multiline ? 'top' : 'center' }, Platform.OS === 'web' && ({ outlineStyle: 'none' } as any), style]} />
      {hint && <Txt v="small" dim>{hint}</Txt>}
    </View>
  );
}
/** Ecrã com margem segura e largura de leitura. */
export function Page({ children, max = 1180, top = true, footer }: { children: ReactNode; max?: number; top?: boolean; footer?: ReactNode }) {
  const t = useT(), i = useSafeAreaInsets(), { tablet } = useSize();
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={top ? 0 : 90} style={{ flex: 1, backgroundColor: t.bg }}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: (top ? i.top : 0) + (tablet ? 24 : 14), paddingBottom: (top || footer ? 0 : i.bottom) + 32, paddingHorizontal: tablet ? 28 : 16, alignItems: 'center' }}>
        <View style={{ width: '100%', maxWidth: max }}>{children}</View>
      </ScrollView>
      {footer}
    </KeyboardAvoidingView>
  );
}
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const t = useT(), i = useSafeAreaInsets(), { tablet, height } = useSize();
  return (
    <Modal visible={open} transparent animationType={tablet ? 'fade' : 'slide'} onRequestClose={onClose} supportedOrientations={['portrait', 'landscape']}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, justifyContent: tablet ? 'center' : 'flex-end', alignItems: 'center' }}>
        <Pressable accessibilityLabel="Fechar" onPress={onClose} style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: t.veil }} />
        <View accessibilityViewIsModal style={{ width: '100%', maxWidth: 520, maxHeight: height * .88, backgroundColor: t.bg, borderTopLeftRadius: 16, borderTopRightRadius: 16, borderBottomLeftRadius: tablet ? 16 : 0, borderBottomRightRadius: tablet ? 16 : 0 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 8, paddingTop: 10 }}>
            <Txt v="h2" style={{ flex: 1 }}>{title}</Txt>
            <IconBtn icon="x" label="Fechar" onPress={onClose} color={t.dim} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ padding: 20, paddingTop: 8, gap: 16, paddingBottom: 20 + (tablet ? 0 : i.bottom) }}>{children}</ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}
export const Row = ({ children, style, gap = 8, wrap }: { children: ReactNode; style?: StyleProp<ViewStyle>; gap?: number; wrap?: boolean }) => <View style={[{ flexDirection: 'row', alignItems: 'center', gap, flexWrap: wrap ? 'wrap' : 'nowrap' }, style]}>{children}</View>;
export function Notice({ children }: { children: string }) {
  const t = useT();
  return <View accessibilityLiveRegion="polite" style={{ backgroundColor: t.soft, borderRadius: 10, padding: 14 }}><Txt>{children}</Txt></View>;
}
