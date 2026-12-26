import { match, stem } from './catalog';
import { recipeCost } from './shopping';
import type { Meal, Plan, Prefs, PriceBook, Recipe } from './types';

export const pad = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromIso = (s: string) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (s: string, n: number) => { const d = fromIso(s); d.setDate(d.getDate() + n); return iso(d); };
/** segunda-feira da semana de d */
export const monday = (d: Date) => addDays(iso(d), -((d.getDay() + 6) % 7));
export const weekDays = (start: string) => Array.from({ length: 7 }, (_, i) => addDays(start, i));
export const slotKey = (day: string, meal: Meal) => `${day}/${meal}`;
export const weekSlots = (start: string, meals: Meal[]) => weekDays(start).flatMap(d => meals.map(m => slotKey(d, m)));

export function flagsOf(r: Recipe): Set<string> {
  const f = new Set<string>();
  for (const i of r.ingredients) for (const c of match(i.name)?.flags ?? '') f.add(c);
  return f;
}

export function fits(r: Recipe, p: Prefs): boolean {
  const f = flagsOf(r);
  if (p.diet !== 'tudo' && f.has('c')) return false;
  if ((p.diet === 'vegetariana' || p.diet === 'vegana') && f.has('p')) return false;
  if (p.diet === 'vegana' && (f.has('l') || f.has('o') || f.has('a'))) return false;
  if (p.noGluten && f.has('g')) return false;
  if (p.noLactose && f.has('l')) return false;
  if (p.maxMinutes && r.minutes && r.minutes > p.maxMinutes) return false;
  const avoid = p.avoid.map(stem).filter(Boolean);
  return !r.ingredients.some(i => {
    const n = ` ${stem(i.name)} `, id = match(i.name)?.id;
    return avoid.some(a => n.includes(` ${a} `) || (id && match(a)?.id === id));
  });
}

export const isBreakfast = (r: Recipe) => r.books.includes('pequenos-almocos');
export const suits = (r: Recipe, meal: string) => (meal === 'pequeno-almoco') === isBreakfast(r);

const main = (r: Recipe) => {
  for (const i of r.ingredients) { const it = match(i.name); if (it && /[cp]/.test(it.flags)) return it.id; }
  return null;
};

export interface GenOptions {
  slots: string[];
  /** refeições já escolhidas, que não mudam */
  keep: Plan;
  pool: Recipe[];
  saved: Set<string>;
  prefs: Prefs;
  book: PriceBook;
  rand?: () => number;
}

/** Preenche as refeições vazias: evita repetições, varia a proteína, reaproveita ingredientes e respeita o orçamento. */
export function generate({ slots, keep, pool, saved, prefs, book, rand = Math.random }: GenOptions): { plan: Plan; total: number; overBudget: boolean } {
  const byId = new Map(pool.map(r => [r.id, r]));
  const ok = pool.filter(r => fits(r, prefs));
  const cost = new Map(ok.map(r => [r.id, recipeCost(r, prefs.people, prefs.zone, book)]));
  const plan: Plan = {};
  for (const s of slots) if (keep[s]) plan[s] = keep[s];
  const free = slots.filter(s => !plan[s]);
  const uses = (id: string) => Object.values(plan).filter(e => e.recipeId === id).length;
  const keysOf = (r: Recipe) => new Set(r.ingredients.map(i => match(i.name)).filter(i => i && i.aisle !== 'Temperos').map(i => i!.id));
  const share = prefs.budget ? prefs.budget / slots.length : null;

  for (const s of free) {
    const meal = s.split('/')[1], at = slots.indexOf(s);
    const near = [slots[at - 1], slots[at - 2], slots[at + 1]].map(k => k && plan[k] && byId.get(plan[k].recipeId)).filter(Boolean) as Recipe[];
    const nearMain = new Set(near.map(main).filter(Boolean));
    const have = new Set(Object.values(plan).flatMap(e => { const r = byId.get(e.recipeId); return r ? [...keysOf(r)] : []; }));
    let best: Recipe | null = null, top = -Infinity;
    for (const r of ok) {
      if (!suits(r, meal)) continue;
      const m = main(r);
      const ks = [...keysOf(r)];
      let v = rand() * 2 - uses(r.id) * 8;
      if (m && nearMain.has(m)) v -= 3;
      if (saved.has(r.id)) v += .8;
      if (r.favourite) v += 1;
      v += (ks.filter(k => have.has(k)).length / Math.max(1, ks.length)) * 1.5;
      if (share) v -= Math.max(0, cost.get(r.id)! / share - 1) * 1.5;
      if (v > top) { top = v; best = r; }
    }
    if (best) plan[s] = { recipeId: best.id, servings: prefs.people };
  }

  const total = () => Object.entries(plan).reduce((t, [, e]) => { const r = byId.get(e.recipeId); return t + (r ? recipeCost(r, e.servings, prefs.zone, book) : 0); }, 0);
  // Se passa do orçamento, troca o prato mais caro por um mais barato, enquanto der.
  if (prefs.budget) for (let i = 0; i < 60 && total() > prefs.budget; i++) {
    let swap: { s: string; r: Recipe; gain: number } | null = null;
    for (const s of free) if (plan[s]) for (const r of ok) {
      if (!suits(r, s.split('/')[1]) || r.id === plan[s].recipeId) continue;
      const max = Math.ceil(free.length / Math.max(1, ok.length)) + 1;
      if (uses(r.id) >= max) continue;
      const gain = cost.get(plan[s].recipeId)! - cost.get(r.id)! - uses(r.id) * .4;
      if (gain > .05 && (!swap || gain > swap.gain)) swap = { s, r, gain };
    }
    if (!swap) break;
    plan[swap.s] = { recipeId: swap.r.id, servings: prefs.people };
  }
  const t = total();
  return { plan, total: t, overBudget: !!prefs.budget && t > prefs.budget };
}
