import type { Ingredient, Unit } from './types';
import { norm } from './catalog';

const FR: Record<string, number> = { '½': .5, '¼': .25, '¾': .75, '⅓': 1 / 3, '⅔': 2 / 3, '⅛': .125, '⅕': .2 };
const WORDS: Record<string, number> = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, meia: .5, meio: .5, half: .5, a: 1, an: 1, one: 1, two: 2, three: 3 };

const NUM = String.raw`(?:\d+\s+(?:e\s+)?\d+\/\d+|\d+\/\d+|\d+(?:[.,]\d+)?\s*[½¼¾⅓⅔⅛⅕]?|[½¼¾⅓⅔⅛⅕])`;

export function toNumber(s: string): number {
  s = s.trim().replace(/\s+e\s+/, ' ');
  const u = s.match(/[½¼¾⅓⅔⅛⅕]/);
  if (u) return (parseFloat(s.replace(',', '.')) || 0) + FR[u[0]];
  const m = s.match(/^(?:(\d+)\s+)?(\d+)\/(\d+)$/);
  if (m) return (+(m[1] ?? 0)) + (+m[3] ? +m[2] / +m[3] : 0);
  return parseFloat(s.replace(',', '.'));
}

// [expressão, unidade guardada, factor]
const UNITS: [RegExp, Unit, number][] = [
  [/^(?:kg|quilos?|kilos?|quilogramas?)\b\.?/i, 'g', 1000],
  [/^(?:gramas?|grams?|grs?|g)\b\.?/i, 'g', 1],
  [/^(?:ml|mililitros?)\b\.?/i, 'ml', 1],
  [/^(?:dl|decilitros?)\b\.?/i, 'ml', 100],
  [/^(?:cl|centilitros?)\b\.?/i, 'ml', 10],
  [/^(?:litros?|liters?|l)\b\.?/i, 'ml', 1000],
  [/^(?:oz|ounces?)\b\.?/i, 'g', 28.35],
  [/^(?:lbs?|pounds?)\b\.?/i, 'g', 453.6],
  [/^(?:colher(?:es)?(?: \(?de)? sopa\)?|colher(?:es)? \(sopa\)|c\.?\s*(?:de\s*)?s(?:opa)?\b\.?|cs\b|tbsps?\b\.?|tablespoons?\b)/i, 'cs', 1],
  [/^(?:colher(?:es)?(?: \(?de)? sobremesa\)?|colher(?:es)? \(sobremesa\)|c\.?\s*(?:de\s*)?sobremesa\b)/i, 'cc', 2],
  [/^(?:colher(?:es)?(?: \(?de)? (?:chá|cha|café|cafe)\)?|colher(?:es)? \((?:chá|cha|café|cafe)\)|c\.?\s*(?:de\s*)?ch(?:á|a)(?![a-zà-ú])|cc\b|tsps?\b\.?|teaspoons?\b)/i, 'cc', 1],
  [/^(?:chávenas?|chavenas?|xícaras?|xicaras?|cups?|copos?)(?: (?:de )?(?:chá|cha)(?![a-zà-ú]))?/i, 'chav', 1],
  [/^(?:dentes?|cloves?)\b/i, 'dente', 1],
  [/^(?:ramos?|raminhos?|molhos?|maços?|bunch(?:es)?|sprigs?)(?![a-zà-ú])/i, 'ramo', 1],
  [/^(?:latas?|frascos?|cans?|tins?)\b/i, 'lata', 1],
  [/^(?:fatias?|slices?)\b/i, 'fatia', 1],
  [/^(?:folhas?|leaves|leaf)\b/i, 'folha', 1],
  [/^(?:unidades?|unid\.?|un\.?|units?)(?![a-zà-ú])/i, 'un', 1],
];

const SIZE = /\b(?:grandes?|m[ée]di[oa]s?|pequen[oa]s?|large|medium|small|generos[oa]s?|chei[oa]s?|ras[oa]s?|bem|maduros?|maduras?|fresc[oa]s?|fresh)\b/gi;
const PREP = /\b(?:picad[oa]s?|cortad[oa]s?|laminad[oa]s?|ralad[oa]s?|fatiad[oa]s?|descascad[oa]s?|cozid[oa]s?|escorrid[oa]s?|desfiad[oa]s?|esmagad[oa]s?|chopped|minced|diced|sliced|grated|crushed)\b.*$/i;
const KEEP = /(?:carne picada|carne mo[ií]da|queijo ralado|p[ãa]o ralado|chopped tomato|crushed tomato|minced beef)/i;

export function parseIngredient(raw: string): Ingredient {
  let s = raw.replace(/^[\s\-–—•*·▪◦✅☑✔️🔸🔹]+/u, '').replace(/\p{Extended_Pictographic}|\uFE0F/gu, ' ').replace(/\s+/g, ' ').trim();
  let qty: number | null = null, unit: Unit = 'qb', note = '';
  const qb = /\b(?:q\.?\s?b\.?|a gosto|to taste)(?=\s|$|\)|,)/i.test(s);
  if (qb) s = s.replace(/[,(]?\s*\b(?:q\.?\s?b\.?|a gosto|to taste)(?=\s|$|\)|,)\)?/i, ' ').trim();

  const m = s.match(new RegExp(`^(${NUM})(?:\\s*(?:-|–|a|até|ou|to)\\s*(${NUM}))?\\s*`, 'i'));
  if (m) { qty = toNumber(m[2] ?? m[1]); s = s.slice(m[0].length); }
  else {
    const w = s.match(/^([a-zà-ú]+)\s+/i);
    const v = w && WORDS[norm(w[1])];
    if (w && v) { qty = v; s = s.slice(w[0].length); }
  }
  if (qty !== null) {
    unit = 'un';
    s = s.replace(/^(?:grandes?|small|large|medium)\s+/i, '');
    for (const [re, u, k] of UNITS) {
      const h = s.match(re);
      if (h) { unit = u; qty *= k; s = s.slice(h[0].length).trim(); break; }
    }
    // "1 lata (400 g) de feijão", "2 latas de 400 g de tomate"
    const inner = s.match(new RegExp(`^(?:de\\s+)?\\(?\\s*(${NUM})\\s*(g|kg|ml|cl|l|oz)\\b\\)?\\s*`, 'i'));
    if (inner && unit !== 'g' && unit !== 'ml') {
      const k = { g: 1, kg: 1000, ml: 1, cl: 10, l: 1000, oz: 28.35 }[inner[2].toLowerCase()]!;
      qty *= toNumber(inner[1]) * k; unit = /g|oz/i.test(inner[2]) ? 'g' : 'ml'; s = s.slice(inner[0].length);
    }
  }
  s = s.replace(/^(?:of|d[eoa]s?)\s+/i, '');
  s = s.replace(/\(([^)]*)\)/g, (_, x) => { note = note || x.trim(); return ' '; });
  const c = s.indexOf(',');
  if (c > 0) { note = note || s.slice(c + 1).trim(); s = s.slice(0, c); }
  if (!KEEP.test(s)) s = s.replace(PREP, x => { note = note || x.trim(); return ''; });
  s = s.replace(SIZE, ' ').replace(/^\s*(?:of|d[eoa]s?)\s+/i, '').replace(/[.;:]+$/, '').replace(/\s+/g, ' ').trim();
  const name = s || raw.trim();
  return { name, qty: qty !== null && isFinite(qty) && qty > 0 ? qty : null, unit: qty ? unit : 'qb', ...(note ? { note } : {}) };
}

const NICE: [number, string][] = [[.125, '⅛'], [.25, '¼'], [1 / 3, '⅓'], [.5, '½'], [2 / 3, '⅔'], [.75, '¾']];
export function formatNumber(n: number): string {
  if (n >= 10) return String(Math.round(n));
  const i = Math.floor(n + .04), f = n - i;
  if (f < .06) return String(i || Math.round(n * 100) / 100).replace('.', ',');
  const h = NICE.find(([v]) => Math.abs(v - f) < .045);
  if (h) return (i || '') + h[1];
  return n.toFixed(1).replace('.', ',').replace(/,0$/, '');
}

export function formatAmount(qty: number | null, unit: Unit): string {
  if (qty === null || unit === 'qb') return 'q.b.';
  if (unit === 'g' || unit === 'ml') {
    if (qty >= 1000) return `${(Math.round(qty / 10) / 100).toString().replace('.', ',')} ${unit === 'g' ? 'kg' : 'L'}`;
    return `${qty >= 100 ? Math.round(qty / 5) * 5 : qty >= 10 ? Math.round(qty) : formatNumber(qty)} ${unit}`;
  }
  const many = qty > 1.05, n = formatNumber(qty);
  const p = (a: string, b: string) => `${n} ${many ? b : a}`;
  switch (unit) {
    case 'cs': return `${n} c. sopa`;
    case 'cc': return `${n} c. chá`;
    case 'chav': return p('chávena', 'chávenas');
    case 'dente': return p('dente', 'dentes');
    case 'ramo': return p('ramo', 'ramos');
    case 'lata': return p('lata', 'latas');
    case 'fatia': return p('fatia', 'fatias');
    case 'folha': return p('folha', 'folhas');
    default: return n;
  }
}

/** Texto editável e reversível: parseIngredient(ingredientText(i)) devolve o mesmo ingrediente. */
export function ingredientText(i: Ingredient): string {
  const note = i.note ? `, ${i.note}` : '';
  if (i.qty === null || i.unit === 'qb') return `${i.name} q.b.${i.note ? ` (${i.note})` : ''}`;
  if (i.unit === 'un') return `${formatNumber(i.qty)} ${i.name}${note}`;
  const q = i.unit === 'g' || i.unit === 'ml' ? `${Math.round(i.qty * 100) / 100} ${i.unit}`.replace('.', ',') : formatAmount(i.qty, i.unit).replace('c. ', i.qty > 1.05 ? 'colheres de ' : 'colher de ');
  return `${q} de ${i.name}${note}`;
}

export interface StepTimer { label: string; seconds: number }
/** Encontra tempos num passo: "10 minutos", "1 h 30 min", "20 a 25 min" (usa o menor: avisa cedo). */
export function findTimers(step: string): StepTimer[] {
  const out: StepTimer[] = [];
  const re = /(\d+(?:[.,]\d+)?|meia)\s*(?:(?:a|-|–|ou|to)\s*(\d+)\s*)?(horas?|hours?|hrs?|h|minutos?|minutes?|mins?|segundos?|seconds?|segs?|s)\b(?:\s*(?:e\s*)?(meia|\d+)(?:\s*(?:minutos?|min)\b)?)?/gi;
  for (const m of step.matchAll(re)) {
    const n = m[1].toLowerCase() === 'meia' ? .5 : parseFloat(m[1].replace(',', '.'));
    const u = m[3][0].toLowerCase();
    let sec = n * (u === 'h' ? 3600 : u === 'm' ? 60 : 1), label = m[0].trim();
    if (m[4]) {
      if (u === 'h' && (m[4].toLowerCase() === 'meia' || /min/i.test(m[0]) || /\d$/.test(label))) sec += (m[4].toLowerCase() === 'meia' ? 30 : +m[4]) * 60;
      else label = label.replace(/\s*(?:e\s*)?(meia|\d+)(\s*min\w*)?$/i, '');
    }
    if (sec >= 5 && sec <= 86400) out.push({ label, seconds: Math.round(sec) });
  }
  return out;
}
