import { Gabarito_500Medium } from '@expo-google-fonts/gabarito/500Medium';
import { Gabarito_600SemiBold } from '@expo-google-fonts/gabarito/600SemiBold';
import { Gabarito_700Bold } from '@expo-google-fonts/gabarito/700Bold';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNavigationContainerRef, DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useFonts } from 'expo-font';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { Platform, Pressable, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { generate, weekSlots } from './src/core/plan';
import { SUGGESTIONS } from './src/core/suggestions';
import { Icon, IconName } from './src/icons';
import type { Stack } from './src/nav';
import { Shared, useShared } from './src/platform/share';
import { Cook } from './src/screens/Cook';
import { Editor } from './src/screens/Editor';
import { Import } from './src/screens/Import';
import { RecipeScreen } from './src/screens/Recipe';
import { Pick, Recipes } from './src/screens/Recipes';
import { Settings } from './src/screens/Settings';
import { Shopping } from './src/screens/Shopping';
import { Swipe } from './src/screens/Swipe';
import { Week } from './src/screens/Week';
import { useStore } from './src/store';
import { F, useSize, useT } from './src/theme';
import { clock, left, useNow, useTimers } from './src/timers';
import { Txt } from './src/ui';

const S = createNativeStackNavigator<Stack>(), Tab = createBottomTabNavigator(), nav = createNavigationContainerRef<Stack>();
const ICONS: Record<string, IconName> = { Ementa: 'week', Receitas: 'book', Compras: 'basket', Preferências: 'prefs' };

/** Temporizador a correr visível fora do modo de cozinha. */
function Running() {
  const t = useT(), now = useNow(), timers = useTimers(s => s.timers);
  if (!timers.length) return null;
  const x = [...timers].sort((a, b) => left(a, now) - left(b, now))[0], l = left(x, now);
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Voltar a cozinhar ${x.recipe}`} onPress={() => nav.navigate('Cook', { id: x.recipeId, servings: x.servings, step: x.step })}
      style={{ backgroundColor: t.red, flexDirection: 'row', alignItems: 'center', gap: 10, paddingHorizontal: 16, minHeight: 48 }}>
      <Icon name="timer" size={20} color={t.onRed} /><Txt style={{ fontFamily: F.b, fontSize: 18 }} color={t.onRed}>{l ? clock(l) : 'Já!'}</Txt><Txt v="small" numberOfLines={1} color={t.onRed} style={{ flex: 1 }}>{x.recipe}{timers.length > 1 ? ` e mais ${timers.length - 1}` : ''}</Txt>
    </Pressable>
  );
}

function Bar({ state, navigation }: any) {
  const t = useT(), { tablet } = useSize(), i = useSafeAreaInsets();
  const items = state.routes.map((r: any, k: number) => {
    const on = state.index === k;
    return (
      <Pressable key={r.key} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={r.name} onPress={() => navigation.navigate(r.name)}
        style={{ flex: tablet ? undefined : 1, minHeight: tablet ? 72 : 56, alignItems: 'center', justifyContent: 'center', gap: 3 }}>
        <View style={{ backgroundColor: on ? t.blue : 'transparent', borderRadius: 8, paddingHorizontal: 14, paddingVertical: 4 }}><Icon name={ICONS[r.name]} color={on ? t.onBlue : t.dim} /></View>
        <Txt style={{ fontFamily: F.m, fontSize: 12, lineHeight: 15 }} color={on ? t.blue : t.dim}>{r.name}</Txt>
      </Pressable>
    );
  });
  return tablet
    ? <View style={{ width: 104 + i.left, paddingLeft: i.left, paddingTop: i.top + 20, gap: 8, backgroundColor: t.bg, borderRightWidth: 1, borderRightColor: t.line }}>{items}</View>
    : <View style={{ backgroundColor: t.bg, borderTopWidth: 1, borderTopColor: t.line }}><Running /><View style={{ flexDirection: 'row', paddingBottom: Math.max(i.bottom, 4), paddingTop: 4 }}>{items}</View></View>;
}

function Tabs() {
  const { tablet } = useSize();
  return (
    <View style={{ flex: 1 }}>
      <Tab.Navigator tabBar={p => <Bar {...p} />} screenOptions={{ headerShown: false, tabBarPosition: tablet ? 'left' : 'bottom' }}>
        <Tab.Screen name="Ementa" component={Week} /><Tab.Screen name="Receitas" component={Recipes} /><Tab.Screen name="Compras" component={Shopping} /><Tab.Screen name="Preferências" component={Settings} />
      </Tab.Navigator>
      {tablet && <Running />}
    </View>
  );
}

export default function App() {
  const t = useT();
  const [fonts, fontError] = useFonts({ Gabarito_500Medium, Gabarito_600SemiBold, Gabarito_700Bold });
  const [loaded, setLoaded] = useState(useStore.persist.hasHydrated()), pending = useRef<Shared | null>(null);
  useEffect(() => useStore.persist.onFinishHydration(() => setLoaded(true)), []);
  useEffect(() => {
    // Demonstração no browser: abre já com uma semana preenchida.
    if (!loaded || Platform.OS !== 'web') return;
    const s = useStore.getState();
    if (Object.keys(s.plan).length) return;
    const slots = weekSlots(s.week, s.prefs.meals).filter((_, i) => i !== 9 && i !== 12);
    s.mergePlan(generate({ slots, keep: {}, pool: SUGGESTIONS, saved: new Set(s.recipes.map(r => r.id)), prefs: s.prefs, book: {} }).plan);
  }, [loaded]);
  const receive = (s: Shared) => { if (nav.isReady()) nav.navigate('Import', { text: s.text, video: s.video }); else pending.current = s; };
  useShared(receive);
  if (!loaded || (!fonts && !fontError)) return <View style={{ flex: 1, backgroundColor: t.bg }} />;
  return (
    <SafeAreaProvider>
      <StatusBar style="auto" />
      <NavigationContainer ref={nav} documentTitle={{ enabled: false }} onReady={() => { if (pending.current) { receive(pending.current); pending.current = null; } }}
        theme={{ ...DefaultTheme, colors: { ...DefaultTheme.colors, background: t.bg, card: t.bg, text: t.ink, border: t.line, primary: t.blue } }}>
        <S.Navigator screenOptions={{ headerTintColor: t.blue, headerShadowVisible: false, headerTitleStyle: { fontFamily: F.s, color: t.ink }, headerBackButtonDisplayMode: 'minimal', title: '' }}>
          <S.Screen name="Tabs" component={Tabs} options={{ headerShown: false }} />
          <S.Screen name="Recipe" component={RecipeScreen} getId={({ params }) => params.id} />
          <S.Screen name="Editor" component={Editor} options={({ route }) => ({ title: route.params?.id ? 'Editar receita' : 'Nova receita' })} />
          <S.Screen name="Import" component={Import} />
          <S.Screen name="Swipe" component={Swipe} options={{ title: 'Escolher pratos', gestureEnabled: false }} />
          <S.Screen name="Pick" component={Pick} options={{ title: 'Escolher prato' }} />
          <S.Screen name="Cook" component={Cook} options={{ headerShown: false, presentation: 'fullScreenModal' }} />
        </S.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
