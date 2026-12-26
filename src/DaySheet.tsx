import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { formatNumber } from './core/parse';
import { fromIso } from './core/plan';
import { MEALS } from './core/types';
import { Icon } from './icons';
import { dayKcal, useStore, useWeek } from './store';
import { dateShort, dayLong, useT } from './theme';
import { Btn, Field, IconBtn, Row, Sheet, Stepper, Txt } from './ui';

const r10 = (n: number) => Math.round(n / 10) * 10;

/** Contador do dia, para uma pessoa: marca o que comeu e junta o que comeu fora da ementa. */
export function DaySheet({ day, onClose }: { day: string | null; onClose: () => void }) {
  const t = useT(), { plan, prefs, diary, setEaten, addFood, removeFood } = useStore(), { slots, get } = useWeek();
  const [name, setName] = useState(''), [kcal, setKcal] = useState('');
  if (!day) return null;
  const log = diary[day], k = dayKcal(day, slots, plan, get, log), n = parseInt(kcal, 10), ok = !!name.trim() && n > 0 && n < 10000;
  const target = prefs.kcalGoal ?? k.planned + k.extra, missing = [...new Set(k.meals.flatMap(m => m.missing))];
  const add = () => { if (ok) { addFood(day, name.trim(), n); setName(''); setKcal(''); } };
  return (
    <Sheet open onClose={onClose} title={`${dayLong(fromIso(day))}, ${dateShort(fromIso(day))}`}>
      <View style={{ gap: 8 }}>
        <Row style={{ alignItems: 'baseline' }}><Txt v="h1">{r10(k.eaten)}</Txt><Txt dim>{target ? `de ${r10(target)} kcal ${prefs.kcalGoal ? 'da tua meta' : 'na ementa'}` : 'kcal'}</Txt></Row>
        <View style={{ height: 10, borderRadius: 3, backgroundColor: t.soft, overflow: 'hidden' }}><View style={{ height: 10, width: `${target ? Math.min(100, (k.eaten / target) * 100) : 0}%`, backgroundColor: t.blue }} /></View>
        {prefs.kcalGoal && k.planned > 0 ? <Txt v="small" dim>A ementa deste dia soma {r10(k.planned)} kcal por pessoa.</Txt> : null}
      </View>
      <View>
        {k.meals.map(m => {
          const on = m.portions !== null;
          return (
            <View key={m.slot} style={{ borderTopWidth: 1, borderTopColor: t.line, paddingVertical: 10, gap: 8 }}>
              <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: on }} accessibilityLabel={`Comi ${m.recipe.title}`} onPress={() => setEaten(m.slot, on ? null : 1)} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 44 }}>
                <View style={{ width: 26, height: 26, borderRadius: 6, borderWidth: 2, borderColor: on ? t.blue : t.line, backgroundColor: on ? t.blue : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on && <Icon name="check" size={18} color={t.onBlue} />}</View>
                <View style={{ flex: 1 }}><Txt v="small" dim>{MEALS.find(x => m.slot.endsWith(`/${x.id}`))!.label}</Txt><Txt v="h3">{m.recipe.title}</Txt></View>
                <Txt v="strong">{r10(m.kcal * (m.portions ?? 1))}</Txt>
              </Pressable>
              {on && <Row style={{ paddingLeft: 38 }}><Txt v="small" dim style={{ flex: 1 }}>Doses que comeste</Txt><Stepper label="Doses comidas" value={m.portions!} step={.5} min={.5} max={6} text={formatNumber(m.portions!)} onChange={v => setEaten(m.slot, v)} /></Row>}
            </View>
          );
        })}
        {log?.extras.map(e => <Row key={e.id} style={{ borderTopWidth: 1, borderTopColor: t.line, minHeight: 50 }}><Txt style={{ flex: 1 }}>{e.name}</Txt><Txt v="strong">{e.kcal}</Txt><IconBtn icon="x" label={`Tirar ${e.name}`} color={t.dim} onPress={() => removeFood(day, e.id)} /></Row>)}
        {!k.meals.length && !log?.extras.length && <Txt dim>Sem refeições neste dia. Podes juntar o que comeste.</Txt>}
      </View>
      <View style={{ gap: 12, borderTopWidth: 1, borderTopColor: t.line, paddingTop: 14 }}>
        <Row gap={10} style={{ alignItems: 'flex-start' }}><View style={{ flex: 1 }}><Field label="Comi também" value={name} onChangeText={setName} placeholder="Ex.: maçã" /></View><View style={{ width: 96 }}><Field label="kcal" value={kcal} onChangeText={setKcal} keyboardType="number-pad" placeholder="90" onSubmitEditing={add} /></View></Row>
        <Btn kind="soft" icon="plus" label="Juntar" disabled={!ok} onPress={add} />
      </View>
      <Txt v="small" dim>Valores aproximados, calculados pelos ingredientes. Não servem para fins médicos.{missing.length ? ` Não conta: ${missing.join(', ')}.` : ''}</Txt>
    </Sheet>
  );
}
