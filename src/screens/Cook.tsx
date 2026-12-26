import { useKeepAwake } from 'expo-keep-awake';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { RouteProp, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { match, stem } from '../core/catalog';
import { findTimers, formatAmount } from '../core/parse';
import type { Recipe } from '../core/types';
import { Stack, useNav } from '../nav';
import { useRecipe } from '../store';
import { F, useSize, useT } from '../theme';
import { clock, left, Timer, useNow, useTimers } from '../timers';
import { Btn, IconBtn, Row, Sheet, Txt } from '../ui';

/** Ingredientes referidos num passo, para não ter de voltar atrás ver quantidades. */
export function usedIn(r: Recipe, step: string) {
  const s = ` ${stem(step)} `;
  return r.ingredients.filter(i => {
    if (i.unit === 'qb') return false;
    const names = [stem(i.name), ...(match(i.name)?.syn ?? [])];
    return names.some(x => s.includes(` ${x} `)) || (stem(i.name).split(' ')[0].length > 3 && s.includes(` ${stem(i.name).split(' ')[0]} `));
  });
}

export function TimerBar({ now, onOpen }: { now: number; onOpen?: (t: Timer) => void }) {
  const t = useT(), { timers, toggle, add, remove } = useTimers();
  if (!timers.length) return null;
  return (
    <View style={{ gap: 6 }}>
      {timers.map(x => {
        const l = left(x, now), over = l === 0;
        return (
          <View key={x.id} accessibilityLiveRegion={over ? 'assertive' : 'none'} style={{ borderRadius: 10, overflow: 'hidden', backgroundColor: over ? t.red : t.soft }}>
            <View style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: `${over ? 0 : (1 - l / x.total) * 100}%`, backgroundColor: t.line }} />
            <Row gap={6} style={{ paddingLeft: 14, minHeight: 52 }}>
              <Txt style={{ fontFamily: F.b, fontSize: 22, lineHeight: 28, fontVariant: ['tabular-nums'], minWidth: 64 }} color={over ? t.onRed : t.ink}>{over ? 'Já!' : clock(l)}</Txt>
              <Txt v="small" numberOfLines={2} color={over ? t.onRed : t.dim} style={{ flex: 1 }} onPress={onOpen && (() => onOpen(x))}>{x.label}, passo {x.step + 1}</Txt>
              {over ? <Btn kind="plain" label="+1 min" onPress={() => add(x.id, 60)} style={{ backgroundColor: t.bg, minHeight: 40 }} /> : <IconBtn icon={x.pausedLeft === null ? 'pause' : 'play'} label={x.pausedLeft === null ? 'Pausar' : 'Continuar'} onPress={() => toggle(x.id)} />}
              <IconBtn icon="x" label="Tirar temporizador" color={over ? t.onRed : t.dim} onPress={() => remove(x.id)} />
            </Row>
          </View>
        );
      })}
    </View>
  );
}

export function Cook() {
  useKeepAwake();
  const nav = useNav(), t = useT(), ins = useSafeAreaInsets(), { tablet, height } = useSize(), { params } = useRoute<RouteProp<Stack, 'Cook'>>();
  const r = useRecipe(params.id), now = useNow(), { timers, start } = useTimers();
  const [n, setN] = useState(params.step ?? 0), [all, setAll] = useState(false);
  if (!r || !r.steps.length) return <View style={{ flex: 1, padding: 24, paddingTop: ins.top + 24, backgroundColor: t.bg, gap: 16 }}><Txt>Esta receita não tem passos.</Txt><Btn label="Voltar" onPress={() => nav.goBack()} /></View>;
  const k = Math.min(n, r.steps.length - 1), step = r.steps[k], last = k === r.steps.length - 1, scale = params.servings / r.servings;
  const amounts = (list: Recipe['ingredients']) => list.map((i, j) => (
    <Row key={j} gap={14} style={{ paddingVertical: 9, borderTopWidth: 1, borderTopColor: t.line, alignItems: 'baseline' }}>
      <Txt v="strong" style={{ width: 100 }}>{formatAmount(i.qty === null ? null : i.qty * scale, i.unit)}</Txt><Txt style={{ flex: 1 }}>{i.name}{i.note ? `, ${i.note}` : ''}</Txt>
    </Row>
  ));
  const used = usedIn(r, step), times = findTimers(step), big = tablet && height > 600;
  return (
    <View style={{ flex: 1, backgroundColor: t.bg, paddingTop: ins.top + 8, paddingBottom: ins.bottom + 12 }}>
      <Row style={{ paddingHorizontal: tablet ? 24 : 8 }}>
        <IconBtn icon="x" label="Sair" onPress={() => nav.goBack()} />
        <Txt v="h3" numberOfLines={1} style={{ flex: 1 }}>{r.title}</Txt>
        <Btn kind="plain" label="Ingredientes" onPress={() => setAll(true)} />
      </Row>
      <Row gap={4} style={{ paddingHorizontal: tablet ? 28 : 16, marginTop: 6, marginBottom: 12 }}>{r.steps.map((_, i) => <View key={i} style={{ flex: 1, height: 6, borderRadius: 2, backgroundColor: i <= k ? t.blue : t.soft }} />)}</Row>
      <View style={{ paddingHorizontal: tablet ? 28 : 16 }}><TimerBar now={now} onOpen={x => x.recipeId === r.id && setN(x.step)} /></View>
      <ScrollView contentContainerStyle={{ flexGrow: 1, paddingHorizontal: tablet ? 28 : 16, paddingVertical: 20, flexDirection: tablet ? 'row' : 'column', gap: tablet ? 48 : 26 }}>
        <View style={{ flex: tablet ? 1.5 : undefined, gap: 22 }}>
          <Txt v="h3" color={t.blue}>Passo {k + 1} de {r.steps.length}</Txt>
          <Txt style={{ fontFamily: F.m, fontSize: big ? 36 : 26, lineHeight: big ? 47 : 35 }}>{step}</Txt>
          <Row wrap>{times.map((x, i) => {
            const on = timers.some(z => z.recipeId === r.id && z.step === k && z.label === x.label);
            return <Btn key={i} kind="danger" icon="timer" label={on ? `${x.label} a contar` : `Contar ${x.label}`} disabled={on} onPress={() => start({ label: x.label, recipe: r.title, recipeId: r.id, servings: params.servings, step: k, total: x.seconds })} />;
          })}</Row>
        </View>
        {used.length > 0 && <View style={{ flex: tablet ? 1 : undefined }}><Txt v="h3" style={{ marginBottom: 8 }}>Neste passo</Txt>{amounts(used)}</View>}
      </ScrollView>
      <Row gap={12} style={{ paddingHorizontal: tablet ? 28 : 16, paddingTop: 10 }}>
        <Btn kind="soft" icon="left" label="Anterior" disabled={k === 0} onPress={() => setN(k - 1)} style={{ flex: 1, minHeight: 60 }} />
        <Btn icon={last ? 'check' : undefined} iconRight={last ? undefined : 'right'} label={last ? 'Terminar' : 'Seguinte'} onPress={() => (last ? nav.goBack() : setN(k + 1))} style={{ flex: 1.6, minHeight: 60 }} />
      </Row>
      <Sheet open={all} onClose={() => setAll(false)} title={`Para ${params.servings} ${params.servings === 1 ? 'dose' : 'doses'}`}><View>{amounts(r.ingredients)}</View></Sheet>
    </View>
  );
}
