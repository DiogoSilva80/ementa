import { useMemo, useRef, useState } from 'react';
import { AccessibilityInfo, Animated, PanResponder, View } from 'react-native';
import { Cloth } from '../Cloth';
import { fits, suits } from '../core/plan';
import { kcalText, nutrition } from '../core/nutrition';
import { recipeCost } from '../core/shopping';
import { SUGGESTIONS } from '../core/suggestions';
import type { Recipe } from '../core/types';
import { useNav } from '../nav';
import { useStore, useWeek } from '../store';
import { euro, useSize, useT } from '../theme';
import { Btn, IconBtn, Row, Txt } from '../ui';
import { slotLabel } from './Week';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const shuffle = <T,>(a: T[]) => { const b = [...a]; for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; };

/** Direita: entra na próxima refeição vazia. Esquerda: passa à frente. */
export function Swipe() {
  const nav = useNav(), t = useT(), { width, height } = useSize(), ins = useSafeAreaInsets();
  const { recipes, prefs, prices, plan, setSlot } = useStore(), { slots, total } = useWeek();
  const pool = useMemo(() => shuffle([...recipes, ...SUGGESTIONS.filter(s => !recipes.some(r => r.id === s.id))].filter(r => fits(r, prefs))), []);
  const [gone, setGone] = useState<{ id: string; slot?: string }[]>([]);
  const empty = slots.filter(s => !plan[s]);
  // salta uma refeição para a qual já não haja cartas (ex.: acabaram os pequenos-almoços)
  const deck = (s: string) => pool.filter(r => suits(r, s.split('/')[1]) && !gone.some(g => g.id === r.id) && !Object.entries(plan).some(([k, e]) => slots.includes(k) && e.recipeId === r.id));
  const slot = empty.find(s => deck(s).length);
  const cards = slot ? deck(slot) : [], card = cards[0], next = cards[1];

  const x = useRef(new Animated.Value(0)).current;
  const act = useRef<(yes: boolean) => void>(() => {});
  act.current = yes => {
    if (!card || !slot) return;
    Animated.timing(x, { toValue: (yes ? 1 : -1) * (width + 200), duration: 180, useNativeDriver: false }).start(() => {
      if (yes) { setSlot(slot, { recipeId: card.id, servings: prefs.people }); AccessibilityInfo.announceForAccessibility(`${card.title}: ${slotLabel(slot)}`); }
      setGone(g => [...g, { id: card.id, slot: yes ? slot : undefined }]);
      x.setValue(0);
    });
  };
  const pan = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 8 && Math.abs(g.dx) > Math.abs(g.dy),
    onPanResponderMove: (_, g) => x.setValue(g.dx),
    onPanResponderRelease: (_, g) => (Math.abs(g.dx) > 110 || Math.abs(g.vx) > .8 ? act.current(g.dx > 0) : Animated.spring(x, { toValue: 0, useNativeDriver: false }).start()),
    onPanResponderTerminate: () => Animated.spring(x, { toValue: 0, useNativeDriver: false }).start(),
  })).current;
  const undo = () => { const l = gone[gone.length - 1]; if (l?.slot) setSlot(l.slot, null); setGone(g => g.slice(0, -1)); };
  const w = Math.min(width - 40, 420), h = Math.min(height - 330 - ins.bottom, 520);

  const face = (r: Recipe) => (
    <View style={{ width: w, height: h, borderRadius: 16, overflow: 'hidden', borderWidth: 1, borderColor: t.line, backgroundColor: t.card }}>
      <Cloth recipe={r} scale={2.4} style={{ flex: 1 }} />
      <View style={{ padding: 18, gap: 4 }}>
        <Txt v="h2" numberOfLines={2}>{r.title}</Txt>
        <Txt dim>{[r.minutes && `${r.minutes} min`, `${euro(recipeCost(r, 1, prefs.zone, prices))}/dose`, prefs.showKcal && kcalText(nutrition(r).kcal), recipes.some(m => m.id === r.id) ? 'Guardada' : 'Sugestão'].filter(Boolean).join(' · ')}</Txt>
        <Txt v="small" dim numberOfLines={2}>{r.ingredients.filter(i => i.unit !== 'qb').slice(0, 7).map(i => i.name).join(', ')}</Txt>
      </View>
    </View>
  );
  const done = slots.length - empty.length;
  return (
    <View style={{ flex: 1, backgroundColor: t.bg, alignItems: 'center', paddingHorizontal: 20, paddingTop: 10, paddingBottom: ins.bottom + 16 }}>
      <View style={{ width: w, gap: 8, marginBottom: 14 }}>
        <Row style={{ justifyContent: 'space-between', alignItems: 'baseline' }}><Txt v="h2">{slot ? slotLabel(slot) : 'Ementa'}</Txt><Txt dim>{done} de {slots.length} · {euro(total)}</Txt></Row>
        <Row gap={3}>{slots.map(s => <View key={s} style={{ flex: 1, height: 6, borderRadius: 2, backgroundColor: plan[s] ? t.blue : t.soft }} />)}</Row>
      </View>
      {card ? <>
        <View style={{ height: h, width: w }}>
          {next && <View style={{ position: 'absolute', transform: [{ scale: .95 }, { translateY: 14 }] }}>{face(next)}</View>}
          <Animated.View {...pan.panHandlers} style={[{ transform: [{ translateX: x }, { rotate: x.interpolate({ inputRange: [-400, 0, 400], outputRange: ['-14deg', '0deg', '14deg'] }) }] }, { touchAction: 'pan-y', userSelect: 'none', cursor: 'grab' } as any]}>
            {face(card)}
            <Animated.View style={{ position: 'absolute', top: 20, left: 20, opacity: x.interpolate({ inputRange: [20, 110], outputRange: [0, 1], extrapolate: 'clamp' }), backgroundColor: t.blue, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8 }}><Txt v="h2" color={t.onBlue}>Entra</Txt></Animated.View>
            <Animated.View style={{ position: 'absolute', top: 20, right: 20, opacity: x.interpolate({ inputRange: [-110, -20], outputRange: [1, 0], extrapolate: 'clamp' }), backgroundColor: t.red, borderRadius: 8, paddingHorizontal: 14, paddingVertical: 8 }}><Txt v="h2" color={t.onRed}>Hoje não</Txt></Animated.View>
          </Animated.View>
        </View>
        <Row gap={12} style={{ marginTop: 26, width: w }}>
          <IconBtn icon="undo" label="Voltar atrás" disabled={!gone.length} onPress={undo} />
          <Btn kind="soft" icon="x" label="Hoje não" style={{ flex: 1 }} onPress={() => act.current(false)} />
          <Btn icon="check" label="Entra" style={{ flex: 1 }} onPress={() => act.current(true)} />
        </Row>
      </> : (
        <View style={{ width: w, gap: 14, paddingTop: 24 }}>
          <Txt v="h1">{empty.length ? 'Acabaram as cartas' : 'Semana cheia'}</Txt>
          <Txt dim>{empty.length ? `Ainda há ${empty.length} ${empty.length === 1 ? 'refeição' : 'refeições'} por escolher. Podes baralhar as que passaste à frente ou alargar as preferências.` : `${slots.length} refeições por ${euro(total)}. A lista de compras já está pronta.`}</Txt>
          <Btn label="Ver a ementa" onPress={() => nav.goBack()} />
          {empty.length > 0 && gone.some(g => !g.slot) && <Btn kind="soft" label="Ver outra vez as que passei" onPress={() => setGone(g => g.filter(x => x.slot))} />}
          {!!gone.length && <Btn kind="plain" icon="undo" label="Voltar atrás" onPress={undo} />}
        </View>
      )}
    </View>
  );
}
