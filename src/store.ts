import AsyncStorage from '@react-native-async-storage/async-storage';
import { useMemo } from 'react';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { addDays, monday, weekSlots } from './core/plan';
import { Amounts, buildList } from './core/shopping';
import { DEFAULT_BOOKS, STARTERS, SUGGESTIONS } from './core/suggestions';
import { nutrition } from './core/nutrition';
import { deletePhoto } from './platform/photos';
import type { Book, DayLog, Plan, PlanEntry, Prefs, PriceBook, Recipe } from './core/types';

export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const SUG = new Map(SUGGESTIONS.map(r => [r.id, r]));

export interface Extra { id: string; name: string; done: boolean }
interface State {
  recipes: Recipe[];
  books: Book[];
  plan: Plan;
  /** semana -> ingrediente -> quantidade que existia quando foi riscado */
  checked: Record<string, Record<string, Amounts>>;
  /** semana -> ingredientes que já há em casa */
  have: Record<string, Record<string, true>>;
  extras: Extra[];
  prices: PriceBook;
  prefs: Prefs;
  diary: Record<string, DayLog>;
  week: string;
  setPrefs(p: Partial<Prefs>): void;
  setWeek(n: number): void;
  goToday(): void;
  saveRecipe(r: Recipe): void;
  deleteRecipe(id: string): void;
  toggleFav(id: string): void;
  addBook(name: string): string;
  renameBook(id: string, name: string): void;
  deleteBook(id: string): void;
  setSlot(slot: string, e: PlanEntry | null): void;
  mergePlan(p: Plan): void;
  moveSlot(a: string, b: string): void;
  clearWeek(): void;
  toggleItem(key: string, amounts: Amounts): void;
  toggleHave(key: string): void;
  addExtra(name: string): void;
  toggleExtra(id: string): void;
  removeExtra(id: string): void;
  clearDone(): void;
  setPrice(id: string, price: number | null): void;
  setEaten(slot: string, portions: number | null): void;
  addFood(day: string, name: string, kcal: number): void;
  removeFood(day: string, id: string): void;
}

export const DEFAULT_PREFS: Prefs = { people: 2, meals: ['almoco', 'jantar'], diet: 'tudo', noGluten: false, noLactose: false, avoid: [], maxMinutes: null, budget: 70, zone: 'A minha zona', showKcal: true, kcalGoal: null, serverUrl: '', serverCode: '' };

const NO_LOG: DayLog = { eaten: {}, extras: [] };
const omit = <T,>(o: Record<string, T>, k: string) => { const { [k]: _, ...r } = o; return r; };
const flip = <T,>(o: Record<string, T> | undefined, k: string, v: T) => (o && k in o ? omit(o, k) : { ...o, [k]: v });

// O armazenamento pode falhar (browser privado, disco cheio): a app continua a funcionar em memória.
const storage = createJSONStorage(() => ({
  getItem: async (k: string) => { try { return await AsyncStorage.getItem(k); } catch { return null; } },
  setItem: async (k: string, v: string) => { try { await AsyncStorage.setItem(k, v); } catch {} },
  removeItem: async (k: string) => { try { await AsyncStorage.removeItem(k); } catch {} },
}));

export const useStore = create<State>()(persist((set, get) => ({
  recipes: STARTERS.map((id, i) => ({ ...SUG.get(id)!, createdAt: i })),
  books: DEFAULT_BOOKS,
  plan: {}, checked: {}, have: {}, extras: [], prices: {}, prefs: DEFAULT_PREFS, diary: {}, week: monday(new Date()),

  setPrefs: p => set(s => ({ prefs: { ...s.prefs, ...p } })),
  setWeek: n => set(s => ({ week: addDays(s.week, 7 * n) })),
  goToday: () => set({ week: monday(new Date()) }),

  saveRecipe: r => { const old = get().recipes.find(x => x.id === r.id); if (old?.image && old.image !== r.image) deletePhoto(old.image); set(s => ({ recipes: s.recipes.some(x => x.id === r.id) ? s.recipes.map(x => (x.id === r.id ? r : x)) : [r, ...s.recipes] })); },
  deleteRecipe: id => { deletePhoto(get().recipes.find(r => r.id === id)?.image); set(s => ({
    recipes: s.recipes.filter(r => r.id !== id),
    plan: SUG.has(id) ? s.plan : Object.fromEntries(Object.entries(s.plan).filter(([, e]) => e.recipeId !== id)),
  })); },
  toggleFav: id => set(s => ({ recipes: s.recipes.map(r => (r.id === id ? { ...r, favourite: !r.favourite } : r)) })),
  addBook: name => { const id = uid(); set(s => ({ books: [...s.books, { id, name }] })); return id; },
  renameBook: (id, name) => set(s => ({ books: s.books.map(b => (b.id === id ? { ...b, name } : b)) })),
  deleteBook: id => set(s => ({ books: s.books.filter(b => b.id !== id), recipes: s.recipes.map(r => ({ ...r, books: r.books.filter(b => b !== id) })) })),

  setSlot: (slot, e) => set(s => ({ plan: e ? { ...s.plan, [slot]: e } : omit(s.plan, slot) })),
  mergePlan: p => set(s => ({ plan: { ...s.plan, ...p } })),
  moveSlot: (a, b) => set(s => {
    const p = { ...s.plan }, x = p[a], y = p[b];
    if (y) p[a] = y; else delete p[a];
    if (x) p[b] = x;
    return { plan: p };
  }),
  clearWeek: () => set(s => { const e = addDays(s.week, 7); return { plan: Object.fromEntries(Object.entries(s.plan).filter(([k]) => k < s.week || k.slice(0, 10) >= e)) }; }),

  toggleItem: (key, a) => set(s => ({ checked: { ...s.checked, [s.week]: flip(s.checked[s.week], key, a) } })),
  toggleHave: key => set(s => ({ have: { ...s.have, [s.week]: flip(s.have[s.week], key, true as const) } })),
  addExtra: name => set(s => ({ extras: [...s.extras, { id: uid(), name, done: false }] })),
  toggleExtra: id => set(s => ({ extras: s.extras.map(e => (e.id === id ? { ...e, done: !e.done } : e)) })),
  removeExtra: id => set(s => ({ extras: s.extras.filter(e => e.id !== id) })),
  clearDone: () => set(s => ({ extras: s.extras.filter(e => !e.done), checked: omit(s.checked, s.week) })),
  setPrice: (id, price) => set(s => {
    const z = s.prefs.zone, cur = s.prices[z] ?? {};
    return { prices: { ...s.prices, [z]: price === null ? omit(cur, id) : { ...cur, [id]: { price, at: Date.now() } } } };
  }),
  setEaten: (slot, n) => set(s => { const day = slot.slice(0, 10), d = s.diary[day] ?? NO_LOG; return { diary: { ...s.diary, [day]: { ...d, eaten: n === null ? omit(d.eaten, slot) : { ...d.eaten, [slot]: n } } } }; }),
  addFood: (day, name, kcal) => set(s => { const d = s.diary[day] ?? NO_LOG; return { diary: { ...s.diary, [day]: { ...d, extras: [...d.extras, { id: uid(), name, kcal }] } } }; }),
  removeFood: (day, id) => set(s => { const d = s.diary[day] ?? NO_LOG; return { diary: { ...s.diary, [day]: { ...d, extras: d.extras.filter(e => e.id !== id) } } }; }),
}), {
  name: 'ementa', version: 1, storage,
  // quem já tinha a app recebe as preferências novas sem perder as suas
  merge: (saved: any, now) => ({ ...now, ...saved, prefs: { ...now.prefs, ...saved?.prefs } }),
  partialize: ({ recipes, books, plan, checked, have, extras, prices, prefs, diary }) => ({ recipes, books, plan, checked, have, extras, prices, prefs, diary }) as State,
}));

export const findRecipe = (recipes: Recipe[], id: string) => recipes.find(r => r.id === id) ?? SUG.get(id);
export function useRecipe(id: string) { const rs = useStore(s => s.recipes); return findRecipe(rs, id); }

/** Refeições a mostrar: as das preferências mais as que já tenham prato nesta semana. */
export function useWeek() {
  const { week, plan, prefs, recipes, prices } = useStore();
  return useMemo(() => {
    const all = weekSlots(week, ['pequeno-almoco', 'almoco', 'jantar']);
    const slots = all.filter(s => prefs.meals.includes(s.split('/')[1] as any) || plan[s]);
    const get = (id: string) => findRecipe(recipes, id);
    const list = buildList(plan, slots, get, prefs.zone, prices);
    return { slots, list, get, total: list.reduce((t, i) => t + (i.cost ?? 0), 0) };
  }, [week, plan, prefs, recipes, prices]);
}

/** Calorias de um dia, por pessoa: planeadas na ementa (uma dose por refeição) e já comidas. */
export function dayKcal(day: string, slots: string[], plan: Plan, get: (id: string) => Recipe | undefined, log?: DayLog) {
  const meals = slots.filter(s => s.startsWith(day)).flatMap(slot => { const r = plan[slot] && get(plan[slot].recipeId); return r ? [{ slot, recipe: r, kcal: nutrition(r).kcal, missing: nutrition(r).missing, portions: log?.eaten[slot] ?? null }] : []; });
  const extra = log?.extras.reduce((t, e) => t + e.kcal, 0) ?? 0;
  return { meals, extra, planned: meals.reduce((t, m) => t + m.kcal, 0), eaten: meals.reduce((t, m) => t + m.kcal * (m.portions ?? 0), 0) + extra };
}
