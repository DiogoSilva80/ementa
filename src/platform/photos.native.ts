import { Directory, File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { createVideoPlayer } from 'expo-video';
import type { Video } from './upload';

const DIR = () => new Directory(Paths.document, 'fotos');
const name = () => `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}.jpg`;

// Guarda-se só o nome: no iPhone o caminho da app muda a cada actualização.
export const photoUri = (s: string) => (s.startsWith('foto:') ? new File(DIR(), s.slice(5)).uri : s);
export function deletePhoto(s?: string) { if (s?.startsWith('foto:')) try { const f = new File(DIR(), s.slice(5)); if (f.exists) f.delete(); } catch {} }

const small = async (src: Parameters<typeof ImageManipulator.manipulate>[0], width: number) => (await (await ImageManipulator.manipulate(src).resize({ width }).renderAsync()).saveAsync({ compress: .8, format: SaveFormat.JPEG })).uri;

/** Copia a foto para a app. Assim não desaparece quando o link do TikTok ou do Instagram expira. */
export async function savePhoto(src: string): Promise<string> {
  let uri = src;
  if (/^https?:/.test(src)) uri = (await File.downloadFileAsync(src, new File(Paths.cache, name()))).uri;
  else if (src.startsWith('data:')) {
    const f = new File(Paths.cache, name());
    await f.write(Uint8Array.from(atob(src.slice(src.indexOf(',') + 1)), c => c.charCodeAt(0)));
    uri = f.uri;
  }
  const dir = DIR(), n = name();
  if (!dir.exists) dir.create({ intermediates: true });
  await new File(await small(uri, 1080)).copy(new File(dir, n));
  return `foto:${n}`;
}

export async function videoFrames(v: Video, n = 9): Promise<string[]> {
  const p = createVideoPlayer({ uri: v.uri });
  try {
    if (p.status !== 'readyToPlay') await new Promise<void>((ok, no) => {
      const t = setTimeout(() => no(new Error('tempo')), 15000);
      p.addListener('statusChange', ({ status }) => { if (status === 'readyToPlay') { clearTimeout(t); ok(); } else if (status === 'error') { clearTimeout(t); no(new Error('vídeo')); } });
    });
    const d = p.duration || 1, thumbs = await p.generateThumbnailsAsync(Array.from({ length: n }, (_, i) => d * (i + .5) / n), { maxWidth: 1080 });
    return await Promise.all(thumbs.map(t => small(t, 1080)));
  } finally { p.release(); }
}
