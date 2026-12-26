import type { Video } from './upload';
/** Versão de browser: as fotos ficam como data: dentro dos dados da app, reduzidas para caberem. */
export const photoUri = (s: string) => s;
export function deletePhoto(_s?: string) {}

const jpeg = (src: CanvasImageSource, w: number, h: number, max: number) => {
  const k = Math.min(1, max / Math.max(w, h)), c = document.createElement('canvas');
  c.width = Math.round(w * k); c.height = Math.round(h * k);
  c.getContext('2d')!.drawImage(src, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', .78);
};
export async function savePhoto(src: string): Promise<string> {
  const img = new Image();
  img.crossOrigin = 'anonymous';
  await new Promise((ok, no) => { img.onload = ok; img.onerror = no; img.src = src; });
  return jpeg(img, img.naturalWidth, img.naturalHeight, 720);
}
/** Imagens espaçadas ao longo do vídeo. */
export async function videoFrames(v: Video, n = 9): Promise<string[]> {
  const el = document.createElement('video'), url = v.file ? URL.createObjectURL(v.file) : v.uri;
  el.muted = true; el.playsInline = true; el.preload = 'auto';
  const once = (ev: string) => new Promise<void>((ok, no) => { const t = setTimeout(() => no(new Error('tempo')), 15000); el.addEventListener(ev, () => { clearTimeout(t); ok(); }, { once: true }); el.addEventListener('error', () => { clearTimeout(t); no(new Error('vídeo')); }, { once: true }); });
  try {
    const ready = once('loadeddata'); el.src = url; el.load(); await ready;
    const out: string[] = [];
    for (let i = 0; i < n; i++) { const s = once('seeked'); el.currentTime = el.duration * (i + .5) / n; await s; out.push(jpeg(el, el.videoWidth, el.videoHeight, 720)); }
    return out;
  } finally { el.removeAttribute('src'); if (v.file) URL.revokeObjectURL(url); }
}
