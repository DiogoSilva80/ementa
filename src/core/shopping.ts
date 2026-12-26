import { AISLES, Aisle, Item, match, stem } from './catalog';
import { formatAmount } from './parse';
import type { Ingredient, Plan, PriceBook, Recipe, Unit } from './types';

/** quantidades por tipo: g, ml ou unidades contáveis */
export type Amounts = Partial<Record<Exclude<Unit, 'cs' | 'cc' | 'chav' | 'qb'>, number>>;
const ML: Partial<Record<Unit, number>> = { cs: 15, cc: 5, chav: 240 };

export function toAmounts(i: Ingredient, scale: number, it: Item | null): Amounts {
  if (i.qty === null || i.unit === 'qb') return {};
  const q = i.qty * scale;
  const ml = ML[i.unit] ? q * ML[i.unit]! : i.unit === 'ml' ? q : null;
  if (ml !== null) return it?.base === 'g' && it.d ? { g: ml * it.d } : { ml };
  if (i.unit === 'g') return it?.base === 'ml' ? { ml: q / (it.d ?? 1) } : { g: q };
  return { [i.unit]: q } as Amounts;
}

/** junta tudo em g (ou ml) quando há várias medidas e todas se convertem */
function unify(a: Amounts, it: Item | null): Amounts {
  const keys = Object.keys(a) as (keyof Amounts)[];
  if (keys.length < 2 || !it || it.base === 'un') return a;
  const b = baseTotal(a, it);
  return b === null ? a : { [it.base]: b };
}

/** total na base do catálogo (g, ml ou un), ou null se alguma medida não se converte */
export function baseTotal(a: Amounts, it: Item): number | null {
  let t = 0;
  for (const [k, v] of Object.entries(a)) {
    if (k === it.base) t += v;
    else if (it.w[k]) t += v * it.w[k];
    else return null;
  }
  return t;
}

export const unitPrice = (it: Item, zone: string, book: PriceBook) => book[zone]?.[it.id]?.price ?? it.price;

export function costOf(a: Amounts, it: Item | null, zone: string, book: PriceBook): number | null {
  if (!it) return null;
  const b = baseTotal(a, it);
  if (b === null) return null;
  return (it.base === 'un' ? b : b / 1000) * unitPrice(it, zone, book);
}

export function recipeCost(r: Recipe, servings: number, zone: string, book: PriceBook): number {
  return r.ingredients.reduce((t, i) => {
    const it = match(i.name);
    return t + (costOf(toAmounts(i, servings / r.servings, it), it, zone, book) ?? 0);
  }, 0);
}

export interface ListItem {
  key: string;
  label: string;
  aisle: Aisle;
  amounts: Amounts;
  /** parte da quantidade ficou "q.b." */
  toTaste: boolean;
  item: Item | null;
  cost: number | null;
  from: { slot: string; recipeId: string; title: string; text: string }[];
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function buildList(plan: Plan, slots: string[], get: (id: string) => Recipe | undefined, zone: string, book: PriceBook): ListItem[] {
  const map = new Map<string, ListItem & { names: Set<string> }>();
  for (const slot of slots) {
    const e = plan[slot], r = e && get(e.recipeId);
    if (!r) continue;
    const scale = e.servings / r.servings;
    for (const i of r.ingredients) {
      const it = match(i.name);
      if (it?.id === 'agua') continue;
      const key = it?.id ?? stem(i.name);
      let l = map.get(key);
      if (!l) map.set(key, l = { key, label: '', aisle: it?.aisle ?? 'Outros', amounts: {}, toTaste: false, item: it, cost: null, from: [], names: new Set() });
      const a = toAmounts(i, scale, it);
      if (!Object.keys(a).length) l.toTaste = true;
      for (const [k, v] of Object.entries(a)) l.amounts[k as keyof Amounts] = (l.amounts[k as keyof Amounts] ?? 0) + v;
      l.names.add(stem(i.name));
      if (!l.label) l.label = cap(i.name);
      l.from.push({ slot, recipeId: r.id, title: r.title, text: formatAmount(i.qty === null ? null : i.qty * scale, i.unit) });
    }
  }
  return [...map.values()].map(({ names, ...l }) => {
    const amounts = unify(l.amounts, l.item);
    return { ...l, amounts, label: names.size > 1 && l.item ? l.item.label : l.label, cost: Object.keys(amounts).length ? costOf(amounts, l.item, zone, book) : l.item ? 0 : null };
  }).sort((a, b) => AISLES.indexOf(a.aisle) - AISLES.indexOf(b.aisle) || a.label.localeCompare(b.label, 'pt'));
}

export function amountText(a: Amounts, toTaste = false): string {
  const parts = Object.entries(a).map(([k, v]) => {
    if (k === 'g' || k === 'ml') return formatAmount(v, k);
    const n = Math.max(1, Math.ceil(v - .05)); // não se compra meia cebola
    return k === 'un' ? `${n} un.` : formatAmount(n, k as Unit);
  });
  return parts.join(' + ') || (toTaste ? 'q.b.' : '');
}

/** verdade se o que foi riscado chega para o que é preciso agora */
export function covers(had: Amounts, need: Amounts): boolean {
  return Object.entries(need).every(([k, v]) => (had[k as keyof Amounts] ?? 0) >= v * .999);
}

export function listText(items: ListItem[], done: (i: ListItem) => boolean, extra: string[]): string {
  let out = '', aisle = '';
  for (const i of items) {
    if (done(i)) continue;
    if (i.aisle !== aisle) { aisle = i.aisle; out += `${out ? '\n' : ''}${aisle}\n`; }
    out += `- ${i.label}${amountText(i.amounts, i.toTaste) ? `: ${amountText(i.amounts, i.toTaste)}` : ''}\n`;
  }
  if (extra.length) out += `${out ? '\n' : ''}Extra\n${extra.map(e => `- ${e}`).join('\n')}\n`;
  return out.trim();
}
