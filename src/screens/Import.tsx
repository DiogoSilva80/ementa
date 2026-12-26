import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { RouteProp, useRoute } from '@react-navigation/native';
import type { Draft } from '../core/extract';
import { ImportError, importText, importVideo } from '../importer';
import { Stack, useNav } from '../nav';
import type { Video } from '../platform/upload';
import { useStore } from '../store';
import { useT } from '../theme';
import { Btn, Field, Notice, Page, Row, Txt } from '../ui';

const EXAMPLE = `Massa cremosa de abóbora em 25 minutos 🎃 Ingredientes: 400 g de massa, 500 g de abóbora, 1 cebola, 3 dentes de alho, 200 ml de natas, 50 g de parmesão, 2 colheres de sopa de azeite Preparação: 1. Assa a abóbora com a cebola e o alho 20 minutos a 200 °C. 2. Coze a massa 9 minutos e guarda um copo da água. 3. Tritura a abóbora com as natas e um pouco da água. 4. Envolve a massa no molho e acaba com o parmesão. Serve 4 pessoas #receitas #jantar`;

export function Import() {
  const nav = useNav(), t = useT(), p = useRoute<RouteProp<Stack, 'Import'>>().params, prefs = useStore(s => s.prefs);
  const [text, setText] = useState(p?.text ?? ''), [busy, setBusy] = useState(''), [err, setErr] = useState('');
  const run = async (what: string, f: () => Promise<Draft>) => {
    setBusy(what); setErr('');
    try { const draft = await f(); nav.replace('Editor', { draft }); }
    catch (e) { setErr(e instanceof ImportError ? e.message : 'Não consegui ler esta receita. Cola o texto dela ou escreve-a à mão.'); }
    finally { setBusy(''); }
  };
  const fromVideo = (v: Video) => run('A ver o vídeo. Pode demorar um minuto.', () => importVideo(v, prefs));
  useEffect(() => { if (p?.video) fromVideo(p.video); else if (p?.text) run('A ler a receita.', () => importText(p.text!, prefs)); }, []);
  const choose = async () => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['videos'], quality: .7 });
    const a = r.canceled ? null : r.assets[0];
    if (a) fromVideo({ uri: a.uri, mime: a.mimeType ?? 'video/mp4', file: (a as any).file });
  };
  return (
    <Page top={false} max={640}>
      <View style={{ gap: 18 }}>
        <Txt v="h1">Trazer uma receita</Txt>
        <Field label="Link ou legenda" multiline value={text} onChangeText={setText} autoCapitalize="none" placeholder="https://… ou o texto da receita" style={{ minHeight: 130, maxHeight: 320 }} hint="TikTok, Instagram, YouTube, blogues e sites de receitas." />
        <Btn icon="link" label="Extrair receita" disabled={!text.trim() || !!busy} onPress={() => run('A ler a receita.', () => importText(text, prefs))} />
        {!!busy && <Row gap={12}><ActivityIndicator color={t.blue} /><Txt accessibilityLiveRegion="polite">{busy}</Txt></Row>}
        {!!err && <Notice>{err}</Notice>}
        {Platform.OS === 'web' && <View style={{ gap: 8, alignItems: 'flex-start' }}><Txt v="small" dim>Nesta demonstração no browser os links não abrem: só na app instalada. A leitura de legendas é a mesma.</Txt><Btn kind="plain" label="Usar uma legenda de exemplo" onPress={() => { setText(EXAMPLE); setErr(''); }} /></View>}
        <View style={{ borderTopWidth: 1, borderTopColor: t.line, paddingTop: 18, gap: 10 }}>
          <Txt v="h3">A receita só se vê ou ouve no vídeo?</Txt>
          <Txt dim>Guarda o vídeo no telemóvel e escolhe-o aqui.</Txt>
          <Btn kind="soft" icon="video" label="Escolher vídeo" disabled={!!busy} onPress={choose} />
        </View>
        <Btn kind="plain" icon="pen" label="Escrever à mão" onPress={() => nav.replace('Editor', {})} />
      </View>
    </Page>
  );
}
