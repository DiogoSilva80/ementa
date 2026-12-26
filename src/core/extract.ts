import { norm } from './catalog';
import { parseIngredient } from './parse';
import type { Ingredient } from './types';

export interface Draft {
  title: string;
  servings: number | null;
  minutes: number | null;
  ingredients: Ingredient[];
  steps: string[];
  image?: string;
  /** vídeo de origem, para escolher dele a foto */
  video?: { uri: string; mime: string; file?: Blob };
  source?: { url?: string; site: string; author?: string };
}

export const findUrl = (s: string) => s.match(/https?:\/\/[^\s<>"']+/i)?.[0].replace(/[).,;!?]+$/, '') ?? null;

export function siteOf(url: string): string {
  const h = (url.match(/^https?:\/\/([^/?#:]+)/i)?.[1] ?? '').toLowerCase().replace(/^www\./, '');
  if (/(^|\.)tiktok\.com$/.test(h)) return 'TikTok';
  if (/(^|\.)instagram\.com$/.test(h)) return 'Instagram';
  if (/(^|\.)(youtube\.com|youtu\.be)$/.test(h)) return 'YouTube';
  if (/(^|\.)(pinterest\.[a-z.]+|pin\.it)$/.test(h)) return 'Pinterest';
  if (/(^|\.)(facebook\.com|fb\.watch)$/.test(h)) return 'Facebook';
  return h || 'Link';
}

const ENT: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', frac12: '½', frac14: '¼', frac34: '¾', deg: '°', ordm: 'º', ordf: 'ª', ndash: '–', mdash: '—', rsquo: '’', aacute: 'á', eacute: 'é', iacute: 'í', oacute: 'ó', uacute: 'ú', atilde: 'ã', otilde: 'õ', ccedil: 'ç', acirc: 'â', ecirc: 'ê', ocirc: 'ô', agrave: 'à' };
export const decode = (s: string) => s
  .replace(/&#x([0-9a-f]+);/gi, (_, h) => cp(parseInt(h, 16)))
  .replace(/&#(\d+);/g, (_, d) => cp(+d))
  .replace(/&([a-z0-9]+);/gi, (m, n) => ENT[n] ?? (/^[A-Z]/.test(n) ? ENT[n.toLowerCase()]?.toUpperCase() : undefined) ?? m);
const cp = (n: number) => { try { return String.fromCodePoint(n); } catch { return ''; } };
const plain = (s: unknown) => decode(String(s ?? '').replace(/<br\s*\/?>|<\/(p|li|div)>/gi, '\n').replace(/<[^>]+>/g, '')).replace(/[ \t]+/g, ' ').trim();

export function isoMinutes(s: unknown): number | null {
  const m = String(s ?? '').match(/^P(?:(\d+)D)?T?(?:(\d+(?:\.\d+)?)H)?(?:(\d+(?:\.\d+)?)M)?/i);
  if (!m) return null;
  const t = (+(m[1] ?? 0)) * 1440 + (+(m[2] ?? 0)) * 60 + +(m[3] ?? 0);
  return t > 0 ? Math.round(t) : null;
}

const arr = (x: any): any[] => x == null ? [] : Array.isArray(x) ? x : [x];
const isType = (o: any, t: string) => arr(o?.['@type']).some(x => String(x).replace(/^.*[/#]/, '').toLowerCase() === t);

function findRecipe(o: any, depth = 0): any {
  if (!o || typeof o !== 'object' || depth > 6) return null;
  if (Array.isArray(o)) { for (const x of o) { const r = findRecipe(x, depth + 1); if (r) return r; } return null; }
  if (isType(o, 'recipe')) return o;
  for (const k of ['@graph', 'mainEntity', 'mainEntityOfPage', 'itemListElement', 'item', 'hasPart']) { const r = findRecipe(o[k], depth + 1); if (r) return r; }
  return null;
}

function stepsOf(x: any): string[] {
  if (typeof x === 'string') return splitSteps(plain(x));
  return arr(x).flatMap(s => typeof s === 'string' ? splitSteps(plain(s)) : s?.itemListElement ? stepsOf(s.itemListElement) : [plain(s?.text ?? s?.name)]).filter(Boolean);
}
const splitSteps = (t: string) => t.split(/\n+|(?=\s\d{1,2}[.)]\s+[A-ZÀ-Ú])/).map(cleanStep).filter(Boolean);
const cleanStep = (s: string) => s.replace(/^\s*(?:(?:passo|step)\s*)?\d{1,2}\s*[.)ºª:\-–]+\s*/i, '').replace(/^[\s•*\-–▪✅👉]+/u, '').trim();

const meta = (html: string, prop: string) => {
  const tag = html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${prop}["'][^>]*>`, 'i'))?.[0];
  const c = tag?.match(/content=(?:"([^"]*)"|'([^']*)')/i);
  return c ? decode(c[1] ?? c[2] ?? '').trim() : null;
};

/** Lê a receita estruturada (schema.org) que a maioria dos sites de receitas publica. */
export function fromHtml(html: string, url: string): Draft | null {
  const source = { url, site: siteOf(url) };
  for (const m of html.matchAll(/<script[^>]+type=["']?application\/ld\+json["']?[^>]*>([\s\S]*?)<\/script>/gi)) {
    let data: any;
    try { data = JSON.parse(m[1].trim()); } catch { try { data = JSON.parse(m[1].replace(/[\u0000-\u001f]+/g, ' ').trim()); } catch { continue; } }
    const r = findRecipe(data);
    if (!r) continue;
    const img = arr(r.image)[0];
    const y = String(arr(r.recipeYield)[0] ?? '').match(/\d+/);
    const d: Draft = {
      title: plain(r.name), servings: y ? +y[0] : null,
      minutes: isoMinutes(r.totalTime) ?? ((isoMinutes(r.prepTime) ?? 0) + (isoMinutes(r.cookTime) ?? 0) || null),
      ingredients: arr(r.recipeIngredient ?? r.ingredients).map(plain).filter(Boolean).map(parseIngredient),
      steps: stepsOf(r.recipeInstructions),
      image: typeof img === 'string' ? img : img?.url, source: { ...source, author: plain(arr(r.author)[0]?.name) || undefined },
    };
    if (d.ingredients.length) return d;
  }
  const long = html.match(/"shortDescription":("(?:[^"\\]|\\.)*")/)?.[1]; // YouTube
  let text: string | null = null;
  if (long) try { text = JSON.parse(long); } catch {}
  text ??= meta(html, 'og:description') ?? meta(html, 'description');
  const title = meta(html, 'og:title');
  if (!text && !title) return null;
  const d = fromText(text ?? '', source);
  if (siteOf(url) !== 'Instagram' && title) d.title = title;
  return { ...d, image: meta(html, 'og:image') ?? undefined };
}

const HEAD_ING = /^(?:os\s+|lista de\s+)?(?:ingredientes?|ingredients?)\b/;
const HEAD_STEP = /^(?:modo de (?:preparacao|preparo|fazer|confecao)|preparacao|preparo|confecao|como (?:fazer|preparar)|passos?|instrucoes|instructions?|directions?|method|steps?)\b/;
const HEAD_END = /^(?:notas?|dicas?|notes?|tips?|valores? nutricionais?|nutrition|informacao nutricional|macros?)\b/;

const looksIngredient = (l: string) => {
  const s = l.replace(/^[^\p{L}\p{N}½¼¾⅓⅔]+/u, '');
  if (s.length > 90) return false;
  if (/\bq\.?\s?b\b|a gosto$/i.test(s)) return true;
  return /^(?:\d|[½¼¾⅓⅔]|(?:uma?|dois|duas|meia|meio)\s)/i.test(s) && !/^\d{1,2}\s*[.)]\s/.test(s) && !/^\d+\s*(?:min|minutos|h|horas|calorias|kcal|doses|pessoas|porções|views|likes)\b/i.test(s);
};

/** "2 bananas, 2 ovos, sal q.b." numa só linha */
function inlineList(l: string): string[] | null {
  const parts = l.split(/[,;]\s+/).map(p => p.trim()).filter(Boolean);
  return parts.length > 1 && parts.filter(looksIngredient).length >= Math.max(2, parts.length * .6) ? parts : null;
}

/** Interpreta a legenda de um vídeo ou texto colado. */
export function fromText(input: string, source?: Draft['source']): Draft {
  let t = decode(input).replace(/\r/g, '');
  // Instagram: `123 likes, 4 comments - autor on May 1, 2026: "legenda"`
  let author: string | undefined;
  const ig = t.match(/^[\d.,KMkm]+ (?:likes|gostos)[^:]*?-\s*([\w.]+)\s[^:]*:\s*["“]([\s\S]*?)["”]?\s*\.?\s*$/);
  if (ig) { author = ig[1]; t = ig[2]; }
  t = t.replace(/#[\p{L}\p{N}_]+/gu, ' ');
  // Legendas numa só linha: parte antes dos títulos, marcadores e passos numerados
  t = t.replace(/\s+(?=(?:ingredientes|ingredients|modo de (?:preparo|preparação|fazer|confeção)|preparação|preparo|instructions|method|directions)\s*:)/gi, '\n')
    .replace(/((?:ingredientes|ingredients|modo de (?:preparo|preparação|fazer|confeção)|preparação|preparo|instructions|method|directions)[^\n:]{0,40}:)\s*/gi, '$1\n')
    .replace(/\s*[•▪✅☑✔🔸🔹]\uFE0F?\s*/gu, '\n• ').replace(/\s+(?=\d{1,2}[.)]\s+\p{Lu})/gu, '\n').replace(/\s+-\s+(?=[\d½¼¾⅓⅔])/g, '\n- ');
  const lines = t.split('\n').map(l => l.replace(/[ \t]+/g, ' ').trim()).filter(Boolean);

  let mode: 'top' | 'ing' | 'step' | 'end' = 'top', title = '', servings: number | null = null, minutes: number | null = null;
  const ing: string[] = [], steps: string[] = [], loose: string[] = [];
  for (const l of lines) {
    const n = norm(l);
    const sv = n.match(/(?:para|serve|serves|rende|doses?|porcoes)\s*:?\s*(\d{1,2})\b/) ?? n.match(/\b(\d{1,2})\s*(?:pessoas|doses|porcoes|servings)\b/);
    if (sv && servings === null) servings = +sv[1];
    const tm = l.length < 60 && n.match(/^(?:tempo|time|pronto em|ready in)\D*(\d+)\s*(h|min)/);
    if (tm && minutes === null) { minutes = +tm[1] * (tm[2] === 'h' ? 60 : 1); continue; }
    if (HEAD_ING.test(n) && l.length < 60) { mode = 'ing'; continue; }
    if (HEAD_STEP.test(n) && l.length < 60) { mode = 'step'; continue; }
    if (HEAD_END.test(n) && l.length < 60) { mode = 'end'; continue; }
    if (mode === 'ing') {
      if (/^\d{1,2}[.)]\s+\p{Lu}/u.test(l)) { mode = 'step'; steps.push(cleanStep(l)); }
      else if (l.endsWith(':') && !looksIngredient(l)) continue; // subtítulo ("Para o molho:")
      else if (inlineList(l)) ing.push(...inlineList(l)!);
      else if (l.length > 110) { mode = 'step'; steps.push(cleanStep(l)); }
      else if (!looksIngredient(l) && l.split(',').length > 2) ing.push(...l.split(/,\s*/));
      else ing.push(l);
    } else if (mode === 'step') steps.push(cleanStep(l));
    else if (mode === 'top') {
      if (looksIngredient(l)) ing.push(l);
      else if (/^\d{1,2}[.)]\s/.test(l)) steps.push(cleanStep(l));
      else if (!title && /\p{L}/u.test(l)) title = l;
      else if (/\p{L}/u.test(l)) loose.push(l);
    }
  }
  if (!steps.length && ing.length) steps.push(...loose.map(cleanStep).filter(s => s.length > 25));
  if (steps.length) steps[steps.length - 1] = steps[steps.length - 1].replace(/\s*(?:serve|rende|dá para|para)\s+\d{1,2}\s*(?:pessoas|doses|porções)\s*[.!]?\s*$/i, '');
  minutes ??= +(norm(title).match(/\b(\d{1,3}) ?min/)?.[1] ?? 0) || null;
  title = title.replace(/\p{Extended_Pictographic}|\uFE0F/gu, '').replace(/\s+/g, ' ').trim();
  if (title.length > 80) title = title.split(/[.!?:]\s/)[0].slice(0, 80).trim();
  return { title, servings, minutes, ingredients: ing.map(parseIngredient).filter(i => /\p{L}/u.test(i.name)), steps: steps.filter(Boolean), source: source && { ...source, ...(author ? { author } : {}) } };
}

export const complete = (d: Draft | null) => !!d && d.ingredients.length >= 2 && d.steps.length >= 1;

type Fetch = (url: string, init?: any) => Promise<{ ok: boolean; status: number; text(): Promise<string> }>;

/** Vai buscar o link no próprio telemóvel e extrai o que lá estiver escrito. `caption` é o texto útil para enviar ao servidor. */
export async function fromUrl(url: string, f: Fetch): Promise<{ draft: Draft | null; caption: string }> {
  const site = siteOf(url), source = { url, site };
  const headers = { 'Accept-Language': 'pt-PT,pt;q=0.9,en;q=0.7', Accept: 'text/html,application/json' };
  if (site === 'TikTok') {
    const r = await f(`https://www.tiktok.com/oembed?url=${encodeURIComponent(url)}`, { headers });
    if (!r.ok) return { draft: null, caption: '' };
    const j = JSON.parse(await r.text());
    const caption = String(j.title ?? '');
    const d = fromText(caption, { ...source, author: j.author_name });
    return { draft: caption ? { ...d, image: j.thumbnail_url } : null, caption };
  }
  const r = await f(url, { headers });
  if (!r.ok) return { draft: null, caption: '' };
  const html = (await r.text()).slice(0, 4_000_000);
  const draft = fromHtml(html, url);
  return { draft, caption: meta(html, 'og:description') ?? '' };
}
