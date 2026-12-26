import { useMemo, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { RouteProp, useRoute } from '@react-navigation/native';
import { Cloth } from '../Cloth';
import { norm } from '../core/catalog';
import { fits, suits } from '../core/plan';
import { kcalText, nutrition } from '../core/nutrition';
import { recipeCost } from '../core/shopping';
import { SUGGESTIONS } from '../core/suggestions';
import type { Recipe } from '../core/types';
import { Stack, useNav } from '../nav';
import { useStore } from '../store';
import { euro, useSize, useT } from '../theme';
import { Btn, Chip, Field, IconBtn, Page, Row, Sheet, Txt } from '../ui';
import { slotLabel } from './Week';

const hit = (r: Recipe, q: string) => { const h = norm(`${r.title} ${r.ingredients.map(i => i.name).join(' ')}`); return norm(q).split(' ').every(w => h.includes(w)); };

export function Grid({ items, onOpen }: { items: Recipe[]; onOpen: (r: Recipe) => void }) {
  const { width, tablet, wide } = useSize();
  const { prefs, prices, recipes, toggleFav } = useStore(), t = useT();
  const cols = wide ? 4 : tablet ? 3 : width < 340 ? 1 : 2;
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -7 }}>
      {items.map(r => {
        const mine = recipes.some(x => x.id === r.id);
        return (
          <View key={r.id} style={{ width: `${100 / cols}%`, paddingHorizontal: 7, marginBottom: 20 }}>
            <Pressable accessibilityRole="button" accessibilityLabel={r.title} onPress={() => onOpen(r)} style={({ pressed }) => ({ opacity: pressed ? .7 : 1, gap: 8 })}>
              <Cloth recipe={r} scale={1.3} style={{ aspectRatio: 1.15, borderRadius: 10 }} />
              <View><Txt v="h3">{r.title}</Txt><Txt v="small" dim>{[r.minutes && `${r.minutes} min`, euro(recipeCost(r, 1, prefs.zone, prices)), prefs.showKcal && nutrition(r).kcal > 0 && kcalText(nutrition(r).kcal)].filter(Boolean).join(' · ')}</Txt></View>
            </Pressable>
            {mine && <IconBtn icon="heart" fill={r.favourite} color={r.favourite ? t.red : t.ink} label={r.favourite ? 'Tirar dos favoritos' : 'Pôr nos favoritos'} onPress={() => toggleFav(r.id)} style={{ position: 'absolute', top: 6, right: 13, backgroundColor: t.bg, width: 40, height: 40 }} />}
          </View>
        );
      })}
    </View>
  );
}

export function Recipes() {
  const nav = useNav(), t = useT(), { recipes, books, prefs, addBook, renameBook, deleteBook } = useStore();
  const [q, setQ] = useState(''), [book, setBook] = useState<string>('all'), [add, setAdd] = useState(false), [edit, setEdit] = useState<{ id?: string; name: string } | null>(null);
  const items = useMemo(() => [...recipes].filter(r => (book === 'all' || (book === 'fav' ? r.favourite : r.books.includes(book))) && hit(r, q)).sort((a, b) => b.createdAt - a.createdAt), [recipes, q, book]);
  const sug = SUGGESTIONS.filter(s => !recipes.some(r => r.id === s.id) && fits(s, prefs) && hit(s, q) && (book === 'all' || s.books.includes(book)));
  const curBook = books.find(b => b.id === book);
  const go = (f: () => void) => { setAdd(false); f(); };
  return (
    <Page>
      <Row style={{ marginBottom: 14 }}><Txt v="h1" style={{ flex: 1 }}>Receitas</Txt><Btn icon="plus" label="Guardar" onPress={() => setAdd(true)} /></Row>
      <Field label="Procurar" placeholder="Prato ou ingrediente" value={q} onChangeText={setQ} autoCorrect={false} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -16, marginTop: 14, marginBottom: 20, flexGrow: 0 }} contentContainerStyle={{ gap: 8, paddingHorizontal: 16 }}>
        <Chip label="Todas" on={book === 'all'} onPress={() => setBook('all')} />
        <Chip label="Favoritas" on={book === 'fav'} onPress={() => setBook('fav')} />
        {books.map(b => <Chip key={b.id} label={b.name} on={book === b.id} onPress={() => setBook(b.id)} />)}
        <Btn kind="plain" icon="plus" label="Livro" onPress={() => setEdit({ name: '' })} style={{ minHeight: 44 }} />
        {curBook && <Btn kind="plain" icon="pen" label="Editar livro" onPress={() => setEdit({ ...curBook })} style={{ minHeight: 44 }} />}
      </ScrollView>
      {items.length ? <Grid items={items} onOpen={r => nav.navigate('Recipe', { id: r.id })} />
        : <View style={{ gap: 12, paddingVertical: 12, alignItems: 'flex-start' }}><Txt dim>{q ? `Nada guardado com "${q}".` : book === 'fav' ? 'Toca no coração de uma receita para a teres aqui.' : 'Ainda não há receitas neste livro.'}</Txt>{!q && book !== 'fav' && <Btn kind="soft" icon="plus" label="Guardar uma receita" onPress={() => setAdd(true)} />}</View>}
      {sug.length > 0 && book !== 'fav' && <>
        <Txt v="h2" style={{ marginTop: 16, marginBottom: 14, borderTopWidth: 1, borderTopColor: t.line, paddingTop: 20 }}>Sugestões para ti</Txt>
        <Grid items={sug} onOpen={r => nav.navigate('Recipe', { id: r.id })} />
      </>}
      <Sheet open={add} onClose={() => setAdd(false)} title="Guardar uma receita">
        <Btn icon="link" label="De um link ou legenda" onPress={() => go(() => nav.navigate('Import'))} />
        <Btn kind="soft" icon="pen" label="Escrever à mão" onPress={() => go(() => nav.navigate('Editor', { books: curBook ? [curBook.id] : [] }))} />
        <Txt v="small" dim>No TikTok, no Instagram ou no browser, também podes tocar em Partilhar e escolher a Ementa.</Txt>
      </Sheet>
      <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? 'Editar livro' : 'Novo livro'}>
        <Field label="Nome" value={edit?.name ?? ''} onChangeText={name => setEdit(e => e && { ...e, name })} placeholder="Ex.: Receitas da avó" autoFocus />
        <Btn label={edit?.id ? 'Mudar o nome' : 'Criar livro'} disabled={!edit?.name.trim()} onPress={() => { if (edit!.id) renameBook(edit!.id, edit!.name.trim()); else setBook(addBook(edit!.name.trim())); setEdit(null); }} />
        {edit?.id && <><Btn kind="danger" icon="trash" label="Apagar livro" onPress={() => { deleteBook(edit.id!); setBook('all'); setEdit(null); }} /><Txt v="small" dim>As receitas continuam guardadas em Todas.</Txt></>}
      </Sheet>
    </Page>
  );
}

export function Pick() {
  const nav = useNav(), { slot } = useRoute<RouteProp<Stack, 'Pick'>>().params;
  const { recipes, prefs, plan, setSlot } = useStore(), [q, setQ] = useState('');
  const meal = slot.split('/')[1];
  const order = (a: Recipe, b: Recipe) => +suits(b, meal) - +suits(a, meal);
  const mine = recipes.filter(r => hit(r, q)).sort(order), sug = SUGGESTIONS.filter(s => !recipes.some(r => r.id === s.id) && fits(s, prefs) && hit(s, q)).sort(order);
  const pick = (r: Recipe) => { setSlot(slot, { recipeId: r.id, servings: plan[slot]?.servings ?? prefs.people }); nav.goBack(); };
  return (
    <Page top={false}>
      <Txt v="h2" style={{ marginBottom: 14 }}>{slotLabel(slot)}</Txt>
      <Field label="Procurar" placeholder="Prato ou ingrediente" value={q} onChangeText={setQ} autoCorrect={false} />
      <View style={{ height: 20 }} />
      {mine.length > 0 && <Grid items={mine} onOpen={pick} />}
      {sug.length > 0 && <><Txt v="h2" style={{ marginBottom: 14 }}>Sugestões</Txt><Grid items={sug} onOpen={pick} /></>}
      {!mine.length && !sug.length && <Txt dim>Nada com "{q}".</Txt>}
    </Page>
  );
}
