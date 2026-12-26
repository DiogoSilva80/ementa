import { Item, match } from './catalog';
import { baseTotal, toAmounts } from './shopping';
import type { Recipe } from './types';

/**
 * Por 100 g: [kcal, proteína, hidratos, gordura].
 * Fonte: USDA FoodData Central, SR Legacy (domínio público), via tempo-food-db de TempoLife (CC-BY-4.0).
 * O comentário diz que alimento da tabela foi usado; os mais próximos servem quando não há igual.
 */
export const PER100: Record<string, [number, number, number, number]> = {
  'cebola': [40, 1.1, 9.3, 0.1], // Onions, raw
  'cebolinho': [30, 3.3, 4.4, 0.7], // Chives, raw
  'alho': [149, 6.4, 33.1, 0.5], // Garlic, raw
  'alho-frances': [61, 1.5, 14.2, 0.3], // Leeks, (bulb and lower leaf-portion), raw
  'tomate': [18, 0.9, 3.9, 0.2], // Tomatoes, red, ripe, raw
  'tomate-cereja': [18, 0.9, 3.9, 0.2], // Tomatoes, red, ripe, raw
  'tomate-pelado': [32, 1.6, 7.3, 0.3], // Tomatoes, crushed, canned
  'concentrado-de-tomate': [82, 4.3, 18.9, 0.5], // Tomato products, canned, paste, without salt added
  'batata': [77, 2.1, 17.5, 0.1], // Potatoes, flesh and skin, raw
  'batata-doce': [86, 1.6, 20.1, 0.1], // Sweet potato, raw, unprepared
  'cenoura': [41, 0.9, 9.6, 0.2], // Carrots, raw
  'curgete': [17, 1.2, 3.1, 0.3], // Squash, summer, zucchini, raw
  'beringela': [25, 1, 5.9, 0.2], // Eggplant, raw
  'pimento-vermelho': [26, 1, 6, 0.3], // Peppers, sweet, red, raw
  'abobora': [26, 1, 6.5, 0.1], // Pumpkin, raw
  'brocolos': [34, 2.8, 6.6, 0.4], // Broccoli, raw
  'couve-flor': [25, 1.9, 5, 0.3], // Cauliflower, raw
  'couve': [25, 1.3, 5.8, 0.1], // Cabbage, raw
  'espinafres': [23, 2.9, 3.6, 0.4], // Spinach, raw
  'alface': [15, 1.4, 2.9, 0.2], // Lettuce, green leaf, raw
  'rucula': [25, 2.6, 3.7, 0.7], // Arugula, raw
  'pepino': [15, 0.7, 3.6, 0.1], // Cucumber, with peel, raw
  'cogumelos': [22, 3.1, 3.3, 0.3], // Mushrooms, white, raw
  'abacate': [160, 2, 8.5, 14.7], // Avocados, raw
  'milho': [64, 2.2, 13, 1.4], // Corn, sweet, yellow, canned, drained solids
  'ervilhas': [77, 5.2, 13.6, 0.4], // Peas, green, frozen, unprepared
  'feijao-verde': [31, 1.8, 7, 0.2], // Beans, snap, green, raw
  'gengibre': [80, 1.8, 17.8, 0.8], // Ginger root, raw
  'limao': [22, 0.4, 6.9, 0.2], // Lemon juice, raw
  'lima': [25, 0.4, 8.4, 0.1], // Lime juice, raw
  'laranja': [47, 0.9, 11.8, 0.1], // Oranges, raw
  'maca': [52, 0.3, 13.8, 0.2], // Apples, raw, with skin
  'banana': [89, 1.1, 22.8, 0.3], // Bananas, raw
  'frutos-vermelhos': [52, 1.2, 11.9, 0.7], // Raspberries, raw
  'salsa': [36, 3, 6.3, 0.8], // Parsley, fresh
  'coentros': [23, 2.1, 3.7, 0.5], // Coriander (cilantro) leaves, raw
  'manjericao': [23, 3.2, 2.7, 0.6], // Basil, fresh
  'hortela': [44, 3.3, 8.4, 0.7], // Spearmint, fresh
  'peito-de-frango': [114, 23.3, 0, 2.3], // Turkey, retail parts, breast, meat only, raw
  'frango': [221, 16.5, 0.3, 16.6], // Chicken, thigh, meat and skin, raw
  'peru': [114, 23.3, 0, 2.3], // Turkey, retail parts, breast, meat only, raw
  'carne-picada': [215, 18.6, 0, 15], // Beef, ground, 85% lean meat / 15% fat, raw
  'carne-de-vaca': [127, 22.3, 0, 3.5], // Beef, top sirloin, steak, raw
  'porco': [198, 19.7, 0, 12.6], // Pork, fresh, loin, whole, raw
  'chourico': [296, 13.6, 3.8, 25.1], // Sausage, pork, chorizo, link or ground, raw
  'bacon': [393, 13.7, 0, 37.1], // Pork, cured, bacon, unprepared
  'fiambre': [107, 16.9, 0.7, 4], // Ham, sliced, pre-packaged, deli meat (96%fat free, water added)
  'salsicha': [290, 13.9, 3, 24.3], // Sausage, Italian, pork, mild, raw
  'bacalhau': [82, 17.8, 0, 0.7], // Fish, cod, Atlantic, raw
  'salmao': [208, 20.4, 0, 13.4], // Fish, salmon, Atlantic, farmed, raw
  'pescada': [90, 18.3, 0, 1.3], // Fish, whiting, mixed species, raw
  'atum': [86, 19.4, 0, 1], // Fish, tuna, light, canned in water, drained solids
  'sardinha': [208, 24.6, 0, 11.5], // Fish, sardine, Atlantic, canned in oil, drained solids with bone
  'camarao': [85, 20.1, 0, 0.5], // Crustaceans, shrimp, raw
  'ovos': [143, 12.6, 0.7, 9.5], // Egg, whole, raw, fresh
  'leite': [61, 3.2, 4.8, 3.3], // Milk, whole, 3.25% milkfat, with added vitamin D
  'bebida-vegetal': [33, 2.9, 1.7, 1.6], // Soymilk (all flavors), unsweetened, with added calcium, vitamins A and D
  'leite-de-coco': [197, 2, 2.8, 21.3], // Nuts, coconut milk, canned (liquid expressed from grated meat and water)
  'natas': [292, 2.2, 3, 30.9], // Cream, fluid, light whipping
  'iogurte-natural': [61, 3.5, 4.7, 3.3], // Yogurt, plain, whole milk
  'manteiga': [717, 0.9, 0.1, 81.1], // Butter, salted
  'queijo-mozarela': [299, 22.2, 2.4, 22.1], // Cheese, mozzarella, whole milk
  'queijo-parmesao': [392, 35.8, 3.2, 25], // Cheese, parmesan, hard
  'queijo-feta': [265, 14.2, 3.9, 21.5], // Cheese, feta
  'queijo': [357, 25, 1.4, 28.6], // Cheese, edam
  'queijo-creme': [350, 6.2, 5.5, 34.4], // Cheese, cream
  'tofu': [78, 9, 2.9, 4.2], // Tofu, firm, prepared with calcium sulfate and magnesium chloride (nigari)
  'massa': [371, 13, 74.7, 1.5], // Pasta, dry
  'cuscuz': [376, 12.8, 77.4, 0.6], // Couscous, dry
  'arroz': [374, 7.5, 80.9, 1], // Rice, white, long-grain, parboiled, dry
  'quinoa': [368, 14.1, 64.2, 6.1], // Quinoa, uncooked
  'farinha': [364, 10.3, 76.3, 1], // Wheat flour, white, all-purpose
  'fermento': [53, 0, 27.7, 0], // Leavening agents, baking powder, double-acting, sodium aluminum sulfate
  'aveia': [389, 16.9, 66.3, 6.9], // Oats
  'acucar': [387, 0, 100, 0], // Sugars, granulated
  'mel': [304, 0.3, 82.4, 0], // Honey
  'chocolate': [579, 6.1, 52.4, 38.3], // Chocolate, dark, 60-69% cacao solids
  'grao-de-bico': [139, 7.1, 22.5, 2.8], // Chickpeas (garbanzo beans, bengal gram), mature seeds, canned, drained solids
  'feijao': [114, 7, 20.2, 0.9], // Beans, pinto, canned, drained solids
  'lentilhas': [352, 24.6, 63.4, 1.1], // Lentils, raw
  'pao': [272, 10.8, 51.9, 2.4], // Bread, french or vienna
  'pao-ralado': [395, 13.4, 72, 5.3], // Bread, crumbs, dry, grated, plain
  'tortilhas-de-trigo': [306, 8.2, 49.4, 8], // Tortillas, ready-to-bake or -fry, flour, refrigerated
  'azeitonas': [116, 0.8, 6, 10.9], // Olives, ripe, canned (small-extra large)
  'amendoim': [598, 22.2, 22.3, 51.4], // Peanut butter, smooth style, without salt
  'nozes': [579, 21.2, 21.6, 49.9], // Nuts, almonds
  'sesamo': [573, 17.7, 23.5, 49.7], // Seeds, sesame seeds, whole, dried
  'azeite': [884, 0, 0, 100], // Oil, olive, salad or cooking
  'oleo': [884, 0, 0, 100], // Oil, soybean, salad or cooking
  'oleo-de-sesamo': [884, 0, 0, 100], // Oil, sesame, salad or cooking
  'vinagre': [21, 0, 0.9, 0], // Vinegar, cider
  'vinagre-balsamico': [88, 0.5, 17, 0], // Vinegar, balsamic
  'molho-de-soja': [53, 8.1, 4.9, 0.6], // Soy sauce made from soy and wheat (shoyu)
  'mostarda': [60, 3.7, 5.8, 3.3], // Mustard, prepared, yellow
  'vinho-branco': [82, 0.1, 2.6, 0], // Alcoholic beverage, wine, table, white
  'vinho-tinto': [85, 0.1, 2.6, 0], // Alcoholic beverage, wine, table, red
  'caldo': [6, 0.6, 0.4, 0.2], // Soup, chicken broth, ready-to-serve
  'caril': [325, 14.3, 55.8, 14], // Spices, curry powder
  'acafrao': [312, 9.7, 67.1, 3.3], // Spices, turmeric, ground
  'cominhos': [375, 17.8, 44.2, 22.3], // Spices, cumin seed
  'pimentao-doce': [282, 14.1, 54, 12.9], // Spices, paprika
  'oregaos': [265, 9, 68.9, 4.3], // Spices, oregano, dried
  'louro': [313, 7.6, 75, 8.4], // Spices, bay leaf
  'canela': [247, 4, 80.6, 1.2], // Spices, cinnamon, ground
  'malagueta': [40, 1.9, 8.8, 0.4], // Peppers, hot chili, red, raw
  'pimenta-preta': [251, 10.4, 64, 3.3], // Spices, pepper, black
  'bolachas': [406, 7.1, 70.5, 10.6], // Cookies, Marie biscuit
  'pinhoes': [673, 13.7, 13.1, 68.4], // Nuts, pine nuts, dried
};

/** parte que se come: sem osso, casca ou caroço */
const EDIBLE: Record<string, number> = { frango: .7, abacate: .74, banana: .64, laranja: .73, limao: .45, lima: .45, maca: .9, cebola: .9, brocolos: .8, couve: .8, abobora: .85, 'couve-flor': .7, salsa: .6, coentros: .6, hortela: .6, manjericao: .6, sardinha: .7 };
/** peso líquido de uma lata de leguminosas ou atum, já escorrida */
const DRAINED: Record<string, number> = { 'grao-de-bico': .6, feijao: .6, atum: .7 };
const OIL = new Set(['azeite', 'oleo', 'oleo-de-sesamo']);
/** acima disto por dose é fritura: a maior parte do óleo fica na frigideira */
const FRY_ML = 30, ABSORBED_ML = 12;

export interface Nutrition { kcal: number; protein: number; carbs: number; fat: number; missing: string[] }

function grams(i: Recipe['ingredients'][number], it: Item, perDose: number): number | null {
  const b = baseTotal(toAmounts(i, perDose, it), it);
  if (b === null) return null;
  let g = it.base === 'un' ? b * 50 : b; // o único contado à unidade com tabela é o ovo (50 g sem casca)
  if (i.unit === 'lata') g *= DRAINED[it.id] ?? 1;
  return g * (EDIBLE[it.id] ?? 1);
}

const memo = new WeakMap<Recipe, Nutrition>();
/** Valores aproximados por dose. O que não se conhece fica em `missing`, nunca conta como zero sem aviso. */
export function nutrition(r: Recipe): Nutrition {
  const hit = memo.get(r);
  if (hit) return hit;
  const t = { kcal: 0, protein: 0, carbs: 0, fat: 0, missing: [] as string[] };
  const add = (id: string, g: number) => { const [k, p, c, f] = PER100[id]; t.kcal += k * g / 100; t.protein += p * g / 100; t.carbs += c * g / 100; t.fat += f * g / 100; };
  const oil: Record<string, number> = {};
  for (const i of r.ingredients) {
    if (i.qty === null || i.unit === 'qb') continue;
    const it = match(i.name);
    if (it && (it.id === 'sal' || it.id === 'agua')) continue;
    if (it?.id === 'tortilhas-de-trigo') { const n = toAmounts(i, 1 / r.servings, it).un; if (n) { add(it.id, n * 40); continue; } }
    const g = it && PER100[it.id] ? grams(i, it, 1 / r.servings) : null;
    if (g === null) t.missing.push(i.name);
    else if (OIL.has(it!.id)) oil[it!.id] = (oil[it!.id] ?? 0) + g;
    else add(it!.id, g);
  }
  const total = Object.values(oil).reduce((a, b) => a + b, 0), keep = total > FRY_ML ? ABSORBED_ML / total : 1;
  for (const [id, ml] of Object.entries(oil)) add(id, ml * keep * .92);
  memo.set(r, t);
  return t;
}
export const kcalText = (n: number) => `${Math.round(n / 10) * 10} kcal`;
