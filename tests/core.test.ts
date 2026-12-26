import { describe, expect, it } from 'vitest';
import { match } from '../src/core/catalog';
import { findTimers, formatAmount, ingredientText, parseIngredient } from '../src/core/parse';
import { fromHtml, fromText, fromUrl, isoMinutes, complete } from '../src/core/extract';
import { amountText, buildList, covers, recipeCost } from '../src/core/shopping';
import { fits, generate, monday, weekSlots } from '../src/core/plan';
import { SUGGESTIONS } from '../src/core/suggestions';
import { nutrition, PER100 } from '../src/core/nutrition';
import { dish } from '../src/core/dish';
import { CATALOG } from '../src/core/catalog';
import type { Prefs, Recipe } from '../src/core/types';

const P = (s: string) => { const { name, qty, unit } = parseIngredient(s); return [qty, unit, name]; };
const prefs: Prefs = { people: 2, meals: ['jantar'], diet: 'tudo', noGluten: false, noLactose: false, avoid: [], maxMinutes: null, budget: null, zone: 'x', showKcal: true, kcalGoal: null, serverUrl: '', serverCode: '' };
const R = (id: string, servings: number, ing: string[]): Recipe => ({ id, title: id, servings, minutes: 10, ingredients: ing.map(parseIngredient), steps: ['x'], books: [], createdAt: 0 });

describe('ingredientes', () => {
  it.each([
    ['200 g de massa', 200, 'g', 'massa'], ['400g de grão', 400, 'g', 'grão'], ['1,5 kg de batatas', 1500, 'g', 'batatas'],
    ['2 cebolas médias, picadas', 2, 'un', 'cebolas'], ['1/2 chávena de azeite', .5, 'chav', 'azeite'], ['1 1/2 chávenas de farinha', 1.5, 'chav', 'farinha'],
    ['1½ c. de sopa de mel', 1.5, 'cs', 'mel'], ['2 colheres de sopa de azeite', 2, 'cs', 'azeite'], ['1 colher (chá) de sal', 1, 'cc', 'sal'], ['1 c. chá de canela', 1, 'cc', 'canela'],
    ['sal q.b.', null, 'qb', 'sal'], ['Pimenta a gosto', null, 'qb', 'Pimenta'], ['3 dentes de alho', 3, 'dente', 'alho'], ['1 lata (400 g) de feijão', 400, 'g', 'feijão'],
    ['2 latas de 400 g de tomate pelado', 800, 'g', 'tomate pelado'], ['1 lata de leite de coco', 1, 'lata', 'leite de coco'], ['uma cebola', 1, 'un', 'cebola'], ['meia couve', .5, 'un', 'couve'],
    ['2 cups flour', 2, 'chav', 'flour'], ['2 tbsp olive oil', 2, 'cs', 'olive oil'], ['1 lb ground beef', 453.6, 'g', 'ground beef'], ['3 cloves garlic, minced', 3, 'dente', 'garlic'],
    ['• 2 ovos', 2, 'un', 'ovos'], ['2-3 cenouras', 3, 'un', 'cenouras'], ['1 l de leite', 1000, 'ml', 'leite'], ['2 laranjas', 2, 'un', 'laranjas'], ['3 limas', 3, 'un', 'limas'], ['500 g de carne picada', 500, 'g', 'carne picada'],
    ['4 lombos de salmão', 4, 'un', 'lombos de salmão'], ['2 maçãs', 2, 'un', 'maçãs'], ['1 molho de coentros', 1, 'ramo', 'coentros'], ['1 colher de chá de chá verde', 1, 'cc', 'chá verde'],
    ['12 camarões grandes', 12, 'un', 'camarões'], ['1 ramo de salsa', 1, 'ramo', 'salsa'], ['200 ml de natas', 200, 'ml', 'natas'], ['1 egg', 1, 'un', 'egg'],
  ])('%s', (s, q, u, n) => expect(P(s as string)).toEqual([q, u, n]));

  it('reconhece no catálogo', () => {
    const m = (s: string) => match(s)?.label;
    expect([m('tomates'), m('camarões'), m('limões'), m('peitos de frango'), m('manteiga de amendoim'), m('vinagre de arroz'), m('molho de soja'), m('leite de coco'), m('pimentão-doce'), m('nozes'), m('grão'), m('feijão-verde')])
      .toEqual(['Tomate', 'Camarão', 'Limão', 'Peito de frango', 'Amendoim', 'Vinagre', 'Molho de soja', 'Leite de coco', 'Pimentão-doce', 'Nozes', 'Grão-de-bico', 'Feijão-verde']);
    expect(m('bolachas de água e sal')).toBe('Bolachas');
    expect(m('unicórnio')).toBeUndefined();
  });
  it('todas as sugestões têm ingredientes reconhecidos e preço', () => {
    for (const r of SUGGESTIONS) {
      expect(r.steps.length, r.title).toBeGreaterThan(2);
      for (const i of r.ingredients) expect(match(i.name), `${r.title}: ${i.name}`).toBeTruthy();
      const c = recipeCost(r, 1, 'x', {});
      expect(c, `${r.title} ${c}`).toBeGreaterThan(.3); expect(c, `${r.title} ${c}`).toBeLessThan(6);
    }
  });
  it('o texto editável volta a dar o mesmo ingrediente', () => {
    for (const r of SUGGESTIONS) for (const i of r.ingredients) expect(parseIngredient(ingredientText(i))).toEqual(i);
  });
  it('formata', () => {
    expect(ingredientText(parseIngredient('2 colheres de sopa de azeite'))).toBe('2 colheres de sopa de azeite'); expect(ingredientText(parseIngredient('1 c. chá de sal'))).toBe('1 colher de chá de sal');
    expect(formatAmount(1500, 'g')).toBe('1,5 kg'); expect(formatAmount(.5, 'un')).toBe('½'); expect(formatAmount(1.5, 'cs')).toBe('1½ c. sopa'); expect(formatAmount(2, 'dente')).toBe('2 dentes'); expect(formatAmount(.99, 'un')).toBe('1');
  });
});

describe('temporizadores', () => {
  it.each([['Assa 45 minutos', [2700]], ['20 a 25 min no forno', [1200]], ['coze 1 h 30 min', [5400]], ['1 hora e meia', [5400]], ['meia hora', [1800]], ['30 segundos', [30]], ['Forno a 200 °C com 4 ovos', []], ['mexe 1 minuto e junta 2 ovos', [60]], ['3 minutos de cada lado, depois 5 minutos', [180, 300]]])('%s', (s, t) =>
    expect(findTimers(s as string).map(x => x.seconds)).toEqual(t));
});

describe('importar', () => {
  const ld = { '@context': 'https://schema.org', '@graph': [{ '@type': 'WebPage' }, { '@type': ['Recipe'], name: 'Sopa &amp; p&atilde;o', recipeYield: ['4', '4 doses'], totalTime: 'PT1H5M', image: [{ url: 'https://x/i.jpg' }], recipeIngredient: ['500 g de abóbora', 'sal q.b.'], recipeInstructions: [{ '@type': 'HowToSection', itemListElement: [{ '@type': 'HowToStep', text: '<p>Coze 20 minutos.</p>' }, { '@type': 'HowToStep', text: 'Tritura.' }] }] }] };
  it('site com schema.org', () => {
    const d = fromHtml(`<html><script type="application/ld+json">${JSON.stringify(ld)}</script></html>`, 'https://www.receitas.pt/x')!;
    expect(d).toMatchObject({ title: 'Sopa & pão', servings: 4, minutes: 65, image: 'https://x/i.jpg', steps: ['Coze 20 minutos.', 'Tritura.'], source: { site: 'receitas.pt' } });
    expect(d.ingredients).toHaveLength(2);
  });
  it('legenda com linhas', () => {
    const d = fromText('Massa cremosa 🍝\nServe 2\n\nIngredientes:\n- 200 g de massa\n- 100 ml de natas\nsal q.b.\n\nPreparação:\n1. Coze a massa 10 minutos.\n2. Junta as natas.\n#receita #massa');
    expect(d).toMatchObject({ title: 'Massa cremosa', servings: 2, steps: ['Coze a massa 10 minutos.', 'Junta as natas.'] });
    expect(d.ingredients.map(i => i.name)).toEqual(['massa', 'natas', 'sal']);
  });
  it('legenda numa só linha, como no TikTok', async () => {
    const caption = 'Panquecas de banana! Ingredientes: 2 bananas, 2 ovos, 50 g de aveia Preparação: 1. Esmaga as bananas. 2. Junta tudo e frita 2 minutos. #fyp';
    const { draft } = await fromUrl('https://www.tiktok.com/@a/video/1', async u => { expect(u).toContain('/oembed?url='); return { ok: true, status: 200, text: async () => JSON.stringify({ title: caption, author_name: 'Ana', thumbnail_url: 'https://t/x.jpg' }) }; });
    expect(draft).toMatchObject({ title: 'Panquecas de banana!', image: 'https://t/x.jpg', source: { site: 'TikTok', author: 'Ana' } });
    expect(draft!.ingredients.map(i => i.name)).toEqual(['bananas', 'ovos', 'aveia']);
    expect(draft!.steps).toEqual(['Esmaga as bananas.', 'Junta tudo e frita 2 minutos.']);
  });
  it('ingredientes todos seguidos numa linha comprida', () => {
    const d = fromText('Massa de abóbora em 25 minutos 🎃 Ingredientes: 400 g de massa, 500 g de abóbora, 1 cebola, 3 dentes de alho, 200 ml de natas, 50 g de parmesão, 2 colheres de sopa de azeite, sal q.b. Preparação: 1. Assa a abóbora 20 minutos. 2. Envolve tudo. Serve 4 pessoas #jantar');
    expect(d.ingredients).toHaveLength(8); expect(d).toMatchObject({ servings: 4, minutes: 25, steps: ['Assa a abóbora 20 minutos.', 'Envolve tudo.'] });
  });
  it('Instagram via og:description', () => {
    const cap = '1,234 likes, 12 comments - cozinha.da.rita on May 1, 2026: &quot;Salada rápida&#10;Ingredientes&#10;1 pepino&#10;200 g de feta&#10;Modo de preparo&#10;Corta tudo e envolve.&quot;.';
    const d = fromHtml(`<meta property="og:title" content="Rita on Instagram"><meta property="og:description" content="${cap}">`, 'https://www.instagram.com/reel/x/')!;
    expect(d).toMatchObject({ title: 'Salada rápida', steps: ['Corta tudo e envolve.'], source: { site: 'Instagram', author: 'cozinha.da.rita' } });
    expect(d.ingredients).toHaveLength(2);
  });
  it('legenda em inglês sem títulos e legenda sem receita', () => {
    expect(fromText('Garlic butter shrimp\n1 lb shrimp\n4 cloves garlic\n2 tbsp butter\nMelt the butter and cook everything for 5 minutes.').ingredients).toHaveLength(3);
    expect(complete(fromText('O melhor bolo do mundo!! Receita na bio 🔥 #bolo'))).toBe(false);
  });
  it('não rebenta com lixo', () => { expect(fromHtml('<html></html>', 'https://x.pt')).toBeNull(); expect(isoMinutes('abc')).toBeNull(); expect(fromText('').ingredients).toEqual([]); });
});

describe('lista de compras', () => {
  const a = R('a', 2, ['1 cebola', '200 g de arroz', 'sal q.b.', '2 colheres de sopa de azeite', '1 lata de grão']);
  const b = R('b', 4, ['300 g de cebolas', '1 chávena de arroz', '1 pau de pó mágico', '200 g de grão']);
  const get = (id: string) => ({ a, b } as any)[id];
  const plan = { '2026-01-05/jantar': { recipeId: 'a', servings: 4 }, '2026-01-06/jantar': { recipeId: 'b', servings: 4 } };
  it('junta repetidos em medidas diferentes e escala doses', () => {
    const l = buildList(plan, Object.keys(plan), get, 'x', {});
    const k = (id: string) => l.find(i => i.key === id)!;
    expect(k('cebola').amounts).toEqual({ g: 600 }); expect(k('cebola').from).toHaveLength(2);
    expect(k('arroz').amounts.g).toBeCloseTo(400 + 240 * .8); expect(k('azeite').amounts).toEqual({ ml: 60 });
    expect(k('grao-de-bico').amounts).toEqual({ g: 1000 });
    expect(amountText(k('sal').amounts, true)).toBe('q.b.'); expect(l.filter(i => i.item === null)).toHaveLength(1);
  });
  it('preço da zona substitui a estimativa', () => {
    const c = (book: any) => buildList(plan, Object.keys(plan), get, 'Porto', book).find(i => i.key === 'cebola')!.cost;
    expect(c({})).toBeCloseTo(.9); expect(c({ Porto: { cebola: { price: 3, at: 0 } } })).toBeCloseTo(1.8); expect(c({ Faro: { cebola: { price: 3, at: 0 } } })).toBeCloseTo(.9);
  });
  it('aumentar doses invalida o que já estava riscado', () => { expect(covers({ g: 600 }, { g: 600 })).toBe(true); expect(covers({ g: 600 }, { g: 700 })).toBe(false); expect(covers({}, {})).toBe(true); });
});

describe('ementa', () => {
  const slots = weekSlots('2026-01-05', ['almoco', 'jantar']);
  const saved = new Set<string>();
  it('semana começa à segunda', () => { expect(monday(new Date(2026, 0, 4))).toBe('2025-12-29'); expect(monday(new Date(2026, 0, 5))).toBe('2026-01-05'); });
  it('respeita dieta, exclusões e tempo', () => {
    const vegan = SUGGESTIONS.filter(r => fits(r, { ...prefs, diet: 'vegana' })).map(r => r.title);
    expect(vegan).toContain('Caril de grão e espinafres'); expect(vegan).not.toContain('Tacos de peixe com couve'); expect(vegan).not.toContain('Massa de tomate assado e manjericão');
    expect(SUGGESTIONS.filter(r => fits(r, { ...prefs, avoid: ['coentros', 'camarões'] })).some(r => r.ingredients.some(i => /coentro|camar/i.test(i.name)))).toBe(false);
    expect(SUGGESTIONS.filter(r => fits(r, { ...prefs, maxMinutes: 25 })).every(r => r.minutes! <= 25)).toBe(true);
  });
  it('preenche tudo sem repetir enquanto há variedade, e nunca põe pequenos-almoços ao jantar', () => {
    for (let n = 0; n < 20; n++) {
      const { plan } = generate({ slots, keep: {}, pool: SUGGESTIONS, saved, prefs, book: {} });
      const ids = Object.values(plan).map(e => e.recipeId);
      expect(ids).toHaveLength(14); expect(new Set(ids).size).toBe(14);
      expect(ids.some(i => ['s18', 's19', 's20'].includes(i))).toBe(false);
    }
  });
  it('mantém o que já foi escolhido e baixa o custo com orçamento', () => {
    const keep = { [slots[0]]: { recipeId: 's5', servings: 6 } };
    const jantar = weekSlots('2026-01-05', ['jantar']);
    expect(generate({ slots, keep, pool: SUGGESTIONS, saved, prefs, book: {} }).plan[slots[0]]).toEqual({ recipeId: 's5', servings: 6 });
    for (let n = 0; n < 20; n++) { const g = generate({ slots: jantar, keep: {}, pool: SUGGESTIONS, saved, prefs: { ...prefs, budget: 25 }, book: {} }); expect(g.total).toBeLessThanOrEqual(25); expect(g.overBudget).toBe(false); expect(Object.keys(g.plan)).toHaveLength(7); }
    expect(generate({ slots: jantar, keep: {}, pool: SUGGESTIONS, saved, prefs: { ...prefs, budget: 1 }, book: {} }).overBudget).toBe(true);
  });
  it('sem receitas possíveis não inventa', () => expect(generate({ slots, keep: {}, pool: [], saved, prefs, book: {} }).plan).toEqual({}));
});

describe('calorias', () => {
  const k = (sv: number, ...i: string[]) => nutrition(R('n', sv, i));
  it('valores à mão', () => {
    expect(k(1, '100 g de arroz').kcal).toBeCloseTo(PER100.arroz[0]); expect(k(2, '2 ovos').kcal).toBeCloseTo(71.5); expect(k(1, '1 colher de sopa de azeite').kcal).toBeCloseTo(15 * .92 * 8.84);
    expect(k(1, '1 lata de grão').kcal).toBeCloseTo(240 * 1.39); expect(k(1, '2 tortilhas').kcal).toBeCloseTo(80 * 3.06);
  });
  it('óleo de fritura não conta todo', () => expect(k(1, '200 ml de óleo').kcal).toBeCloseTo(12 * .92 * 8.84));
  it('diz o que não conhece', () => expect(k(1, '100 g de pó mágico', 'sal q.b.').missing).toEqual(['pó mágico']));
  it('a tabela é coerente (4/4/9) e cobre o catálogo', () => {
    for (const i of CATALOG) if (!['sal', 'agua', 'pasta-de-caril'].includes(i.id)) expect(PER100[i.id], i.id).toBeTruthy();
    for (const r of SUGGESTIONS) { const n = nutrition(r); expect(n.missing, r.title).toEqual([]); expect(n.kcal, r.title).toBeGreaterThan(300); expect(n.kcal, r.title).toBeLessThan(950); expect(Math.abs(4 * n.protein + 4 * n.carbs + 9 * n.fat - n.kcal) / n.kcal, r.title).toBeLessThan(.15); }
  });
});
describe('desenho do prato', () => it('desenha qualquer receita, sem números inválidos e sempre igual', () => {
  for (const r of [...SUGGESTIONS, R('vazia', 1, []), R('estranha', 2, ['1 coisa'])]) { const d = dish(r); expect(d.parts.length).toBeGreaterThan(4); expect(JSON.stringify(d)).not.toMatch(/NaN|Infinity|undefined/); expect(dish(r)).toEqual(d); }
}));
