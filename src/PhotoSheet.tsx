import * as ImagePicker from 'expo-image-picker';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, Platform, Pressable, View } from 'react-native';
import { generatePhoto, ImportError } from './importer';
import { videoFrames } from './platform/photos';
import type { Video } from './platform/upload';
import { useStore } from './store';
import { useT } from './theme';
import { Btn, Notice, Row, Sheet, Txt } from './ui';

/** Escolher a foto de um prato: galeria, câmara, um momento de um vídeo ou IA. */
export function PhotoSheet({ open, onClose, title, ingredients, video, hasImage, onPick }: { open: boolean; onClose: () => void; title: string; ingredients: string[]; video?: Video; hasImage: boolean; onPick: (src: string | undefined, ai: boolean) => void }) {
  const t = useT(), prefs = useStore(s => s.prefs);
  const [frames, setFrames] = useState<string[]>([]), [busy, setBusy] = useState(''), [err, setErr] = useState('');
  useEffect(() => { if (open) { setErr(''); setFrames([]); if (video) grab(video); } }, [open]);
  const done = (s: string | undefined, ai = false) => { onPick(s, ai); onClose(); };
  const grab = async (v: Video) => {
    setBusy('A procurar momentos no vídeo.'); setErr('');
    try { setFrames(await videoFrames(v)); } catch { setErr('Não consegui abrir este vídeo. Experimenta outro ou escolhe uma foto.'); }
    setBusy('');
  };
  const pick = async (kind: 'images' | 'videos') => {
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: [kind], quality: .9 }), a = r.canceled ? null : r.assets[0];
    if (!a) return;
    if (kind === 'images') done(a.uri); else grab({ uri: a.uri, mime: a.mimeType ?? 'video/mp4', file: (a as any).file });
  };
  const shoot = async () => {
    if (!(await ImagePicker.requestCameraPermissionsAsync()).granted) { setErr('Sem acesso à câmara. Podes dá-lo nas definições do telemóvel.'); return; }
    const r = await ImagePicker.launchCameraAsync({ quality: .9 });
    if (!r.canceled) done(r.assets[0].uri);
  };
  const ai = async () => {
    setBusy('A gerar a foto. Pode demorar até um minuto.'); setErr('');
    try { done(await generatePhoto(title, ingredients, prefs), true); } catch (e) { setErr(e instanceof ImportError ? e.message : 'Não consegui gerar a foto agora.'); }
    setBusy('');
  };
  return (
    <Sheet open={open} onClose={onClose} title="Foto do prato">
      {!!busy && <Row gap={12}><ActivityIndicator color={t.blue} /><Txt style={{ flex: 1 }}>{busy}</Txt></Row>}
      {!!err && <Notice>{err}</Notice>}
      {frames.length > 0 && <View style={{ gap: 8 }}>
        <Txt dim>Escolhe o melhor momento.</Txt>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', margin: -3 }}>{frames.map((f, i) => <Pressable key={i} accessibilityRole="button" accessibilityLabel={`Momento ${i + 1}`} onPress={() => done(f)} style={({ pressed }) => ({ width: '33.33%', padding: 3, opacity: pressed ? .6 : 1 })}><Image source={{ uri: f }} style={{ width: '100%', aspectRatio: 1, borderRadius: 8, backgroundColor: t.soft }} resizeMode="cover" /></Pressable>)}</View>
      </View>}
      <View style={{ gap: 10 }}>
        {Platform.OS !== 'web' && <Btn icon="camera" label="Tirar foto" disabled={!!busy} onPress={shoot} />}
        <Btn kind={Platform.OS === 'web' ? 'main' : 'soft'} icon="book" label="Escolher das fotos" disabled={!!busy} onPress={() => pick('images')} />
        <Btn kind="soft" icon="video" label={frames.length ? 'Usar outro vídeo' : 'Tirar de um vídeo'} disabled={!!busy} onPress={() => pick('videos')} />
        <Btn kind="soft" icon="spark" label="Gerar com IA" disabled={!!busy || !title.trim()} onPress={ai} />
        {hasImage && <Btn kind="plain" icon="trash" label="Voltar ao desenho" disabled={!!busy} onPress={() => done(undefined)} />}
      </View>
    </Sheet>
  );
}
