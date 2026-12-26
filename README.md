# Ementa

App para iPhone, iPad e Android que transforma receitas guardadas numa ementa semanal e numa lista de compras. Um só código, em Expo (React Native) e TypeScript.

## Pôr no telemóvel

Precisas de Node 22 ou mais recente e de uma conta gratuita em expo.dev. A app usa código nativo (extensão de partilha), por isso **não corre no Expo Go**.

```bash
npm install
npx eas-cli@latest login

# Android: gera um APK para instalar directamente
npx eas-cli@latest build --profile preview --platform android

# iPhone e iPad: precisa de conta Apple Developer (paga)
npx eas-cli@latest device:create
npx eas-cli@latest build --profile preview --platform ios
```

Com Android Studio ou Xcode instalados, `npm run android` e `npm run ios` compilam no computador.

Antes de publicar nas lojas, confirma `bundleIdentifier` e `package` em `app.json` (agora `com.diogosilva.ementa`), porque não se podem mudar depois. "Ementa" é um nome provisório: vê se está livre nas lojas.

## O que consegue ler

| Origem | Como | Precisa do servidor |
|---|---|---|
| Sites e blogues de receitas | dados schema.org da página | não |
| TikTok | legenda, pelo oEmbed público | só se a legenda for confusa |
| Instagram, YouTube, Facebook | descrição pública da página, quando existe | só se a legenda for confusa |
| Texto colado | ingredientes e passos reconhecidos | só se for confuso |
| Ficheiro de vídeo | imagens do vídeo e, opcionalmente, o som | sim |

O Instagram mostra muitas vezes uma página de entrada em vez da publicação. Nesse caso a app pede para colar a legenda ou escolher o vídeo guardado. A app não descarrega vídeos das redes.

## Servidor de extração (opcional)

Precisa de `ffmpeg` e de uma chave da API da Anthropic, que é paga à utilização. A chave fica no servidor e nunca na app.

```bash
cd server
npm install
cp .env.example .env   # preenche ANTHROPIC_API_KEY e CODIGO
npm start
```

Põe-no atrás de HTTPS e escreve o endereço e o código na app, em Preferências. Para receitas ditas em voz alta, instala o whisper.cpp e preenche `WHISPER_BIN` e `WHISPER_MODELO`.

O código de acesso único serve para uso pessoal ou de família. Para abrir a app ao público, troca-o por contas de utilizador, com limites por conta. O limite actual é por IP, e atrás de um proxy todos os pedidos partilham o mesmo.

## Fotos dos pratos

Cada receita mostra a foto que tiver; sem foto, a app desenha o prato a partir dos ingredientes (`src/core/dish.ts`). A foto pode vir do site ou da legenda importada, da galeria, da câmara, de um momento de um vídeo ou de IA. As fotos são copiadas para a app, para não desaparecerem quando o link original expira.

A geração por IA usa o servidor e a API de imagens da OpenAI: preenche `OPENAI_API_KEY` em `server/.env`. Cada foto gerada é paga.

## Calorias

`src/core/nutrition.ts` tem kcal, proteína, hidratos e gordura por 100 g de cada ingrediente, da tabela USDA SR Legacy (domínio público), obtida através do conjunto "Food nutrition data from TempoLife (tempolife.app), CC-BY-4.0". Se publicares a app, mantém este crédito.

Os valores são aproximados: descontam ossos e cascas, contam só parte do óleo de fritura e avisam quando não conhecem um ingrediente. O contador diário é para uma pessoa e não serve para fins médicos.

## Preços

`src/core/catalog.ts` tem preços de partida que são estimativas, não preços recolhidos em lojas. Na lista de compras, o utilizador copia o preço por quilo da etiqueta e a app passa a usá-lo nessa zona. O custo conta a quantidade usada na receita, não a embalagem inteira.

## Código

- `src/core/`: lógica sem interface (ingredientes, importação, ementa, lista, preços)
- `src/screens/`: ecrãs
- `src/platform/`: partilha, avisos e envio de vídeo, com versão nativa e web
- `server/`: extração por IA

`npm test` corre os testes da app; `cd server && npm test` os do servidor. `npm run demo` gera a versão de browser em `demo/`.

Os dados ficam só no aparelho. Não há contas nem sincronização entre aparelhos.
