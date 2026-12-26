import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Cloth } from '../Cloth';
import { fromIso, generate, iso, weekDays } from '../core/plan';
import { kcalText } from '../core/nutrition';
import { recipeCost } from '../core/shopping';
import { SUGGESTIONS } from '../core/suggestions';
import { MEALS } from '../core/types';
import { Icon } from '../icons';
import { useNav } from '../nav';
import { dayKcal, useStore, useWeek } from '../store';
import { DaySheet } from '../DaySheet';
import { dateShort, dayLong, dayShort, euro, useSize, useT } from '../theme';
import { Btn, Chip, IconBtn, Notice, Page, Row, Sheet, Stepper, Txt } from '../ui';

export const mealLabel = (slot: string) => MEALS.find(m => m.id === slot.split('/')[1])!.label;
export const slotLabel = (slot: string) => `${dayShort(fromIso(slot.slice(0, 10)))}, ${mealLabel(slot).toLowerCase()}`;

export function Budget({ total, budget }: { total: number; budget: number | null }) {
  const t = useT();
  if (!budget) return <Txt v="h3">{euro(total)} <Txt v="small" dim>estimados para esta semana</Txt></Txt>;
  const over = total > budget;
  return (
    <View style={{ gap: 8 }} accessible accessibilityLabel={`${euro(total)} de ${euro(budget)} de orçamento`}>
      <Row style={{ justifyContent: 'space-between', alignItems: 'baseline' }}>
        <Txt v="h3">{euro(total)} <Txt v="small" dim>de {euro(budget)}</Txt></Txt>
        <Txt v="small" color={over ? t.red : t.dim}>{over ? `${euro(total - budget)} acima` : `sobram ${euro(budget - total)}`}</Txt>
      </Row>
      <View style={{ height: 10, borderRadius: 3, backgroundColor: t.soft, overflow: 'hidden' }}>
        <View style={{ height: 10, width: `${Math.min(100, (total / budget) * 100)}%`, backgroundColor: over ? t.red : t.blue }} />
      </View>
    </View>
  );
}

export function Week() {
  const t = useT(), nav = useNav(), { tablet, wide } = useSize();
  const { week, plan, prefs, recipes, prices, diary, setWeek, goToday, mergePlan, setSlot, moveSlot, clearWeek } = useStore();
  const { slots, get, total } = useWeek();
  const [gen, setGen] = useState(false), [src, setSrc] = useState<'mix' | 'saved' | 'sug'>('mix'), [redo, setRedo] = useState(false);
  const [open, setOpen] = useState<string | null>(null), [moving, setMoving] = useState(false), [msg, setMsg] = useState(''), [day, setDay] = useState<string | null>(null);
  const days = weekDays(week), today = iso(new Date()), filled = slots.filter(s => plan[s]).length;
  const cur = open ? plan[open] : null, curR = cur ? get(cur.recipeId) : null;

  const pool = (which = src) => which === 'saved' ? recipes : which === 'sug' ? SUGGESTIONS : [...recipes, ...SUGGESTIONS.filter(s => !recipes.some(r => r.id === s.id))];
  const run = () => {
    const keep = redo ? {} : plan;
    // as receitas já na ementa entram na conta do orçamento mesmo que não estejam na origem escolhida
    const g = generate({ slots, keep, pool: pool(), saved: new Set(recipes.map(r => r.id)), prefs: { ...prefs, budget: prefs.budget }, book: prices });
    mergePlan(g.plan); setGen(false);
    const miss = slots.filter(s => !g.plan[s] && !(plan[s] && !redo)).length;
    setMsg(miss ? 'Não há receitas que cumpram as tuas preferências para todas as refeições. Alarga as preferências ou guarda mais receitas.' : g.overBudget ? 'A ementa ficou acima do orçamento, mesmo com os pratos mais baratos. Podes baixar doses ou refeições.' : '');
  };
  const another = () => {
    if (!open || !cur) return;
    const seen = plan[open].recipeId, p = pool('mix').filter(r => r.id !== seen);
    const keep = { ...plan }; delete keep[open];
    const g = generate({ slots, keep, pool: p, saved: new Set(), prefs, book: prices });
    if (g.plan[open]) setSlot(open, { ...g.plan[open], servings: cur.servings });
  };

  const meal = (slot: string) => {
    const e = plan[slot], r = e && get(e.recipeId);
    if (!r) return (
      <Pressable key={slot} accessibilityRole="button" accessibilityLabel={`Escolher ${slotLabel(slot)}`} onPress={() => nav.navigate('Pick', { slot })}
        style={({ pressed }) => ({ minHeight: wide ? 76 : 56, borderRadius: 10, borderWidth: 1.5, borderStyle: 'dashed', borderColor: t.line, flexDirection: 'row', alignItems: 'center', justifyContent: wide ? 'center' : 'flex-start', paddingHorizontal: 14, gap: 8, opacity: pressed ? .5 : 1 })}>
        <Icon name="plus" size={18} color={t.blue} /><Txt v="small" color={t.blue}>{mealLabel(slot)}</Txt>
      </Pressable>
    );
    return (
      <Pressable key={slot} accessibilityRole="button" accessibilityLabel={`${slotLabel(slot)}: ${r.title}`} onPress={() => { setMoving(false); setOpen(slot); }}
        style={({ pressed }) => ({ flexDirection: wide ? 'column' : 'row', gap: wide ? 8 : 12, alignItems: wide ? 'stretch' : 'center', opacity: pressed ? .6 : 1 })}>
        <Cloth recipe={r} style={wide ? { height: 84, borderRadius: 8 } : { width: 68, height: 68, borderRadius: 8 }} />
        <View style={{ flex: wide ? undefined : 1, gap: 1 }}>
          <Txt v="small" dim>{mealLabel(slot)}</Txt>
          <Txt v="h3" numberOfLines={wide ? 4 : 2} style={wide && { fontSize: 15, lineHeight: 18 }}>{r.title}</Txt>
          <Txt v="small" dim>{[r.minutes && `${r.minutes} min`, `${e.servings} ${e.servings === 1 ? 'dose' : 'doses'}`, !wide && euro(recipeCost(r, e.servings, prefs.zone, prices))].filter(Boolean).join(' · ')}</Txt>
        </View>
      </Pressable>
    );
  };

  return (
    <Page>
      <Row style={{ marginBottom: 14 }}>
        <View style={{ flex: 1 }}>
          <Txt v="h1">Ementa</Txt>
          <Txt dim>{dateShort(fromIso(days[0]))} a {dateShort(fromIso(days[6]))}</Txt>
        </View>
        {!days.includes(today) && <Btn kind="plain" label="Hoje" onPress={goToday} />}
        <IconBtn icon="left" label="Semana anterior" onPress={() => setWeek(-1)} /><IconBtn icon="right" label="Semana seguinte" onPress={() => setWeek(1)} />
      </Row>
      <View style={{ flexDirection: tablet ? 'row' : 'column', gap: tablet ? 28 : 16, alignItems: tablet ? 'center' : 'stretch', marginBottom: 20 }}>
        <View style={{ flex: tablet ? 1 : undefined }}><Budget total={total} budget={prefs.budget} /></View>
        <Row>
          <Btn icon="spark" label={filled === slots.length ? 'Refazer' : 'Preencher'} onPress={() => { setRedo(filled === slots.length); setGen(true); }} style={{ flex: tablet ? undefined : 1 }} />
          <Btn kind="soft" icon="cards" label="Escolher" onPress={() => nav.navigate('Swipe')} style={{ flex: tablet ? undefined : 1 }} />
        </Row>
      </View>
      {!!msg && <View style={{ marginBottom: 16 }}><Notice>{msg}</Notice></View>}
      <View style={{ flexDirection: tablet ? 'row' : 'column', flexWrap: tablet && !wide ? 'wrap' : 'nowrap', gap: wide ? 14 : 0, columnGap: wide ? 14 : 28 }}>
        {days.map(d => {
          const x = fromIso(d), now = d === today, k = dayKcal(d, slots, plan, get, diary[d]);
          return (
            <View key={d} style={{ width: tablet && !wide ? '47%' : undefined, flex: wide ? 1 : undefined, borderTopWidth: now ? 4 : 1, borderTopColor: now ? t.blue : t.line, paddingTop: now ? 11 : 14, paddingBottom: 20, gap: 12 }}>
              <Txt v="h3" color={now ? t.blue : t.ink}>{wide ? dayShort(x) : dayLong(x)} <Txt v="small" dim>{now ? 'hoje' : dateShort(x)}</Txt></Txt>
              {slots.filter(s => s.startsWith(d)).map(meal)}
              {prefs.showKcal && <Pressable accessibilityRole="button" accessibilityLabel={`Calorias de ${dayLong(x)}`} onPress={() => setDay(d)} style={({ pressed }) => ({ minHeight: 44, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 6, paddingHorizontal: wide ? 8 : 14, borderRadius: 10, backgroundColor: t.soft, opacity: pressed ? .6 : 1 })}>
                <Txt v="small" style={{ flex: 1 }}>{k.eaten > 0 ? `${Math.round(k.eaten / 10) * 10} de ${kcalText(prefs.kcalGoal ?? k.planned + k.extra)}` : k.planned ? kcalText(k.planned) : 'Calorias'}</Txt><Icon name="right" size={16} color={t.blue} />
              </Pressable>}
            </View>
          );
        })}
      </View>
      {filled > 0 && <Btn kind="plain" icon="trash" label="Limpar a semana" onPress={() => { clearWeek(); setMsg(''); }} style={{ alignSelf: 'center' }} />}

      <Sheet open={gen} onClose={() => setGen(false)} title={redo ? 'Refazer a semana' : 'Preencher a semana'}>
        <Txt dim>De onde vêm os pratos?</Txt>
        <Row wrap>
          <Chip label="As minhas e sugestões" on={src === 'mix'} onPress={() => setSrc('mix')} />
          <Chip label={`Só as minhas (${recipes.length})`} on={src === 'saved'} onPress={() => setSrc('saved')} />
          <Chip label="Só sugestões" on={src === 'sug'} onPress={() => setSrc('sug')} />
        </Row>
        {filled > 0 && filled < slots.length && <Row wrap><Chip label="Manter o que já escolhi" on={!redo} onPress={() => setRedo(false)} /><Chip label="Trocar tudo" on={redo} onPress={() => setRedo(true)} /></Row>}
        <Txt v="small" dim>Para {prefs.people} {prefs.people === 1 ? 'pessoa' : 'pessoas'}{prefs.budget ? `, até ${euro(prefs.budget)}` : ''}. A dieta, os ingredientes a evitar e o tempo máximo vêm das Preferências.</Txt>
        <Btn label={redo ? 'Refazer' : 'Preencher'} icon="spark" onPress={run} />
      </Sheet>

      <Sheet open={!!cur && !!curR} onClose={() => setOpen(null)} title={curR?.title ?? ''}>
        {cur && curR && open && (moving ? <>
          <Txt dim>Para onde? Se já lá houver um prato, trocam de lugar.</Txt>
          <Row wrap>{slots.filter(s => s !== open).map(s => <Chip key={s} label={slotLabel(s)} on={false} onPress={() => { moveSlot(open, s); setOpen(null); }} />)}</Row>
        </> : <>
          <Row style={{ justifyContent: 'space-between' }}>
            <View><Txt v="h3">Doses</Txt><Txt v="small" dim>{euro(recipeCost(curR, cur.servings, prefs.zone, prices))} estimados</Txt></View>
            <Stepper label="Doses" value={cur.servings} onChange={n => setSlot(open, { ...cur, servings: n })} />
          </Row>
          <Row>
            <Btn icon="pot" label="Cozinhar" style={{ flex: 1 }} onPress={() => { setOpen(null); nav.navigate('Cook', { id: curR.id, servings: cur.servings }); }} />
            <Btn kind="soft" icon="book" label="Ver receita" style={{ flex: 1 }} onPress={() => { setOpen(null); nav.navigate('Recipe', { id: curR.id, servings: cur.servings }); }} />
          </Row>
          <Row wrap>
            <Btn kind="plain" icon="spark" label="Sugerir outro" onPress={another} />
            <Btn kind="plain" icon="search" label="Escolher outro" onPress={() => { const s = open; setOpen(null); nav.navigate('Pick', { slot: s }); }} />
            <Btn kind="plain" icon="move" label="Mudar de dia" onPress={() => setMoving(true)} />
            <Btn kind="plain" icon="trash" label="Tirar" onPress={() => { setSlot(open, null); setOpen(null); }} />
          </Row>
        </>)}
      </Sheet>
      <DaySheet day={day} onClose={() => setDay(null)} />
    </Page>
  );
}
