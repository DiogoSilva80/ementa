import { complete, Draft, findUrl, fromText, fromUrl, siteOf } from './core/extract';
import { parseIngredient } from './core/parse';
import type { Prefs } from './core/types';
import { uploadVideo, Video } from './platform/upload';

export class ImportError extends Error {}

const clean = (u: string) => u.trim().replace(/\/+$/, '');
const headers = (p: Prefs): Record<string, string> => (p.serverCode ? { Authorization: `Bearer ${p.serverCode}` } : {});

function readServer(status: number, body: string, source?: Draft['source']): Draft {
  let j: any;
  try { j = JSON.parse(body); } catch { throw new ImportError('O servidor de extração não respondeu como esperado. Confirma o endereço nas Preferências.'); }
  if (status === 401) throw new ImportError('O servidor recusou o código de acesso. Confirma-o nas Preferências.');
  if (status >= 400) throw new ImportError(j.erro ?? 'O servidor não conseguiu ler este vídeo.');
  return { title: j.titulo ?? '', servings: j.doses || null, minutes: j.minutos || null, ingredients: (j.ingredientes ?? []).map(parseIngredient), steps: j.passos ?? [], source, image: j.foto ? `data:image/jpeg;base64,${j.foto}` : undefined };
}

const merge = (a: Draft | null, b: Draft): Draft => ({ ...b, title: b.title || a?.title || '', image: a?.image, source: a?.source ?? b.source });

export async function importText(input: string, prefs: Prefs): Promise<Draft> {
  const text = input.trim(), url = findUrl(text);
  const onlyLink = url && text.length - url.length < 80;
  if (!onlyLink) {
    const d = fromText(url ? text.replace(url, '') : text, url ? { url, site: siteOf(url) } : { site: 'Texto colado' });
    if (complete(d) || !prefs.serverUrl) {
      if (!d.ingredients.length && !d.steps.length) throw new ImportError('Não encontrei ingredientes nem passos neste texto. Cola a legenda completa ou escreve a receita à mão.');
      return d;
    }
    return merge(d, await askServer(text, prefs, d.source));
  }
  const site = siteOf(url);
  let got: Awaited<ReturnType<typeof fromUrl>>;
  try { got = await fromUrl(url, fetch as any); }
  catch { throw new ImportError(`Não consegui abrir este link. Confirma a ligação à internet, ou cola aqui o texto da receita.`); }
  if (complete(got.draft)) return got.draft!;
  if (prefs.serverUrl && got.caption.length > 40) { const d = merge(got.draft, await askServer(got.caption, prefs, { url, site })); if (d.ingredients.length) return d; }
  if (got.draft?.ingredients.length) return got.draft;
  throw new ImportError(site === 'TikTok' || site === 'Instagram' || site === 'YouTube' || site === 'Facebook'
    ? `A receita não está escrita na legenda que o ${site} mostra. Copia a legenda completa e cola-a aqui, ou guarda o vídeo no telemóvel e escolhe-o abaixo.`
    : 'Esta página não tem uma receita que eu consiga ler. Copia o texto da receita e cola-o aqui.');
}

async function askServer(texto: string, prefs: Prefs, source?: Draft['source']): Promise<Draft> {
  let r: Response;
  try { r = await fetch(`${clean(prefs.serverUrl)}/texto`, { method: 'POST', headers: { ...headers(prefs), 'Content-Type': 'application/json' }, body: JSON.stringify({ texto }) }); }
  catch { throw new ImportError('Não consegui falar com o servidor de extração. Confirma o endereço nas Preferências.'); }
  return readServer(r.status, await r.text(), source);
}

export async function importVideo(v: Video, prefs: Prefs): Promise<Draft> {
  if (!prefs.serverUrl) throw new ImportError('Para ler o que se vê e ouve num vídeo é preciso ligar o servidor de extração. Põe o endereço nas Preferências.');
  let r;
  try { r = await uploadVideo(`${clean(prefs.serverUrl)}/video`, v, headers(prefs)); }
  catch { throw new ImportError('O vídeo não chegou ao servidor. Confirma a ligação e tenta outra vez.'); }
  const d = readServer(r.status, r.body, { site: 'Vídeo' });
  if (!d.ingredients.length && !d.steps.length) throw new ImportError('Não encontrei uma receita neste vídeo.');
  return { ...d, video: v };
}

/** Pede ao servidor uma fotografia gerada por IA para o prato. */
export async function generatePhoto(title: string, ingredients: string[], prefs: Prefs): Promise<string> {
  if (!prefs.serverUrl) throw new ImportError('Para gerar fotos com IA é preciso ligar o servidor nas Preferências.');
  let r: Response, j: any;
  try { r = await fetch(`${clean(prefs.serverUrl)}/foto`, { method: 'POST', headers: { ...headers(prefs), 'Content-Type': 'application/json' }, body: JSON.stringify({ titulo: title, ingredientes: ingredients }) }); j = JSON.parse(await r.text()); }
  catch { throw new ImportError('Não consegui falar com o servidor. Confirma o endereço nas Preferências.'); }
  if (!r.ok || !j.imagem) throw new ImportError(j.erro ?? 'Não consegui gerar a foto agora.');
  return `data:image/jpeg;base64,${j.imagem}`;
}
