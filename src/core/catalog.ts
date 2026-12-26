/**
 * Catálogo de ingredientes: corredor, preço de partida, pesos, cor e restrições.
 * Os preços são ESTIMATIVAS de partida para supermercados em Portugal (€/kg, €/L ou €/un).
 * O utilizador substitui-os pelos preços reais da sua zona (ver PriceBook).
 */
export type Aisle = 'Frutas e legumes' | 'Talho' | 'Peixaria' | 'Frio e ovos' | 'Mercearia' | 'Padaria' | 'Congelados' | 'Temperos' | 'Outros';
export const AISLES: Aisle[] = ['Frutas e legumes', 'Talho', 'Peixaria', 'Frio e ovos', 'Padaria', 'Mercearia', 'Congelados', 'Temperos', 'Outros'];

export interface Item {
  id: string;
  label: string;
  syn: string[];
  aisle: Aisle;
  base: 'g' | 'ml' | 'un';
  price: number;
  /** peso (g ou ml) de cada unidade contável */
  w: Record<string, number>;
  /** g por ml, para converter colheres e chávenas */
  d?: number;
  color: string;
  /** c carne, p peixe, l lactose, g glúten, o ovo, a outro animal */
  flags: string;
}

const A: Record<string, Aisle> = { f: 'Frutas e legumes', t: 'Talho', x: 'Peixaria', r: 'Frio e ovos', m: 'Mercearia', p: 'Padaria', z: 'Congelados', s: 'Temperos' };

// etiqueta | sinónimos | corredor | base | preço | pesos | densidade | cor | restrições
const ROWS = `
Cebola|cebola,onion|f|g|1.5|un:150||#E3C6D6|
Cebolinho|cebolinho,cebola nova,chives,spring onion,scallion|f|g|12|ramo:40,un:15||#7FB069|
Alho|alho,garlic|f|g|6|dente:5,un:45||#EFE6D2|
Alho-francês|alho frances,leek|f|g|2.4|un:250||#B7CF8A|
Tomate|tomate,tomato,tomatoe|f|g|2.3|un:130||#E2452F|
Tomate cereja|tomate cereja,cherry tomato,cherry tomatoe|f|g|4|un:12||#E8503A|
Tomate pelado|tomate pelado,tomate em lata,tomate triturado,polpa de tomate,passata,canned tomatoe,chopped tomatoe,crushed tomatoe|m|g|2.2|lata:400||#C93A26|
Concentrado de tomate|concentrado de tomate,extrato de tomate,tomato paste|m|g|6|lata:140|1.1|#A92C1C|
Batata|batata,potato,potatoe|f|g|1.4|un:170||#E9CF86|
Batata-doce|batata doce,sweet potato,sweet potatoe|f|g|1.9|un:220||#E08A3C|
Cenoura|cenoura,carrot|f|g|1.1|un:90||#F08A24|
Curgete|curgete,courgette,abobrinha,zucchini|f|g|2|un:220||#7FA650|
Beringela|beringela,berinjela,aubergine,eggplant|f|g|2.3|un:280||#5B3A67|
Pimento vermelho|pimento vermelho,red pepper,red bell pepper,pimentao vermelho,pimento,bell pepper|f|g|3|un:180||#D7301F|
Abóbora|abobora,pumpkin,butternut|f|g|1.6|||#EE8E2D|
Brócolos|brocolo,brocoli,broccoli|f|g|2.6|un:400||#4F8A3C|
Couve-flor|couve flor,cauliflower|f|g|2.4|un:800||#F1EBD8|
Couve|couve,couve portuguesa,couve lombarda,couve galega,kale,cabbage|f|g|1.9|un:900,folha:40||#3F7D3A|
Espinafres|espinafre,spinach|f|g|6|||#2F7A3E|
Alface|alface,lettuce|f|g|3|un:300||#8DBF56|
Rúcula|rucula,arugula,rocket|f|g|11|||#5E9641|
Pepino|pepino,cucumber|f|g|1.7|un:300||#8DBB72|
Cogumelos|cogumelo,mushroom|f|g|5|un:18||#C9B299|
Abacate|abacate,avocado|f|g|4.5|un:200||#9DB547|
Milho|milho,sweetcorn,corn|m|g|4|lata:285||#F6C52C|
Ervilhas|ervilha,pea|z|g|2.6|||#8CC152|
Feijão-verde|feijao verde,green bean|f|g|4|||#5E9C45|
Gengibre|gengibre,ginger|f|g|6||0.6|#E3C98F|
Limão|limao,limoe,lemon,sumo de limao,suco de limao,raspa de limao|f|g|2|un:110|1|#F7DB3E|
Lima|lima,lime|f|g|3.6|un:70|1|#A9CF46|
Laranja|laranja,orange|f|g|1.5|un:200|1|#F59A23|
Maçã|maca,apple|f|g|1.9|un:170||#D9483B|
Banana|banana|f|g|1.3|un:130||#F5D547|
Frutos vermelhos|frutos vermelhos,mirtilo,framboesa,morango,blueberry,blueberrie,strawberrie,berries|f|g|9|||#A8324E|
Salsa|salsa,parsley|f|g|14|ramo:40|0.1|#4E9A3F|
Coentros|coentro,cilantro,fresh coriander|f|g|14|ramo:40|0.1|#5BA23C|
Manjericão|manjericao,basil|f|g|25|ramo:25,folha:0.5|0.1|#3C8D3B|
Hortelã|hortela,mint|f|g|20|ramo:25,folha:0.5|0.1|#54A86A|
Peito de frango|peito de frango,peitos de frango,bife de frango,chicken breast|t|g|7.5|un:180||#F0C3A0|c
Frango|frango,coxa de frango,perna de frango,chicken,chicken thigh|t|g|5|un:130||#E8AE7F|c
Peru|peru,bife de peru,turkey|t|g|8.5|un:130||#EBBE9C|c
Carne picada|carne picada,carne moida,ground beef,minced beef,beef mince|t|g|9.5|||#A5403A|c
Carne de vaca|carne de vaca,bife,vitela,novilho,beef,steak|t|g|14|un:160||#93322F|c
Porco|porco,lombo de porco,febra,entrecosto,pork|t|g|6.5|un:120||#DB9188|c
Chouriço|chourico,linguica,chorizo|t|g|10|un:200||#9C2B1E|c
Bacon|bacon,toucinho,pancetta|r|g|11|fatia:15||#C0564A|c
Fiambre|fiambre,presunto,ham|r|g|11|fatia:20||#E79C9A|c
Salsicha|salsicha,sausage|t|g|7|un:80||#C4694B|c
Bacalhau|bacalhau,cod|x|g|13|un:200||#F3EAD3|p
Salmão|salmao,salmon|x|g|16|un:150||#F28B66|p
Pescada|pescada,peixe branco,filete de peixe,hake,white fish|x|g|10|un:140||#E9E4DC|p
Atum|atum,tuna|m|g|11|lata:120||#C98B7B|p
Sardinha|sardinha,sardine|x|g|6|un:70,lata:120||#8FA3B5|p
Camarão|camarao,shrimp,prawn|z|g|13|un:12||#F39C7D|p
Ovos|ovo,egg,gema,clara de ovo|r|un|0.24|un:1||#F6C343|o
Leite|leite,milk|r|ml|0.95|||#F7F4EC|l
Bebida vegetal|bebida vegetal,bebida de aveia,bebida de soja,bebida de amendoa,leite de aveia,leite de amendoa,leite de soja,oat milk,almond milk|m|ml|1.7|||#EDE3CF|
Leite de coco|leite de coco,coconut milk|m|ml|4.5|lata:400||#F6F1E6|
Natas|nata,creme de leite,double cream,heavy cream,cream|r|ml|4.2|||#FBF3DF|l
Iogurte natural|iogurte,iogurte natural,iogurte grego,yogurt,yoghurt|r|g|3|un:125|1|#F8F5EE|l
Manteiga|manteiga,butter|r|g|9.5||0.95|#F7DC7A|l
Queijo mozarela|mozarela,mozzarella,mussarela|r|g|8.5|un:125|0.5|#F8EFD6|l
Queijo parmesão|parmesao,grana padano,parmesan|r|g|17||0.45|#EFD48A|l
Queijo feta|feta|r|g|11||0.6|#FAF6EA|l
Queijo|queijo,queijo ralado,queijo flamengo,cheese,cheddar|r|g|9|fatia:20|0.45|#F2C14E|l
Queijo-creme|queijo creme,cream cheese,requeijao|r|g|7.5||1|#FAF3E3|l
Tofu|tofu|r|g|7.5|||#F3EBD7|
Massa|massa,esparguete,espaguete,penne,fusilli,macarrao,tagliatelle,lasanha,pasta,spaghetti,noodle|m|g|1.9|||#F0CF7B|g
Cuscuz|cuscuz,couscous|m|g|3||0.75|#EBCB82|g
Arroz|arroz,rice|m|g|1.5||0.8|#F7F1E1|
Quinoa|quinoa|m|g|7||0.75|#DDBF8D|
Farinha|farinha,farinha de trigo,flour|m|g|0.95||0.53|#F5EFE2|g
Fermento|fermento,baking powder|m|g|9||0.9|#EFE9DD|
Aveia|aveia,flocos de aveia,oat|m|g|2.2||0.4|#DDC296|g
Açúcar|acucar,sugar|m|g|1.3||0.85|#F6EFE5|
Mel|mel,honey|m|g|9||1.4|#E7A220|a
Chocolate|chocolate,cacau,cocoa|m|g|11||0.5|#5A3423|
Grão-de-bico|grao de bico,grao,chickpea|m|g|2.4|lata:400||#E2BD7E|
Feijão|feijao,feijao preto,feijao vermelho,feijao branco,feijao manteiga,bean|m|g|2.2|lata:400||#7A3B2E|
Lentilhas|lentilha,lentil|m|g|3.2||0.8|#B5713A|
Pão|pao,bread,baguete,baguette|p|g|3|fatia:40,un:70||#CE9250|g
Pão ralado|pao ralado,breadcrumb,panko|m|g|2.6||0.45|#D9A760|g
Tortilhas de trigo|tortilha,tortilla,wrap|p|un|0.35|un:1||#EDD9AE|g
Azeitonas|azeitona,olive|m|g|7|un:4,lata:150||#5E6236|
Amendoim|amendoim,manteiga de amendoim,pasta de amendoim,peanut butter,peanut|m|g|8||1|#C78F4D|
Nozes|noz,amendoa,caju,walnut,almond,cashew|m|g|12||0.5|#9C6A3F|
Sésamo|sesamo,sesame|s|g|10||0.6|#EBD9AE|
Azeite|azeite,olive oil|m|ml|8|||#B9B23A|
Óleo|oleo,oleo vegetal,oleo de girassol,vegetable oil|m|ml|2.2|||#EFD968|
Óleo de sésamo|oleo de sesamo,sesame oil|m|ml|18|||#B47A33|
Vinagre|vinagre,vinegar|m|ml|1.8|||#C5B28C|
Molho de soja|molho de soja,shoyu,soy sauce|m|ml|7|||#4A2A1D|g
Mostarda|mostarda,mustard|m|g|5||1|#DFAE2A|
Vinho branco|vinho branco,white wine|m|ml|4|||#F0E5A8|
Vinho tinto|vinho tinto,red wine|m|ml|4|||#6E1F33|
Caldo|caldo,caldo de legumes,caldo de galinha,caldo de carne,caldo de peixe,stock,broth|m|ml|0.5|un:500||#DDB65E|
Pasta de caril|pasta de caril,curry paste|m|g|16||1.1|#C9551E|
Caril|caril,curry|s|g|22||0.45|#E0A526|
Açafrão|acafrao,curcuma,turmeric|s|g|22||0.5|#E9A20B|
Cominhos|cominho,cumin|s|g|22||0.45|#A9793C|
Pimentão-doce|pimentao doce,colorau,paprica,paprika|s|g|18||0.45|#C23B1F|
Orégãos|orego,oregao,oregano|s|g|30|ramo:5|0.2|#7C8E4A|
Louro|louro,bay leaf|s|g|40|folha:0.3||#6F8048|
Canela|canela,cinnamon|s|g|25|un:4|0.5|#9A5A2B|
Malagueta|malagueta,piripiri,piri piri,chili,chilli|s|g|14|un:5|0.45|#C8261B|
Pimenta-preta|pimenta,pimenta preta,black pepper|s|g|25||0.45|#4A4038|
Sal|sal,salt|s|g|0.6||1.2|#EDEDED|
Água|agua,water|s|ml|0|||#DCEBF2|
Bolachas|bolacha,cookie|m|g|4|un:8||#CF9D57|g
Pinhões|pinhoe,pinhao,pine nut|m|g|45||0.6|#E7CFA0|
Vinagre balsâmico|vinagre balsamico,balsamic|m|ml|6|||#3E2723|
`;

export const norm = (s: string) =>
  s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[-–'’]/g, ' ').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();

export const singular = (w: string) => {
  if (w.length < 4) return w;
  if (/(oes|aes|aos)$/.test(w)) return w.slice(0, -3) + 'ao';
  if (/zes$/.test(w)) return w.slice(0, -2);
  if (/ais$/.test(w)) return w.slice(0, -2) + 'l';
  if (/ns$/.test(w)) return w.slice(0, -2) + 'm';
  if (/s$/.test(w)) return w.slice(0, -1);
  return w;
};
export const stem = (s: string) => norm(s).split(' ').map(singular).join(' ');

export const CATALOG: Item[] = ROWS.trim().split('\n').map(line => {
  const [label, syn, aisle, base, price, w, d, color, flags] = line.split('|');
  return {
    id: norm(label).replace(/ /g, '-'), label, syn: syn.split(',').map(stem), aisle: A[aisle], base: base as Item['base'], price: +price,
    w: Object.fromEntries(w.split(',').filter(Boolean).map(p => { const [k, v] = p.split(':'); return [k, +v]; })),
    d: d ? +d : undefined, color, flags: flags ?? '',
  };
});
export const BY_ID = new Map(CATALOG.map(i => [i.id, i]));

const cache = new Map<string, Item | null>();
/** Encontra o ingrediente do catálogo: o que aparece mais cedo no nome e, em empate, o mais longo. */
export function match(name: string): Item | null {
  const hit = cache.get(name);
  if (hit !== undefined) return hit;
  const n = ` ${stem(name)} `;
  let best: Item | null = null, pos = 1e9, len = 0;
  for (const it of CATALOG) for (const s of it.syn) {
    const p = n.indexOf(` ${s} `);
    if (p < 0) continue;
    if (p > 0 && /^(sal|agua|pimenta|leite|nata|oleo|massa|mel)$/.test(s)) continue; // "bolacha de água e sal" não é sal
    if (p < pos || (p === pos && s.length > len)) { best = it; pos = p; len = s.length; }
  }
  cache.set(name, best);
  return best;
}
