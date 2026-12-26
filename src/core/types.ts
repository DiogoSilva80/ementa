export type Unit = 'g' | 'ml' | 'cs' | 'cc' | 'chav' | 'un' | 'dente' | 'ramo' | 'lata' | 'fatia' | 'folha' | 'qb';

export interface Ingredient {
  name: string;
  qty: number | null;
  unit: Unit;
  note?: string;
}

export interface Recipe {
  id: string;
  title: string;
  servings: number;
  minutes: number | null;
  ingredients: Ingredient[];
  steps: string[];
  books: string[];
  favourite?: boolean;
  /** endereço remoto, `foto:ficheiro.jpg` (guardada no aparelho) ou data: (browser) */
  image?: string;
  imageAi?: boolean;
  source?: { url?: string; site: string; author?: string };
  notes?: string;
  createdAt: number;
}

/** O que uma pessoa comeu num dia: doses por refeição planeada e o que comeu fora da ementa */
export interface DayLog { eaten: Record<string, number>; extras: { id: string; name: string; kcal: number }[] }

export interface Book { id: string; name: string }

export type Meal = 'pequeno-almoco' | 'almoco' | 'jantar';
export const MEALS: { id: Meal; label: string }[] = [
  { id: 'pequeno-almoco', label: 'Pequeno-almoço' },
  { id: 'almoco', label: 'Almoço' },
  { id: 'jantar', label: 'Jantar' },
];

export interface PlanEntry { recipeId: string; servings: number }
/** chave: `${AAAA-MM-DD}/${refeição}` */
export type Plan = Record<string, PlanEntry>;

export type Diet = 'tudo' | 'vegetariana' | 'vegana' | 'pescetariana';

export interface Prefs {
  people: number;
  meals: Meal[];
  diet: Diet;
  noGluten: boolean;
  noLactose: boolean;
  avoid: string[];
  maxMinutes: number | null;
  /** orçamento semanal em euros */
  budget: number | null;
  zone: string;
  showKcal: boolean;
  /** meta diária por pessoa, opcional */
  kcalGoal: number | null;
  serverUrl: string;
  serverCode: string;
}

/** zona -> ingrediente do catálogo -> € por kg, litro ou unidade */
export type PriceBook = Record<string, Record<string, { price: number; at: number }>>;
