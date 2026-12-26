import { useLayoutEffect, useState } from 'react';
import { Linking, View } from 'react-native';
import { RouteProp, useRoute } from '@react-navigation/native';
import { Cloth } from '../Cloth';
import { nutrition } from '../core/nutrition';
import { PhotoSheet } from '../PhotoSheet';
import { savePhoto } from '../platform/photos';
import { formatAmount } from '../core/parse';
import { fromIso, iso } from '../core/plan';
import { recipeCost } from '../core/shopping';
import { Stack, useNav } from '../nav';
import { useRecipe, useStore, useWeek } from '../store';
import { euro, useSize, useT } from '../theme';
import { Btn, Chip, IconBtn, Page, Row, Sheet, Stepper, Txt } from '../ui';
import { slotLabel } from './Week';

export function RecipeScreen() {
  const nav = useNav(), t = useT(), { tablet } = useSize(), { params } = useRoute<RouteProp<Stack, 'Recipe'>>();
  const r = useRecipe(params.id), { prefs, prices, recipes, books, plan, saveRecipe, deleteRecipe, toggleFav, setSlot } = useStore(), { slots } = useWeek();
  const [n, setN] = useState(params.servings ?? prefs.people), [del, setDel] = useState(false), [when, setWhen] = useState(false), [photo, setPhoto] = useState(false);
  const mine = recipes.some(x => x.id === params.id);
  useLayoutEffect(() => {
    nav.setOptions({ headerRight: () => mine && r ? <Row gap={0}>
      <IconBtn icon="heart" fill={r.favourite} color={r.favourite ? t.red : t.blue} label={r.favourite ? 'Tirar dos favoritos' : 'Pôr nos favoritos'} onPress={() => toggleFav(r.id)} />
      <IconBtn icon="pen" label="Editar" onPress={() => nav.navigate('Editor', { id: r.id })} />
      <IconBtn icon="trash" label="Apagar" onPress={() => setDel(true)} /></Row> : null });
  }, [r, mine, t]);
  if (!r) return <Page top={false}><Txt dim>Esta receita já não existe.</Txt></Page>;
  const nu = nutrition(r);
  const names = books.filter(b => r.books.includes(b.id)).map(b => b.name), today = iso(new Date());
  return (
    <Page top={false} max={980}>
      <View style={{ flexDirection: tablet ? 'row' : 'column', gap: tablet ? 32 : 20 }}>
        <View style={{ width: tablet ? '42%' : '100%', gap: 18 }}>
          <View>
            <Cloth recipe={r} scale={1.8} style={{ width: '100%', height: tablet ? 320 : 250, borderRadius: 12 }} />
            <Btn kind="soft" icon="camera" label={r.image ? 'Mudar a foto' : 'Juntar foto'} onPress={() => setPhoto(true)} style={{ position: 'absolute', right: 10, bottom: 10, minHeight: 44, backgroundColor: t.bg }} />
          </View>
          {r.image && r.imageAi ? <Txt v="small" dim style={{ marginTop: -10 }}>Foto gerada por IA.</Txt> : null}
          <View style={{ gap: 6 }}>
            <Txt v="h1">{r.title}</Txt>
            <Txt dim>{[r.minutes && `${r.minutes} min`, `${euro(recipeCost(r, 1, prefs.zone, prices))} por dose`, ...names].filter(Boolean).join(' · ')}</Txt>
            {r.source?.url && <Txt accessibilityRole="link" color={t.blue} style={{ textDecorationLine: 'underline' }} onPress={() => Linking.openURL(r.source!.url!)}>{r.source.author ? `${r.source.author}, ${r.source.site}` : `Original em ${r.source.site}`}</Txt>}
          </View>
          {prefs.showKcal && nu.kcal > 0 && <View style={{ gap: 6 }}>
            <Row gap={0} style={{ backgroundColor: t.soft, borderRadius: 10, paddingVertical: 12 }}>
              {([[String(Math.round(nu.kcal / 10) * 10), 'kcal'], [`${Math.round(nu.protein)} g`, 'proteína'], [`${Math.round(nu.carbs)} g`, 'hidratos'], [`${Math.round(nu.fat)} g`, 'gordura']]).map(([a, b]) => <View key={b} style={{ flex: 1, alignItems: 'center' }}><Txt v="h2">{a}</Txt><Txt v="small" dim>{b}</Txt></View>)}
            </Row>
            <Txt v="small" dim>Por dose, valores aproximados.{nu.missing.length ? ` Não conta: ${nu.missing.join(', ')}.` : ''}</Txt>
          </View>}
          <Row wrap>
            <Btn icon="pot" label="Cozinhar" disabled={!r.steps.length} onPress={() => nav.navigate('Cook', { id: r.id, servings: n })} />
            <Btn kind="soft" icon="week" label="Pôr na ementa" onPress={() => setWhen(true)} />
            {!mine && <Btn kind="soft" icon="book" label="Guardar" onPress={() => saveRecipe({ ...r, createdAt: Date.now() })} />}
          </Row>
          {tablet && r.notes ? <Txt dim>{r.notes}</Txt> : null}
        </View>
        <View style={{ flex: tablet ? 1 : undefined, gap: 26 }}>
          <View>
            <Row style={{ justifyContent: 'space-between', marginBottom: 8 }}><Txt v="h2">Ingredientes</Txt><Row><Txt v="small" dim>Doses</Txt><Stepper label="Doses" value={n} onChange={setN} /></Row></Row>
            {r.ingredients.map((i, k) => (
              <Row key={k} gap={14} style={{ borderTopWidth: 1, borderTopColor: t.line, paddingVertical: 10, alignItems: 'baseline' }}>
                <Txt v="strong" style={{ width: 96 }}>{formatAmount(i.qty === null ? null : (i.qty * n) / r.servings, i.unit)}</Txt>
                <Txt style={{ flex: 1 }}>{i.name}{i.note ? <Txt dim>, {i.note}</Txt> : null}</Txt>
              </Row>
            ))}
          </View>
          <View style={{ gap: 16 }}>
            <Txt v="h2">Preparação</Txt>
            {r.steps.length ? r.steps.map((s, k) => <Row key={k} gap={14} style={{ alignItems: 'flex-start' }}><Txt v="h2" color={t.blue} style={{ width: 22 }}>{k + 1}</Txt><Txt style={{ flex: 1, paddingTop: 2 }}>{s}</Txt></Row>) : <Txt dim>Sem passos. Podes escrevê-los em Editar.</Txt>}
          </View>
          {!tablet && r.notes ? <Txt dim>{r.notes}</Txt> : null}
        </View>
      </View>
      <Sheet open={when} onClose={() => setWhen(false)} title="Pôr na ementa">
        <Txt dim>{n} {n === 1 ? 'dose' : 'doses'}. Se já houver um prato, este fica no lugar dele.</Txt>
        <Row wrap>{slots.map(s => <Chip key={s} label={`${s.startsWith(today) ? 'Hoje, ' + slotLabel(s).split(', ')[1] : slotLabel(s)}${plan[s] ? ' •' : ''}`} onPress={() => { setSlot(s, { recipeId: r.id, servings: n }); setWhen(false); }} />)}</Row>
        <Txt v="small" dim>• já tem prato. Semana de {fromIso(slots[0]?.slice(0, 10) ?? today).toLocaleDateString('pt-PT', { day: 'numeric', month: 'long' })}.</Txt>
      </Sheet>
      <PhotoSheet open={photo} onClose={() => setPhoto(false)} title={r.title} ingredients={r.ingredients.map(i => i.name)} hasImage={!!r.image} onPick={async (src, gen) => {
        const image = src && (await savePhoto(src).catch(() => undefined));
        if (src && !image) return;
        saveRecipe({ ...r, image, imageAi: image ? gen : undefined, createdAt: r.createdAt || Date.now() });
      }} />
      <Sheet open={del} onClose={() => setDel(false)} title="Apagar esta receita?">
        <Txt dim>Sai também das ementas onde estiver. Não dá para recuperar.</Txt>
        <Btn kind="danger" icon="trash" label="Apagar receita" onPress={() => { setDel(false); deleteRecipe(r.id); nav.goBack(); }} />
      </Sheet>
    </Page>
  );
}
