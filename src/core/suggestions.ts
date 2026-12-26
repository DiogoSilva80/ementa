import { parseIngredient } from './parse';
import type { Book, Recipe } from './types';

export const DEFAULT_BOOKS: Book[] = [
  { id: 'semana', name: 'Dias de semana' },
  { id: 'domingo', name: 'Domingo sem pressa' },
  { id: 'pequenos-almocos', name: 'Pequenos-almoços' },
];

// título | doses | minutos | livros
const TXT = `
# Frango no tabuleiro com limão e batata | 4 | 60 | semana
8 coxas de frango; 1 kg de batatas; 2 cebolas; 6 dentes de alho; 2 limões; 4 colheres de sopa de azeite; 1 colher de chá de pimentão-doce; 1 ramo de salsa; sal q.b.
> Liga o forno a 200 °C. Corta as batatas em gomos, as cebolas em meias-luas e um dos limões em rodelas.
> Num tabuleiro largo, envolve o frango, as batatas e a cebola com o azeite, o pimentão-doce, o alho com casca, o sumo do outro limão e sal.
> Põe o frango por cima, com a pele virada para cima, e distribui as rodelas de limão. Assa 45 minutos, até a pele estalar.
> Deixa repousar 5 minutos e polvilha com a salsa picada antes de servir.

# Bacalhau com grão e couve | 4 | 35 | semana
600 g de bacalhau demolhado; 2 latas de grão; 400 g de couve; 1 cebola; 4 dentes de alho; 4 ovos; 6 colheres de sopa de azeite; 1 colher de sopa de vinagre; 1/2 ramo de salsa
> Coze os ovos durante 9 minutos, passa-os por água fria e descasca-os.
> Noutra panela, coze o bacalhau em água a fervilhar 8 minutos. Tira-o, lasca-o e guarda a água.
> Coze a couve cortada em tiras nessa mesma água 6 minutos. Junta o grão escorrido no último minuto e escorre tudo.
> Aquece o azeite com o alho laminado em lume brando 2 minutos, só até perfumar.
> Mistura tudo numa travessa com a cebola e a salsa picadas, rega com o azeite quente e o vinagre, e acaba com os ovos em quartos.

# Massa de tomate assado e manjericão | 4 | 35 | semana
400 g de esparguete; 800 g de tomate cereja; 5 dentes de alho; 5 colheres de sopa de azeite; 1 ramo de manjericão; 60 g de parmesão; sal q.b.
> Aquece o forno a 210 °C. Espalha o tomate e o alho num tabuleiro com o azeite e sal, e assa 25 minutos.
> Quando faltarem 10 minutos, coze a massa em água com sal e guarda uma chávena dessa água.
> Esmaga o alho assado no tabuleiro, junta a massa e um pouco da água, e mexe até o molho agarrar.
> Rasga o manjericão por cima, junta o parmesão ralado e serve logo.

# Caril de grão e espinafres | 4 | 30 | semana
2 latas de grão; 300 g de espinafres; 1 lata de leite de coco; 1 lata de tomate pelado; 1 cebola; 3 dentes de alho; 20 g de gengibre; 2 colheres de sopa de caril; 2 colheres de sopa de azeite; 300 g de arroz; 1/2 ramo de coentros; sal q.b.
> Põe o arroz a cozer em lume brando, tapado, 12 minutos. Desliga e deixa-o tapado.
> Refoga a cebola picada no azeite 5 minutos. Junta o alho e o gengibre ralados e o caril, e mexe 1 minuto.
> Junta o tomate esmagado e o leite de coco, tempera com sal e deixa fervilhar 10 minutos.
> Envolve o grão escorrido e os espinafres, e cozinha 3 minutos, até murcharem.
> Serve sobre o arroz, com coentros.

# Salmão no forno com brócolos e soja | 4 | 25 | semana
4 lombos de salmão; 600 g de brócolos; 4 colheres de sopa de molho de soja; 1 colher de sopa de mel; 2 dentes de alho; 1 lima; 1 colher de sopa de sésamo; 300 g de arroz; 1 colher de sopa de azeite
> Aquece o forno a 200 °C e põe o arroz a cozer, tapado, 12 minutos.
> Mistura a soja, o mel, o alho ralado e o sumo da lima.
> Espalha os brócolos num tabuleiro com o azeite e assa 8 minutos.
> Abre espaço para o salmão, rega com o molho e assa mais 10 minutos.
> Polvilha com o sésamo e serve com o arroz.

# Arroz de tomate com pataniscas | 4 | 45 | domingo
400 g de bacalhau demolhado; 300 g de arroz; 6 tomates maduros; 2 cebolas; 3 dentes de alho; 150 g de farinha; 2 ovos; 1 ramo de salsa; 4 colheres de sopa de azeite; 200 ml de óleo; sal q.b.
> Coze o bacalhau 8 minutos, lasca-o fino e guarda 150 ml da água.
> Refoga uma cebola e o alho picados no azeite 5 minutos. Junta o tomate em cubos e deixa desfazer 8 minutos.
> Junta o arroz e três vezes o volume dele em água quente. Coze destapado 14 minutos: quer-se solto e com caldo.
> Bate a farinha, os ovos e a água guardada. Envolve o bacalhau, a outra cebola e a salsa picadas.
> Frita colheradas da massa no óleo quente, 3 minutos de cada lado, e escorre em papel.

# Chili de feijão preto e milho | 4 | 40 | semana
2 latas de feijão preto; 1 lata de milho; 2 latas de tomate pelado; 1 pimento vermelho; 2 cebolas; 3 dentes de alho; 2 colheres de chá de cominhos; 2 colheres de chá de pimentão-doce; 1 malagueta; 3 colheres de sopa de azeite; 300 g de arroz; 1 lima; sal q.b.
> Refoga a cebola e o pimento em cubos no azeite 8 minutos.
> Junta o alho, os cominhos, o pimentão-doce e a malagueta, e mexe 1 minuto.
> Junta o tomate, o feijão escorrido e meio copo de água. Deixa apurar 20 minutos em lume brando.
> Entretanto, coze o arroz, tapado, 12 minutos.
> Junta o milho ao chili, acerta o sal, espreme a lima por cima e serve com o arroz.

# Tacos de peixe com couve | 4 | 25 | semana
500 g de filetes de pescada; 8 tortilhas; 300 g de couve; 1 cenoura; 2 limas; 125 g de iogurte natural; 1 colher de chá de pimentão-doce; 1 colher de chá de cominhos; 3 colheres de sopa de azeite; 1/2 ramo de coentros; sal q.b.
> Corta a couve muito fina, rala a cenoura e envolve com o sumo de uma lima e sal. Deixa amaciar 10 minutos.
> Esfrega o peixe com o pimentão-doce, os cominhos e sal.
> Doura o peixe no azeite, 3 minutos de cada lado, e desfá-lo em lascas grandes.
> Aquece as tortilhas e monta com a couve, o peixe, uma colher de iogurte, coentros e gomos de lima.

# Sopa de abóbora e lentilhas | 4 | 35 | semana
800 g de abóbora; 200 g de lentilhas; 2 cenouras; 1 cebola; 3 dentes de alho; 1 colher de chá de cominhos; 3 colheres de sopa de azeite; 1 limão; 4 fatias de pão; sal q.b.
> Refoga a cebola e o alho em pedaços no azeite 5 minutos, com os cominhos.
> Junta a abóbora e a cenoura em cubos, as lentilhas lavadas e 1,2 L de água. Coze 20 minutos.
> Tritura metade da sopa e volta a juntar, para ficar com textura.
> Acerta o sal, junta sumo de limão a gosto e serve com o pão torrado.

# Carne picada à portuguesa com ovo | 4 | 40 | semana
500 g de carne picada; 800 g de batatas; 1 cebola; 3 dentes de alho; 2 colheres de sopa de concentrado de tomate; 100 ml de vinho branco; 80 g de azeitonas; 4 ovos; 5 colheres de sopa de azeite; 1/2 ramo de salsa; sal q.b.
> Aquece o forno a 220 °C. Corta as batatas em cubos pequenos, envolve com duas colheres de azeite e sal, e assa 30 minutos.
> Refoga a cebola e o alho no resto do azeite 5 minutos. Junta a carne em lume forte e deixa ganhar cor.
> Junta o tomate e o vinho, e deixa apurar 10 minutos.
> Mistura as batatas e as azeitonas com a carne. Estrela os ovos e serve-os por cima, com salsa.

# Frango com amendoim e noodles | 4 | 25 | semana
500 g de peito de frango; 300 g de noodles; 4 colheres de sopa de manteiga de amendoim; 4 colheres de sopa de molho de soja; 1 lima; 2 cenouras; 1 pepino; 2 dentes de alho; 20 g de gengibre; 2 colheres de sopa de óleo
> Coze os noodles como indica a embalagem, passa-os por água fria e escorre.
> Mistura a manteiga de amendoim, a soja, o sumo da lima, o alho e o gengibre ralados com um pouco de água quente, até ficar cremoso.
> Salteia o frango em tiras no óleo 6 minutos, até dourar.
> Envolve os noodles no molho e junta o frango, a cenoura e o pepino em tiras finas.

# Beringela no forno com tomate e mozarela | 4 | 50 | domingo
3 beringelas; 2 latas de tomate pelado; 250 g de mozarela; 50 g de parmesão; 4 dentes de alho; 1 ramo de manjericão; 5 colheres de sopa de azeite; 4 fatias de pão; sal q.b.
> Corta as beringelas às rodelas, pincela com azeite, tempera e assa a 210 °C durante 20 minutos.
> Entretanto, aloura o alho no resto do azeite, junta o tomate e deixa apurar 15 minutos.
> Faz camadas de molho, beringela, manjericão e mozarela num tabuleiro. Acaba com o parmesão.
> Leva ao forno 15 minutos, até borbulhar. Serve com pão.

# Tofu crocante com arroz e feijão-verde | 4 | 30 | semana
450 g de tofu; 400 g de feijão-verde; 300 g de arroz; 5 colheres de sopa de molho de soja; 1 colher de sopa de açúcar; 1 colher de sopa de vinagre; 3 dentes de alho; 20 g de gengibre; 3 colheres de sopa de óleo; 1 colher de sopa de sésamo
> Coze o arroz, tapado, 12 minutos. Seca bem o tofu com um pano e corta-o em cubos.
> Doura o tofu no óleo, sem mexer muito, 8 minutos. Reserva.
> Na mesma frigideira, salteia o feijão-verde 5 minutos.
> Junta o alho, o gengibre, a soja, o açúcar e o vinagre. Volta a pôr o tofu e envolve 1 minuto.
> Serve sobre o arroz, com o sésamo.

# Camarão com alho e cuscuz de ervas | 4 | 20 | semana
500 g de camarão descascado; 300 g de cuscuz; 6 dentes de alho; 1 malagueta; 2 limões; 5 colheres de sopa de azeite; 1 ramo de coentros; 1 ramo de hortelã; sal q.b.
> Cobre o cuscuz com a mesma quantidade de água a ferver e um pouco de sal. Tapa 5 minutos e solta com um garfo.
> Envolve no cuscuz as ervas picadas, a raspa e o sumo de um limão e duas colheres de azeite.
> Aquece o resto do azeite com o alho laminado e a malagueta 1 minuto. Junta o camarão e salteia 4 minutos.
> Serve o camarão sobre o cuscuz, com gomos de limão.

# Omelete de batata e cebola | 4 | 40 | semana
700 g de batatas; 2 cebolas; 8 ovos; 150 ml de azeite; 1 alface; 2 tomates; sal q.b.
> Corta as batatas em lâminas finas e a cebola em meias-luas. Coze-as devagar no azeite 20 minutos, até ficarem macias. Escorre e guarda o azeite.
> Bate os ovos com sal, junta a batata e a cebola, e espera 5 minutos.
> Deita tudo numa frigideira com um fio do azeite, em lume médio-baixo, 5 minutos. Vira com um prato e cozinha mais 3 minutos.
> Serve morna, com salada de alface e tomate.

# Salada de quinoa, abacate e feijão | 4 | 25 | semana
250 g de quinoa; 1 lata de feijão vermelho; 2 abacates; 200 g de tomate cereja; 1 pepino; 2 limas; 4 colheres de sopa de azeite; 1/2 ramo de coentros; sal q.b.
> Lava a quinoa e coze-a no dobro do volume de água 14 minutos. Espalha-a num prato para arrefecer.
> Mistura o azeite, o sumo das limas e sal no fundo de uma taça grande.
> Junta a quinoa, o feijão escorrido, o pepino e o tomate em pedaços, e envolve.
> Acaba com o abacate em cubos e os coentros.

# Lombo de porco com maçã e mostarda | 4 | 70 | domingo
800 g de lombo de porco; 3 maçãs; 600 g de batata-doce; 2 cebolas; 2 colheres de sopa de mostarda; 1 colher de sopa de mel; 150 ml de vinho branco; 3 colheres de sopa de azeite; sal q.b.
> Aquece o forno a 190 °C. Barra o lombo com a mostarda, o mel e sal.
> Espalha a batata-doce, a cebola e a maçã em gomos num tabuleiro com o azeite. Põe o lombo por cima.
> Rega com o vinho e assa 50 minutos, virando os legumes a meio.
> Deixa a carne repousar 10 minutos antes de fatiar. Serve com o molho do tabuleiro.

# Papas de aveia com maçã e canela | 2 | 10 | pequenos-almocos
100 g de aveia; 400 ml de leite; 1 maçã; 1 colher de chá de canela; 1 colher de sopa de mel; 20 g de nozes
> Leva a aveia e o leite a lume médio e mexe 5 minutos, até engrossar.
> Junta metade da maçã ralada e a canela, e cozinha mais 1 minuto.
> Serve com o resto da maçã em cubos, as nozes e o mel.

# Tostas de abacate e ovo | 2 | 12 | pequenos-almocos
4 fatias de pão; 1 abacate; 2 ovos; 1/2 limão; sal q.b.; malagueta q.b.
> Coze os ovos 7 minutos e passa-os por água fria.
> Torra o pão. Esmaga o abacate com o sumo do limão e sal.
> Barra as tostas, junta o ovo às rodelas e acaba com malagueta.

# Iogurte com frutos vermelhos e aveia tostada | 2 | 8 | pequenos-almocos
4 iogurtes naturais; 150 g de frutos vermelhos; 60 g de aveia; 1 colher de sopa de mel; 20 g de amêndoas
> Tosta a aveia e as amêndoas numa frigideira seca 4 minutos, mexendo sempre.
> Junta o mel, envolve e deixa arrefecer num prato.
> Divide o iogurte por taças, junta a fruta e acaba com a aveia estaladiça.
`;

export const SUGGESTIONS: Recipe[] = TXT.trim().split(/\n(?=# )/).map((b, n) => {
  const [head, ing, ...steps] = b.split('\n').filter(Boolean);
  const [title, sv, min, books] = head.slice(2).split(' | ');
  return {
    id: `s${n + 1}`, title, servings: +sv, minutes: +min, books: books.split(','),
    ingredients: ing.split('; ').map(parseIngredient), steps: steps.map(s => s.slice(2)), createdAt: 0,
  };
});
/** Receitas com que a biblioteca começa */
export const STARTERS = ['s1', 's2', 's3', 's4', 's6', 's18'];
