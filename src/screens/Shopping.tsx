import { useState } from 'react';
import { Platform, Pressable, ScrollView, Share, View } from 'react-native';
import { Cloth } from '../Cloth';
import { amountText, covers, ListItem, listText, unitPrice } from '../core/shopping';
import { Icon } from '../icons';
import { useNav } from '../nav';
import { useStore, useWeek } from '../store';
import { euro, useSize, useT } from '../theme';
import { Btn, Field, IconBtn, Page, Row, Sheet, Stepper, Txt } from '../ui';
import { slotLabel } from './Week';

function Tick({ on }: { on: boolean }) {
  const t = useT();
  return <View style={{ width: 26, height: 26, borderRadius: 6, borderWidth: 2, borderColor: on ? t.red : t.line, backgroundColor: on ? t.red : 'transparent', alignItems: 'center', justifyContent: 'center' }}>{on && <Icon name="check" size={18} color={t.onRed} />}</View>;
}

export function Shopping() {
  const t = useT(), nav = useNav(), { tablet } = useSize();
  const { week, plan, prefs, prices, checked, have, extras, setSlot, toggleItem, toggleHave, addExtra, toggleExtra, removeExtra, clearDone, setPrice } = useStore();
  const { slots, list, get, total } = useWeek();
  const [sel, setSel] = useState<string | null>(null), [price, setPriceText] = useState(''), [extra, setExtra] = useState(''), [copied, setCopied] = useState(false);
  const ck = checked[week] ?? {}, hv = have[week] ?? {};
  const isDone = (i: ListItem) => i.key in ck && covers(ck[i.key], i.amounts);
  const buy = list.filter(i => !hv[i.key]), home = list.filter(i => hv[i.key]);
  const n = buy.length + extras.length, k = buy.filter(isDone).length + extras.filter(e => e.done).length;
  const rest = buy.reduce((s, i) => s + (isDone(i) ? 0 : i.cost ?? 0), 0), homeCost = home.reduce((s, i) => s + (i.cost ?? 0), 0), noPrice = buy.filter(i => i.cost === null).length;
  const item = list.find(i => i.key === sel) ?? null, filled = slots.filter(s => plan[s]);
  const openItem = (i: ListItem) => { setSel(i.key); setPriceText(i.item ? unitPrice(i.item, prefs.zone, prices).toFixed(2).replace('.', ',') : ''); };
  const mine = item?.item && prices[prefs.zone]?.[item.item.id];
  const per = item?.item && { g: 'quilo', ml: 'litro', un: 'unidade' }[item.item.base];

  const share = async () => {
    const text = listText(buy, isDone, extras.filter(e => !e.done).map(e => e.name));
    try {
      if (Platform.OS === 'web') { await (globalThis as any).navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); }
      else await Share.share({ message: text });
    } catch {}
  };
  const line = (i: ListItem) => {
    const done = isDone(i), more = !done && i.key in ck, amt = amountText(i.amounts, i.toTaste);
    return (
      <Row key={i.key} gap={0} style={{ borderTopWidth: 1, borderTopColor: t.line }}>
        <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: done }} accessibilityLabel={`${i.label}, ${amt}`} onPress={() => { if (more) toggleItem(i.key, i.amounts); toggleItem(i.key, i.amounts); }}
          style={({ pressed }) => ({ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, minHeight: 54, paddingVertical: 8, opacity: pressed ? .6 : 1 })}>
          <Tick on={done} />
          <View style={{ flex: 1 }}>
            <Txt v="strong" color={done ? t.dim : t.ink} style={done && { textDecorationLine: 'line-through', textDecorationColor: t.red }}>{i.label}</Txt>
            <Txt v="small" dim>{more ? `Precisas de mais: já tinhas riscado ${amountText(ck[i.key])}` : i.from.length > 1 ? `Junta ${i.from.length} refeições` : i.from[0].title}</Txt>
          </View>
          <Txt v="strong" color={done ? t.dim : t.ink}>{amt}</Txt>
        </Pressable>
        <IconBtn icon="right" label={`Detalhes de ${i.label}`} color={t.dim} onPress={() => openItem(i)} />
      </Row>
    );
  };
  const aisles = [...new Set(buy.map(i => i.aisle))];

  const meals = filled.length > 0 && (
    <View style={{ gap: 10 }}>
      <Txt v="h2">Doses</Txt>
      <ScrollView horizontal={!tablet} scrollEnabled={!tablet} showsHorizontalScrollIndicator={false} style={!tablet && { marginHorizontal: -16 }} contentContainerStyle={{ gap: 12, paddingHorizontal: tablet ? 0 : 16 }}>
        {filled.map(s => {
          const e = plan[s], r = get(e.recipeId);
          if (!r) return null;
          return (
            <Row key={s} gap={10} style={{ width: tablet ? '100%' : 330 }}>
              <Cloth recipe={r} style={{ width: 44, height: 44, borderRadius: 6 }} />
              <View style={{ flex: 1 }}><Txt v="small" dim>{slotLabel(s)}</Txt><Txt v="h3" numberOfLines={2} style={{ fontSize: 15, lineHeight: 18 }}>{r.title}</Txt></View>
              <Stepper label={`Doses de ${r.title}`} value={e.servings} onChange={v => setSlot(s, { ...e, servings: v })} />
            </Row>
          );
        })}
      </ScrollView>
    </View>
  );
  const add = () => { if (extra.trim()) { addExtra(extra.trim()); setExtra(''); } };

  return (
    <Page>
      <Row style={{ marginBottom: 6 }}><Txt v="h1" style={{ flex: 1 }}>Compras</Txt>{n > 0 && <Btn kind="plain" icon="share" label={copied ? 'Copiada' : Platform.OS === 'web' ? 'Copiar' : 'Partilhar'} onPress={share} />}</Row>
      {n > 0 && <View style={{ gap: 8, marginBottom: 22 }}>
        <Txt v="h3">{k} de {n} no cesto <Txt v="small" dim>· faltam {euro(rest)} de {euro(total - homeCost)}{noPrice ? ` · ${noPrice} sem preço` : ''}</Txt></Txt>
        <View style={{ height: 10, borderRadius: 3, backgroundColor: t.soft, overflow: 'hidden' }}><View style={{ height: 10, width: `${(k / n) * 100}%`, backgroundColor: t.red }} /></View>
      </View>}
      <View style={{ flexDirection: tablet ? 'row' : 'column', gap: tablet ? 40 : 26 }}>
        {meals && <View style={{ width: tablet ? 340 : '100%' }}>{meals}</View>}
        <View style={{ flex: tablet ? 1 : undefined, gap: 26 }}>
          {!list.length && <View style={{ gap: 14, alignItems: 'flex-start' }}><Txt dim>Ainda não há refeições nesta semana. Escolhe os pratos e a lista faz-se sozinha.</Txt><Btn icon="cards" label="Escolher pratos" onPress={() => nav.navigate('Swipe')} /></View>}
          {aisles.map(a => <View key={a}><Txt v="h2" style={{ marginBottom: 6 }}>{a}</Txt>{buy.filter(i => i.aisle === a).map(line)}</View>)}
          <View>
            <Txt v="h2" style={{ marginBottom: 6 }}>Extra</Txt>
            {extras.map(e => (
              <Row key={e.id} gap={0} style={{ borderTopWidth: 1, borderTopColor: t.line }}>
                <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: e.done }} accessibilityLabel={e.name} onPress={() => toggleExtra(e.id)} style={{ flex: 1, flexDirection: 'row', gap: 12, alignItems: 'center', minHeight: 54 }}><Tick on={e.done} /><Txt v="strong" color={e.done ? t.dim : t.ink} style={[{ flex: 1 }, e.done && { textDecorationLine: 'line-through', textDecorationColor: t.red }]}>{e.name}</Txt></Pressable>
                <IconBtn icon="x" label={`Tirar ${e.name}`} color={t.dim} onPress={() => removeExtra(e.id)} />
              </Row>
            ))}
            <Row style={{ alignItems: 'flex-end', marginTop: 8 }}><View style={{ flex: 1 }}><Field label="Juntar à lista" value={extra} onChangeText={setExtra} onSubmitEditing={add} submitBehavior="submit" returnKeyType="done" placeholder="Ex.: papel de cozinha" /></View><Btn kind="soft" label="Juntar" disabled={!extra.trim()} onPress={add} /></Row>
          </View>
          {home.length > 0 && <View><Txt v="h2" style={{ marginBottom: 6 }}>Já em casa</Txt>{home.map(i => <Row key={i.key} style={{ borderTopWidth: 1, borderTopColor: t.line, minHeight: 50 }}><Txt style={{ flex: 1 }} dim>{i.label}</Txt><Btn kind="plain" label="Preciso de comprar" onPress={() => toggleHave(i.key)} /></Row>)}</View>}
          {k > 0 && <Btn kind="plain" icon="undo" label="Tirar os riscos" onPress={clearDone} style={{ alignSelf: 'flex-start' }} />}
        </View>
      </View>

      <Sheet open={!!item} onClose={() => setSel(null)} title={item?.label ?? ''}>
        {item && <>
          <Txt dim>{amountText(item.amounts, item.toTaste)}{item.cost !== null && item.cost > 0 ? ` · ${euro(item.cost)}` : ''}</Txt>
          <View>{item.from.map((f, i) => { const e = plan[f.slot]; return (
            <Row key={i} gap={10} style={{ borderTopWidth: 1, borderTopColor: t.line, paddingVertical: 10 }}>
              <View style={{ flex: 1 }}><Txt v="h3" numberOfLines={2}>{f.title}</Txt><Txt v="small" dim>{slotLabel(f.slot)} · leva {f.text}</Txt></View>
              {e && <Stepper label={`Doses de ${f.title}`} value={e.servings} onChange={v => setSlot(f.slot, { ...e, servings: v })} />}
            </Row>); })}</View>
          <Btn kind="soft" icon="home" label={hv[item.key] ? 'Afinal preciso de comprar' : 'Já tenho em casa'} onPress={() => { toggleHave(item.key); setSel(null); }} />
          {item.item && <View style={{ gap: 10 }}>
            <Field label={`Preço por ${per}, em euros`} value={price} onChangeText={setPriceText} keyboardType="decimal-pad" hint={mine ? `Preço teu para "${prefs.zone}".` : `Estimativa. Copia o preço por ${per} da etiqueta e a app passa a usá-lo em "${prefs.zone}".`} />
            <Row><Btn label="Guardar preço" style={{ flex: 1 }} disabled={!(parseFloat(price.replace(',', '.')) >= 0)} onPress={() => { setPrice(item.item!.id, parseFloat(price.replace(',', '.'))); setSel(null); }} />{mine && <Btn kind="plain" label="Voltar à estimativa" onPress={() => { setPrice(item.item!.id, null); setSel(null); }} />}</Row>
          </View>}
        </>}
      </Sheet>
    </Page>
  );
}
