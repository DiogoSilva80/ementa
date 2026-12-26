import { match } from './catalog';
import { baseTotal, toAmounts } from './shopping';
import { norm } from './catalog';
import type { Recipe } from './types';

/** Um traço do desenho, numa área de 200 x 200. */
export interface P { d: string; fill?: string; stroke?: string; w?: number; o?: number }

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; };
const rng = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const f = (n: number) => n.toFixed(1);

/** mistura duas cores hex */
export const mix = (a: string, b: string, t: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * (1 - t) + parseInt(b.slice(i, i + 2), 16) * t).toString(16).padStart(2, '0')).join('');
const dark = (c: string, t = .28) => mix(c, '#3A1D0C', t), pale = (c: string, t = .35) => mix(c, '#FFFFFF', t);

const oval = (x: number, y: number, rx: number, ry = rx, deg = 0) => { const a = deg * Math.PI / 180, dx = rx * Math.cos(a), dy = rx * Math.sin(a); return `M${f(x - dx)} ${f(y - dy)}A${f(rx)} ${f(ry)} ${f(deg)} 1 1 ${f(x + dx)} ${f(y + dy)}A${f(rx)} ${f(ry)} ${f(deg)} 1 1 ${f(x - dx)} ${f(y - dy)}Z`; };

type Kind = 'strands' | 'grains' | 'citrus' | 'slice' | 'chunk' | 'fillet' | 'shrimp' | 'floret' | 'leaf' | 'bean' | 'pod' | 'crumb' | 'berry' | 'egg' | 'herb' | 'half' | 'ring' | 'cube' | 'strip' | 'dollop' | 'leg';
const KIND: Record<string, [Kind, number]> = {
  massa: ['strands', 0], arroz: ['grains', 0], cuscuz: ['grains', 0], quinoa: ['grains', 0], aveia: ['crumb', 26],
  limao: ['citrus', 2], lima: ['citrus', 2], laranja: ['citrus', 3], tomate: ['slice', 4], pepino: ['slice', 6], curgete: ['slice', 7], beringela: ['slice', 6], chourico: ['slice', 6], cenoura: ['slice', 7], banana: ['slice', 7],
  batata: ['chunk', 8], 'batata-doce': ['chunk', 7], abobora: ['chunk', 7], frango: ['leg', 3], 'peito-de-frango': ['strip', 7], peru: ['strip', 6], porco: ['fillet', 3], 'carne-de-vaca': ['strip', 7], 'carne-picada': ['crumb', 90], salsicha: ['strip', 4], bacon: ['strip', 5], fiambre: ['strip', 5],
  bacalhau: ['chunk', 6], salmao: ['fillet', 1], pescada: ['chunk', 5], atum: ['chunk', 6], sardinha: ['fillet', 3], camarao: ['shrimp', 8],
  brocolos: ['floret', 6], 'couve-flor': ['floret', 6], couve: ['leaf', 8], espinafres: ['leaf', 9], alface: ['leaf', 8], rucula: ['leaf', 9], manjericao: ['leaf', 5],
  'feijao-verde': ['pod', 12], feijao: ['bean', 30], 'grao-de-bico': ['bean', 32], ervilhas: ['bean', 22], milho: ['bean', 24], azeitonas: ['ring', 8], lentilhas: ['bean', 20],
  'tomate-cereja': ['half', 8], cogumelos: ['half', 7], 'pimento-vermelho': ['cube', 9], abacate: ['cube', 8], maca: ['cube', 9], tofu: ['cube', 9], 'queijo-feta': ['cube', 8], 'queijo-mozarela': ['dollop', 4], 'iogurte-natural': ['dollop', 3],
  ovos: ['egg', 1], 'frutos-vermelhos': ['berry', 11], nozes: ['crumb', 12], amendoim: ['crumb', 9], sesamo: ['herb', 18], salsa: ['herb', 20], coentros: ['herb', 20], hortela: ['herb', 16], cebolinho: ['herb', 18], malagueta: ['herb', 8], 'queijo-parmesao': ['crumb', 10], queijo: ['crumb', 14], cebola: ['ring', 5], chocolate: ['crumb', 10],
};
const SIZE: Partial<Record<Kind, number>> = { leg: 21, fillet: 30, egg: 15, citrus: 13, chunk: 11, slice: 11, strip: 11, shrimp: 11, floret: 12, leaf: 11, dollop: 14, cube: 7.5, half: 8, pod: 8, ring: 7, berry: 6.5, bean: 5, crumb: 3.6, herb: 2.2 };
const ORDER: Kind[] = ['leaf', 'pod', 'chunk', 'slice', 'fillet', 'leg', 'strip', 'cube', 'floret', 'shrimp', 'ring', 'half', 'bean', 'egg', 'berry', 'dollop', 'crumb', 'citrus', 'herb'];
const TINT: Record<string, string> = { batata: '#EBC25E', 'grao-de-bico': '#DFB266', frango: '#C97B35', 'peito-de-frango': '#DDA35C', porco: '#C9825F', bacalhau: '#F6EEDC', pescada: '#E9C78F', 'carne-picada': '#7C4027', cebola: '#E9CFE0', tofu: '#E0B269', beringela: '#8A6A5C', arroz: '#FBF7EC', massa: '#F0C968', cogumelos: '#C7A98A', maca: '#F1DFA5', abacate: '#B9CC5B', nozes: '#B07B48', aveia: '#D9B679', 'queijo-parmesao': '#F6E2A4', camarao: '#F28C66', lentilhas: '#A8652F' };

export type Vessel = 'prato' | 'taca' | 'tabuleiro';

export function dish(r: Recipe): { vessel: Vessel; parts: P[] } {
  const R = rng(hash(r.id + r.title)), T = norm(r.title), out: P[] = [];
  const rnd = (a: number, b: number) => a + R() * (b - a);
  const found = r.ingredients.map(i => ({ it: match(i.name), i })).filter(x => x.it) as { it: NonNullable<ReturnType<typeof match>>; i: Recipe['ingredients'][number] }[];
  const has = (id: string) => found.some(x => x.it.id === id), any = (...ids: string[]) => ids.some(has);
  const soup = /\b(sopa|creme de|caldo verde|canja|acorda)\b/.test(T);
  const vessel: Vessel = /tabuleiro|forno|assad[oa]|lasanha|gratinad|empadao/.test(T) && !any('massa', 'arroz') ? 'tabuleiro'
    : soup || /caril|chili|papas|iogurte|taca|bowl|salada|estufad|feijoada|ensopado/.test(T) ? 'taca' : 'prato';

  // recipiente
  let rx = 66, ry = 66;
  const put = (d: string, fill?: string, o?: number) => out.push({ d, fill, o });
  if (vessel === 'tabuleiro') {
    const box = (m: number, q: number) => `M${m + q} ${m + 14}H${200 - m - q}Q${200 - m} ${m + 14} ${200 - m} ${m + 14 + q}V${186 - m - q}Q${200 - m} ${186 - m} ${200 - m - q} ${186 - m}H${m + q}Q${m} ${186 - m} ${m} ${186 - m - q}V${m + 14 + q}Q${m} ${m + 14} ${m + q} ${m + 14}Z`;
    put('M2 88h10v24H2zM188 88h10v24h-10z', '#24408F'); out.push({ d: box(9, 20).replace(/^M/, 'M'), fill: '#10183A', o: .22 });
    put(box(6, 20), '#2F55C4'); put(box(13, 16), '#F4F6FC'); put(box(17, 14), '#DDE3F2'); rx = 74; ry = 60;
  } else {
    put(oval(104, 109, 92), '#10183A', .2); put(oval(100, 100, 92), '#FFFFFF'); put(oval(100, 100, 92), '#E9EDF7', .55); put(oval(99, 99, 90), '#FFFFFF');
    out.push({ d: oval(100, 100, 86), stroke: '#2F55C4', w: 2.2 });
    if (vessel === 'taca') { put(oval(100, 100, 78), '#D7DEEF'); put(oval(101, 102, 75), '#E9EDF7'); rx = ry = 70; } else { put(oval(100, 100, 72), '#E3E8F4'); put(oval(101, 101, 70), '#F7F9FD'); rx = ry = 60; }
  }
  const pt = (k = 1) => { const a = rnd(0, 6.283), q = Math.sqrt(R()) * k; return [100 + Math.cos(a) * rx * q, 100 + Math.sin(a) * ry * q]; };
  const wobble = (x: number, y: number, a: number, b: number, j = .08) => { const n = 10, p = Array.from({ length: n }, (_, i) => { const t = (i / n) * 6.283, q = 1 + rnd(-j, j); return [x + Math.cos(t) * a * q, y + Math.sin(t) * b * q]; }); const m = (i: number) => [(p[i % n][0] + p[(i + 1) % n][0]) / 2, (p[i % n][1] + p[(i + 1) % n][1]) / 2]; let d = `M${f(m(0)[0])} ${f(m(0)[1])}`; for (let i = 1; i <= n; i++) { const c = p[i % n], e = m(i); d += `Q${f(c[0])} ${f(c[1])} ${f(e[0])} ${f(e[1])}`; } return d + 'Z'; };

  // molho ou caldo
  let sauce: string | null = null;
  if (soup) { const v = found.find(x => /abobora|cenoura|ervilhas|tomate|espinafres|couve|batata/.test(x.it.id)); sauce = mix(v?.it.color ?? '#D9A441', '#F4C56B', .2); }
  else if (has('leite-de-coco')) sauce = any('caril', 'pasta-de-caril', 'tomate-pelado') ? '#E39A34' : '#F3E6C4';
  else if (any('tomate-pelado', 'concentrado-de-tomate')) sauce = '#BF3B22';
  else if (has('natas')) sauce = has('abobora') ? '#F0B04E' : '#F6E7C2';
  else if (/papas/.test(T)) sauce = '#EAD7B0';
  else if (has('iogurte-natural') && /iogurte/.test(T)) sauce = '#FBFAF6';
  const base = found.find(x => ['massa', 'arroz', 'cuscuz', 'quinoa'].includes(x.it.id))?.it;
  const wet = vessel === 'taca' && !!sauce;
  if (sauce && (wet || vessel === 'tabuleiro')) {
    put(vessel === 'taca' ? oval(100, 101, rx) : wobble(100, 100, rx + 2, ry + 2, .03), dark(sauce, .14)); put(vessel === 'taca' ? oval(99, 99.5, rx - 2) : wobble(100, 99, rx - 2, ry - 2, .03), sauce);
    out.push({ d: `M${f(100 - rx * .7)} ${f(100 - ry * .35)}Q${f(100 - rx * .5)} ${f(100 - ry * .8)} ${f(100 - rx * .05)} ${f(100 - ry * .82)}`, stroke: pale(sauce, .55), w: 3, o: .7 });
    if (soup) out.push({ d: 'M66 104C74 72 126 70 130 98S84 128 88 104S112 92 112 102', stroke: pale(sauce, .6), w: 4, o: .8 });
  }

  // acompanhamento de fundo
  if (base) {
    const c = TINT[base.id] ?? base.color, side = base.id !== 'massa' && (wet || vessel === 'prato') && !/arroz de|risoto|salada/.test(T);
    const bx = side ? 72 : 100, by = side ? 92 : 100, a = side ? 40 : rx - 5, b = side ? 46 : ry - 5;
    if (base.id === 'massa') {
      put(wobble(102, 104, a, b, .05), dark(c, .35), .5); put(wobble(100, 100, a, b, .05), dark(c, .16));
      for (let k = 0; k < 3; k++) {
        let d = '';
        for (let i = 0; i < 26; i++) { const [x, y] = pt(.62), t = rnd(0, 6.283), l = rnd(16, 34), q = rnd(-24, 24); d += `M${f(x)} ${f(y)}q${f(Math.cos(t) * l / 2 - Math.sin(t) * q)} ${f(Math.sin(t) * l / 2 + Math.cos(t) * q)} ${f(Math.cos(t) * l)} ${f(Math.sin(t) * l)}`; }
        out.push({ d, stroke: [dark(c, .22), c, pale(c, .3)][k], w: [3.6, 3.2, 2.4][k] });
      }
      if (any('tomate-cereja', 'tomate-pelado')) for (let i = 0; i < 6; i++) { const [x, y] = pt(.7); put(wobble(x, y, rnd(7, 13), rnd(5, 9), .2), '#D5432B', .55); }
    } else {
      const g = /arroz de tomate/.test(T) ? '#E98A55' : c;
      put(wobble(bx + 2, by + 4, a, b, .06), '#10183A', .16); put(wobble(bx, by, a, b, .06), dark(g, .1));
      let d1 = '', d2 = '';
      for (let i = 0; i < (side ? 150 : 260); i++) { const t = rnd(0, 6.283), q = Math.sqrt(R()) * .95, x = bx + Math.cos(t) * a * q, y = by + Math.sin(t) * b * q, s = base.id === 'arroz' ? oval(x, y, 2.9, 1.2, rnd(0, 180)) : oval(x, y, 1.4); if (i % 2) d1 += s; else d2 += s; }
      put(d1, pale(g, .5)); put(d2, dark(g, .2), .75);
    }
    if (side) { rx = 40; ry = 50; }
  }
  const cx = base && rx === 40 ? 126 : 100, spots: [number, number, number][] = [];
  if (cx > 100 && sauce && !wet) put(wobble(cx, 102, 40, 46, .1), sauce);
  const free = (s: number): [number, number] => {
    let best: [number, number] = [cx, 100], top = -1e9;
    for (let t = 0; t < 26; t++) { const a = rnd(0, 6.283), q = Math.sqrt(R()), x = cx + Math.cos(a) * Math.max(4, rx - s * .8) * q, y = 100 + Math.sin(a) * Math.max(4, ry - s * .8) * q; const v = spots.length ? Math.min(...spots.map(p => Math.hypot(p[0] - x, p[1] - y) - (p[2] + s) * .8)) : -Math.hypot(x - cx, y - 100); if (v > top) { top = v; best = [x, y]; } if (v > 3 && spots.length) break; }
    spots.push([best[0], best[1], s]); return best;
  };
  const shadow = (d: string) => out.push({ d, fill: '#2A1408', o: .25 });
  const line = (d: string, c: string, w: number, o = 1) => out.push({ d, stroke: c, w, o });

  // pratos com forma própria
  let skip = new Set<string>();
  if (/patanisc|panqueca|bolinho|hamburg|almondeg|crepe/.test(T)) {
    skip = new Set(['bacalhau', 'ovos', 'farinha', 'tomate', 'cebola']);
    for (let i = 0; i < 5; i++) { const s = 17, [x, y] = free(s); shadow(wobble(x + 2, y + 4, s, s * .82, .1)); put(wobble(x, y, s, s * .82, .12), '#C98A35'); put(wobble(x - 1, y - 1.5, s * .84, s * .66, .12), '#E5B457'); let d = ''; for (let k = 0; k < 7; k++) d += oval(x + rnd(-10, 10), y + rnd(-8, 8), rnd(1, 2.3)); put(d, '#5E9A3F', .85); }
  } else if (/omelete|frittata|fritada/.test(T)) {
    skip = new Set(['ovos', 'batata', 'cebola']);
    shadow(oval(90, 104, 50)); put(oval(88, 99, 50), '#C98F2E'); put(oval(87, 97, 47), '#F0C24C');
    for (let i = 0; i < 15; i++) { const a = rnd(0, 6.283), q = Math.sqrt(R()) * 40; put(wobble(87 + Math.cos(a) * q, 97 + Math.sin(a) * q, rnd(5, 10), rnd(3, 7), .2), i % 3 ? '#D99F38' : '#B9742A', .6); }
    put('M87 97L146 78L149 112Z', '#F7F9FD'); line('M87 97L134 80M87 97L137 109', '#F9E08F', 3.5); rx = 24; ry = 44; spots.length = 0;
    for (const x of found) if (['alface', 'tomate'].includes(x.it.id)) skip.add(x.it.id);
    for (let i = 0; i < 4; i++) { const y = 66 + i * 21; put(wobble(150 - Math.abs(i - 1.5) * 4, y, 15, 12, .2), i % 2 ? '#8DBF56' : '#6FA741'); } for (const [x, y] of [[146, 78], [152, 104], [143, 122]]) { put(oval(x, y, 8), '#C8331F'); put(oval(x, y, 6.4), '#EC6A4C'); put(oval(x - 2, y, 1.4) + oval(x + 2, y - 2, 1.4) + oval(x + 1, y + 2.6, 1.4), '#F9C46B'); }
  } else if (/\btacos?\b|burrito|wrap|quesadilha/.test(T)) {
    skip = new Set(['tortilhas-de-trigo', 'limao', 'iogurte-natural', 'couve', 'cenoura', 'pescada']);
    for (let i = 0; i < 3; i++) {
      const x = 100, y = 64 + i * 35, w = 52;
      shadow(`M${x - w} ${y + 16}Q${x} ${y - 30} ${x + w} ${y + 16}Q${x} ${y + 26} ${x - w} ${y + 16}Z`); put(`M${x - w} ${y + 10}Q${x - 30} ${y - 26} ${x} ${y - 26}T${x + w} ${y + 10}Z`, '#E3C284');
      for (let k = 0; k < 15; k++) { const px = x + rnd(-38, 38), py = y - 8 + Math.abs(px - x) * .22 + rnd(-6, 6); put(wobble(px, py, rnd(4, 8), rnd(3, 5), .25), ['#8FBE57', '#F08A24', '#F2D9A8', '#A9CF6B', '#E9C78F'][k % 5]); }
      put(`M${x - w} ${y + 11}Q${x - 26} ${y - 8} ${x} ${y - 7}T${x + w} ${y + 11}Q${x} ${y + 21} ${x - w} ${y + 11}Z`, '#F3DBA9'); let d = ''; for (let k = 0; k < 6; k++) d += oval(x + rnd(-34, 34), y + 5 + rnd(-3, 4), rnd(1.2, 3), rnd(1, 2)); put(d, '#C98F4B', .6);
      put(oval(x + rnd(-20, 20), y - 9, 6, 4), '#FDFCF8');
    }
    rx = 70; spots.push([100, 100, 48]);
  } else if (/\b(tostas?|torradas?|bruschettas?|sandes)\b/.test(T)) {
    skip = new Set(['pao', 'abacate', 'ovos', 'limao']);
    for (const [x, y, q] of [[74, 88, -10], [127, 112, 8]]) {
      const slice = (m: number) => { const w = 25 - m, h = 38 - m, a = q * Math.PI / 180, z = (u: number, v: number) => `${f(x + u * Math.cos(a) - v * Math.sin(a))} ${f(y + u * Math.sin(a) + v * Math.cos(a))}`; return `M${z(-w, h)}L${z(-w, -h * .4)}Q${z(-w - 5, -h)} ${z(0, -h)}Q${z(w + 5, -h)} ${z(w, -h * .4)}L${z(w, h)}Z`; };
      shadow(oval(x + 3, y + 6, 27, 38, q)); put(slice(0), '#B87434'); put(slice(4), '#EBC98C');
      if (has('abacate')) { put(wobble(x, y, 19, 29, .1), '#8FAE45'); put(wobble(x - 1, y - 2, 16, 26, .12), '#BBD066'); }
      if (has('ovos')) for (const s of [-13, 11]) { put(oval(x + s * .2, y + s, 12, 10, 20), '#FFFFFF'); put(oval(x + s * .2, y + s, 5.6), '#F5B32E'); put(oval(x + s * .2 - 1.6, y + s - 1.8, 1.6), '#FFE39A'); }
    }
  }

  // ingredientes à vista
  const items = found.filter(x => KIND[x.it.id] && !skip.has(x.it.id) && x.it !== base && x.i.unit !== 'qb' && !(soup && !['herb', 'citrus'].includes(KIND[x.it.id][0]) && x.it.id !== 'lentilhas') && !(wet && /iogurte/.test(T) && x.it.id === 'iogurte-natural'))
    .sort((a, b) => ORDER.indexOf(KIND[a.it.id][0]) - ORDER.indexOf(KIND[b.it.id][0]));
  // sem acompanhamento nem molho, os ingredientes têm de encher o prato sozinhos
  const full = base || wet ? 1 : 1.55, seen = new Set<string>();
  for (const { it, i } of items) {
    if (seen.has(it.id)) continue; seen.add(it.id);
    const [kind, max] = KIND[it.id], c = TINT[it.id] ?? it.color, small = rx < 50;
    const g = baseTotal(toAmounts(i, 1 / r.servings, it), it) ?? 40;
    const n = Math.max(1, Math.round(max * (small ? .6 : full) * Math.min(1, .45 + (it.base === 'un' ? g : g / 100) * .55)));
    const s = SIZE[kind]! * (full > 1 && !/bean|crumb|herb/.test(kind) ? 1.14 : 1);
    if (kind === 'bean' || kind === 'crumb' || kind === 'herb') {
      let a = '', b = '', h = '';
      for (let k = 0; k < n; k++) { const q = Math.sqrt(R()) * .9, t = rnd(0, 6.283), x = cx + Math.cos(t) * rx * q, y = 100 + Math.sin(t) * ry * q, z = s * rnd(.8, 1.2), e = rnd(0, 180); a += oval(x + 1, y + 1.8, z, z * .72, e); b += kind === 'crumb' ? wobble(x, y, z, z * .75, .3) : oval(x, y, z, z * (kind === 'herb' ? .5 : .74), e); if (kind === 'bean') h += oval(x - z * .3, y - z * .3, z * .25); }
      if (kind !== 'herb') shadow(a); put(b, c); if (h) put(h, pale(c, .65), .8);
      continue;
    }
    for (let k = 0; k < n; k++) {
      const [x, y] = free(s), a = rnd(0, 6.283), deg = a * 57.3, C = Math.cos(a), S = Math.sin(a), at = (u: number, v: number) => `${f(x + u * C - v * S)} ${f(y + u * S + v * C)}`;
      switch (kind) {
        case 'slice': { shadow(oval(x + 1.5, y + 3, s)); put(oval(x, y, s), dark(it.color, .12)); put(oval(x, y, s * .84), it.id === 'pepino' || it.id === 'curgete' ? '#E3EDB8' : it.id === 'beringela' ? '#D9B98C' : pale(c, .22)); let d = ''; for (let j = 0; j < 6; j++) d += oval(x + Math.cos(j * 1.05) * s * .45, y + Math.sin(j * 1.05) * s * .45, 1.2, .8); put(d, it.id === 'tomate' ? '#F9C46B' : dark(c, .15), .7); break; }
        case 'citrus': { shadow(oval(x + 1.5, y + 3, s)); put(oval(x, y, s), it.color); put(oval(x, y, s * .86), '#FFFBE3'); put(oval(x, y, s * .76), pale(it.color, .25)); let d = ''; for (let j = 0; j < 4; j++) { const q = a + j * .785, u = Math.cos(q) * s * .76, v = Math.sin(q) * s * .76; d += `M${f(x - u)} ${f(y - v)}L${f(x + u)} ${f(y + v)}`; } line(d, '#FFFBE3', 1.4); break; }
        case 'chunk': { const w = s * rnd(.9, 1.15), h = s * rnd(.65, .85), p = `M${at(-w, -h * .5)}Q${at(-w * .8, -h)} ${at(0, -h)}T${at(w, -h * .2)}Q${at(w, h)} ${at(w * .1, h)}T${at(-w, -h * .5)}Z`; out.push({ d: oval(x + 1.5, y + 3.5, w, h, deg), fill: '#2A1408', o: .25 }); put(p, dark(c, .1)); put(oval(x - 1, y - 1.5, w * .72, h * .62, deg), pale(c, .28)); if (/batata|abobora/.test(it.id)) line(`M${at(-w * .8, h * .5)}Q${at(0, h * 1.05)} ${at(w * .8, h * .4)}`, dark(c, .4), 1.6, .7); else line(`M${at(-w * .6, -h * .2)}Q${at(0, -h * .5)} ${at(w * .6, -h * .1)}M${at(-w * .5, h * .3)}Q${at(0, 0)} ${at(w * .6, h * .4)}`, dark(c, .2), 1, .5); break; }
        case 'cube': { const q = (z: number) => `M${at(-z, -z)}L${at(z, -z)}L${at(z, z)}L${at(-z, z)}Z`; out.push({ d: `M${f(x - s + 1)} ${f(y + 3)}h${f(s * 2)}v${f(s)}h-${f(s * 2)}z`, fill: '#2A1408', o: .18 }); out.push({ d: q(s * .86), fill: dark(c, .1), stroke: dark(c, .1), w: 3 }); out.push({ d: q(s * .55), fill: pale(c, .3), stroke: pale(c, .3), w: 3 }); if (it.id === 'maca') line(`M${at(-s, -s)}L${at(s, -s)}`, '#C93A2E', 2.6); break; }
        case 'strip': { const l = s * 1.5; line(`M${f(x - C * l + 1.5)} ${f(y - S * l + 3)}Q${f(x - S * 5)} ${f(y + C * 5 + 3)} ${f(x + C * l)} ${f(y + S * l + 3)}`, '#2A1408', 9, .22); const d = `M${at(-l, 0)}Q${at(0, 5)} ${at(l, 0)}`; line(d, dark(c, .15), 9.5); line(d, c, 7); line(`M${at(-l * .5, -2)}L${at(-l * .35, 4)}M${at(0, 0)}L${at(.15 * l, 5)}M${at(l * .5, -2)}L${at(l * .62, 3.5)}`, dark(c, .5), 1.6, .6); break; }
        case 'leg': { const q = `M${at(-20, -3)}C${at(-18, -19)} ${at(10, -20)} ${at(13, -5)}L${at(25, -3)}Q${at(29, 0)} ${at(25, 3)}L${at(13, 5)}C${at(8, 19)} ${at(-20, 16)} ${at(-20, -3)}Z`; out.push({ d: oval(x + 2, y + 5, 22, 15, deg), fill: '#2A1408', o: .28 }); line(`M${at(12, 0)}L${at(28, 0)}`, '#F7EBD5', 6); put(q, '#A95A22'); put(oval(x - 5 * C, y - 5 * S - 1.5, 15, 10.5, deg), '#D08A3E'); put(oval(x - 8 * C, y - 8 * S - 4, 7, 3.6, deg), '#EDB868', .9); let d = ''; for (let j = 0; j < 6; j++) d += oval(x + rnd(-11, 8), y + rnd(-8, 8), rnd(.8, 1.7)); put(d, '#7A3A14', .6); break; }
        case 'fillet': { const w = it.id === 'salmao' ? 32 : it.id === 'porco' ? 24 : 26, h = it.id === 'sardinha' ? 7 : 15, d = (z: number) => `M${at(-w + z, -h * .5 + z * .5)}Q${at(-w * .8, -h + z)} ${at(0, -h + z)}T${at(w - z, -h * .3)}Q${at(w - z, h - z)} ${at(w * .3, h - z)}T${at(-w + z, -h * .5 + z * .5)}Z`; out.push({ d: oval(x + 2, y + 5, w, h, deg), fill: '#2A1408', o: .27 }); put(d(0), dark(c, .25)); put(d(2.5), c); let l = ''; for (let j = -2; j <= 2; j++) l += `M${at(j * w * .32 - 4, -h * .62)}Q${at(j * w * .32 + 5, 0)} ${at(j * w * .32 - 3, h * .62)}`; line(l, it.id === 'salmao' ? '#FBD3BF' : dark(c, .45), it.id === 'salmao' ? 2 : 1.8, .75); break; }
        case 'shrimp': { const d = `M${at(-8, 6)}C${at(-15, -9)} ${at(5, -15)} ${at(10, -2)}Q${at(11, 5)} ${at(4, 7)}`; shadow(oval(x + 1.5, y + 3, 11, 9)); line(d, dark(c, .12), 8.5); line(d, c, 6.5); line(`M${at(-9, -1)}L${at(-5, -2)}M${at(-5, -7)}L${at(-2, -4)}M${at(3, -9)}L${at(3, -5)}M${at(9, -4)}L${at(6, -2)}`, '#FFE3D4', 1.6); put(`M${at(-8, 6)}L${at(-13, 12)}L${at(-5, 12)}Z`, '#D9532F'); break; }
        case 'floret': { line(`M${at(0, 2)}L${at(0, 13)}`, pale(it.color, .45), 6); out.push({ d: oval(x + 1.5, y + 3, s * .9), fill: '#2A1408', o: .22 }); let d = '', h = ''; for (let j = 0; j < 7; j++) { const q = j ? j * 1.047 : 0, z = j ? s * .5 : 0; d += oval(x + Math.cos(q) * z, y + Math.sin(q) * z, s * .46); h += oval(x + Math.cos(q) * z - 1.5, y + Math.sin(q) * z - 1.8, s * .2); } put(d, it.color); put(h, pale(it.color, .3), .85); break; }
        case 'leaf': { const l = s * rnd(1, 1.35), w = l * .5, d = `M${at(-l, 0)}Q${at(-l * .2, -w * 1.5)} ${at(l, 0)}Q${at(-l * .2, w * 1.5)} ${at(-l, 0)}Z`; out.push({ d: oval(x + 1, y + 2.5, l * .8, w * .7, deg), fill: '#2A1408', o: .2 }); put(d, k % 2 ? c : dark(c, .14)); line(`M${at(-l * .9, 0)}L${at(l * .8, 0)}M${at(-l * .2, 0)}L${at(l * .15, -w * .5)}M${at(-l * .2, 0)}L${at(l * .15, w * .5)}`, pale(c, .45), 1.1, .8); break; }
        case 'pod': { const l = 17; line(`M${at(-l, 2)}Q${at(0, 6)} ${at(l, 2)}`, '#2A1408', 5, .18); line(`M${at(-l, 0)}Q${at(0, 4)} ${at(l, 0)}`, c, 5); line(`M${at(-l * .8, -.6)}Q${at(0, 2.6)} ${at(l * .8, -.6)}`, pale(c, .4), 1.2); break; }
        case 'half': { shadow(oval(x + 1.2, y + 2.6, s, s * .9)); put(oval(x, y, s, s * .9, deg), dark(c, .1)); put(oval(x, y, s * .78, s * .68, deg), pale(c, .22)); put(oval(x - s * .3, y - s * .35, s * .22, s * .14, 20), '#FFFFFF', .7); if (it.id === 'tomate-cereja') put(oval(x - 1.6, y + 1, 1, 1.5) + oval(x + 2, y + .6, 1, 1.5), '#F9C46B'); break; }
        case 'ring': line(`M${at(-s, 0)}A${s} ${s} 0 0 1 ${at(s * .7, s * .7)}`, c, it.id === 'azeitonas' ? 4.4 : 2.6, .95); break;
        case 'egg': { put(wobble(x + 1.5, y + 3, s * 1.25, s * 1.1, .1), '#2A1408', .22); put(wobble(x, y, s * 1.25, s * 1.1, .12), '#FFFFFF'); put(oval(x, y, s * .52), '#EFA022'); put(oval(x - .6, y - .8, s * .44), '#FBC23A'); put(oval(x - 3, y - 3, 2, 1.3, -30), '#FFF1BF'); break; }
        case 'berry': { shadow(oval(x + 1, y + 2.5, s)); const q = k % 3 === 2 ? '#3D4E8C' : k % 3 ? '#C92F4A' : it.color; put(oval(x, y, s), q); put(oval(x - 2, y - 2, 2), pale(q, .5), .9); break; }
        case 'dollop': { put(wobble(x + 1, y + 2.5, s, s * .85, .12), '#2A1408', .16); put(wobble(x, y, s, s * .85, .14), '#F3E7CC'); put(wobble(x - 1, y - 1.5, s * .8, s * .62, .14), '#FFFDF6'); if (vessel === 'tabuleiro') put(oval(x + 3, y + 1, 3, 2) + oval(x - 4, y - 3, 2, 1.4), '#C98438', .7); break; }
      }
    }
  }
  return { vessel, parts: out };
}
