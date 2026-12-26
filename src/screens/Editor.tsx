import { useState } from 'react';
import { View } from 'react-native';
import { RouteProp, useRoute } from '@react-navigation/native';
import { match } from '../core/catalog';
import { ingredientText, parseIngredient } from '../core/parse';
import { Cloth } from '../Cloth';
import { PhotoSheet } from '../PhotoSheet';
import { savePhoto } from '../platform/photos';
import { Stack, useNav } from '../nav';
import { uid, useRecipe, useStore } from '../store';
import { useSize } from '../theme';
import { Btn, Chip, Field, Notice, Page, Row, Stepper, Txt } from '../ui';

export function Editor() {
  const nav = useNav(), { tablet } = useSize(), { params } = useRoute<RouteProp<Stack, 'Editor'>>();
  const old = useRecipe(params?.id ?? ''), d = params?.draft, { books, prefs, saveRecipe } = useStore();
  const [title, setTitle] = useState(old?.title ?? d?.title ?? '');
  const [servings, setServings] = useState(old?.servings ?? d?.servings ?? (d ? 4 : prefs.people));
  const [min, setMin] = useState(String(old?.minutes ?? d?.minutes ?? ''));
  const [ing, setIng] = useState((old ?? d)?.ingredients.map(ingredientText).join('\n') ?? '');
  const [steps, setSteps] = useState((old ?? d)?.steps.join('\n\n') ?? '');
  const [bs, setBs] = useState<string[]>(old?.books ?? params?.books ?? []);
  const [image, setImage] = useState<string | undefined>(old?.image ?? d?.image), [ai, setAi] = useState(old?.imageAi ?? false), [photo, setPhoto] = useState(false), [busy, setBusy] = useState(false);
  const [notes, setNotes] = useState(old?.notes ?? '');
  const parsed = ing.split('\n').map(l => l.trim()).filter(Boolean).map(parseIngredient), unknown = parsed.filter(i => !match(i.name));
  const miss = d && [!d.ingredients.length && 'os ingredientes', !d.steps.length && 'os passos', !d.servings && 'as doses'].filter(Boolean);
  const draw = { id: old?.id ?? 'novo', title, servings, minutes: null, ingredients: parsed, steps: [], books: [], createdAt: 0, image };
  const save = async () => {
    setBusy(true);
    // sem rede, fica o endereço original e a foto aparece quando houver ligação
    const kept = image && image !== old?.image ? await savePhoto(image).catch(() => (/^(https?|data):/.test(image) ? image : undefined)) : image;
    const r = {
      id: old?.id ?? uid(), title: title.trim(), servings, minutes: parseInt(min, 10) || null, ingredients: parsed,
      steps: steps.split(/\n+/).map(s => s.trim()).filter(Boolean), books: bs, notes: notes.trim() || undefined,
      favourite: old?.favourite, image: kept, imageAi: kept ? ai : undefined, source: old?.source ?? d?.source, createdAt: old?.createdAt ?? Date.now(),
    };
    saveRecipe(r);
    if (old) nav.goBack(); else { nav.popToTop(); nav.navigate('Recipe', { id: r.id, servings: prefs.people }); }
  };
  return (
    <Page top={false} max={900}>
      <View style={{ gap: 20 }}>
        {d && <Notice>{miss!.length ? `Não encontrei ${miss!.join(' nem ')}. Completa o que falta antes de guardar.` : 'Lê com atenção antes de guardar: a extração pode falhar numa quantidade ou num passo.'}</Notice>}
        <View style={{ gap: 10, alignItems: 'flex-start' }}>
          <Cloth recipe={draw} scale={1.5} style={{ width: '100%', maxWidth: 420, height: 200, borderRadius: 12 }} />
          <Btn kind="soft" icon="camera" label={image ? 'Mudar a foto' : 'Juntar uma foto'} onPress={() => setPhoto(true)} />
        </View>
        <Field label="Nome do prato" value={title} onChangeText={setTitle} placeholder="Ex.: Arroz de pato" />
        <Row gap={28} wrap style={{ alignItems: 'flex-start' }}>
          <View style={{ gap: 6 }}><Txt v="h3">Doses</Txt><Stepper label="Doses" value={servings} onChange={setServings} /></View>
          <View style={{ width: 130 }}><Field label="Minutos" value={min} onChangeText={setMin} keyboardType="number-pad" placeholder="30" /></View>
        </Row>
        <View style={{ flexDirection: tablet ? 'row' : 'column', gap: 20 }}>
          <View style={{ flex: tablet ? 1 : undefined }}>
            <Field label="Ingredientes" multiline value={ing} onChangeText={setIng} placeholder={'200 g de massa\n2 dentes de alho\nsal q.b.'} style={{ minHeight: 220 }}
              hint={`Um por linha.${unknown.length ? ` Sem preço conhecido: ${unknown.map(i => i.name).join(', ')}.` : ''}`} />
          </View>
          <View style={{ flex: tablet ? 1 : undefined }}>
            <Field label="Passos" multiline value={steps} onChangeText={setSteps} placeholder={'Coze a massa 10 minutos.\nEscorre e envolve no molho.'} style={{ minHeight: 220 }} hint="Um por linha. Os tempos que escreveres tornam-se temporizadores." />
          </View>
        </View>
        <View style={{ gap: 8 }}><Txt v="h3">Livros</Txt><Row wrap>{books.map(b => <Chip key={b.id} label={b.name} on={bs.includes(b.id)} onPress={() => setBs(x => (x.includes(b.id) ? x.filter(i => i !== b.id) : [...x, b.id]))} />)}</Row></View>
        <Field label="Notas" multiline value={notes} onChangeText={setNotes} placeholder="Trocas, truques, quem gostou" />
        <Btn label="Guardar receita" disabled={!title.trim() || !parsed.length || busy} onPress={save} />
        {(!title.trim() || !parsed.length) && <Txt v="small" dim>Falta {[!title.trim() && 'o nome', !parsed.length && 'pelo menos um ingrediente'].filter(Boolean).join(' e ')}.</Txt>}
      </View>
      <PhotoSheet open={photo} onClose={() => setPhoto(false)} title={title} ingredients={parsed.map(i => i.name)} video={d?.video} hasImage={!!image} onPick={(src, gen) => { setImage(src); setAi(gen); }} />
    </Page>
  );
}
