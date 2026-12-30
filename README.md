# Ementa

![CI](https://github.com/DiogoSilva80/ementa/actions/workflows/ci.yml/badge.svg)

**[Try it in the browser](https://diogosilva80.github.io/ementa/)** (in Portuguese, with sample data)

A meal-planning app for iPhone, iPad and Android. It turns the recipes you save into a weekly menu and a shopping list. One codebase, built with Expo (React Native) and TypeScript.

The app's interface is in European Portuguese.

![Weekly menu on a tablet, with dishes, budget and calories for each day](tablet.png)

![Recipe collection, recipe details and shopping list on a phone](phone.png)

*Screenshots from the browser version, at tablet and phone sizes, with sample data.*

## Features

- **Save recipes** from a link, a pasted caption or a video, or write your own. Organise them into recipe books. The installed app also appears in the phone's share menu.
- **Plan the week** from your own recipes, the 20 built-in suggestions, or both. Plans follow your diet, ingredients to avoid, time limit and weekly budget. You can also pick dishes by swiping.
- **Shop** from a list that merges repeated ingredients, even across different units, and groups them by aisle. Servings can be changed from the list itself.
- **Cook** one step at a time, with the quantities for that step and several timers at once.
- **Dish photos** from the gallery, the camera, a moment in a video, or AI. Recipes without a photo get a drawing generated from their ingredients.
- **Calorie counter** with calories, protein, carbs and fat per serving, plus a daily log and an optional daily goal.

## Getting it on your phone

You need Node 22 or later and a free [Expo](https://expo.dev) account. The app uses native code (the share extension), so it **does not run in Expo Go**.

```bash
npm install
npx eas-cli@latest login

# Android: builds an APK you can install directly
npx eas-cli@latest build --profile preview --platform android

# iPhone and iPad: requires a paid Apple Developer account
npx eas-cli@latest device:create
npx eas-cli@latest build --profile preview --platform ios
```

With Android Studio installed, `npm run android` builds locally. `npm run ios` does the same on a Mac with Xcode.

Before publishing to the stores, check `bundleIdentifier` and `package` in `app.json` (currently `com.diogosilva.ementa`), because they can't be changed afterwards. "Ementa" is a working title, so check that the name is available.

## What it can read

| Source | How | Needs the server |
|---|---|---|
| Recipe sites and blogs | schema.org data in the page | No |
| TikTok | caption, through the public oEmbed endpoint | Only if the caption is unclear |
| Instagram, YouTube, Facebook | the page's public description, when there is one | Only if the caption is unclear |
| Pasted text | recognises ingredients and steps | Only if the text is unclear |
| Video file | frames from the video and, optionally, its audio | Yes |

Instagram often shows a login page instead of the post. When that happens, the app asks you to paste the caption or choose a saved video. The app does not download videos from social networks.

## Server (optional)

The server reads recipes from videos and unclear captions, and generates dish photos. It needs `ffmpeg` and an Anthropic API key, which is billed by usage. Keys stay on the server and never reach the app.

```bash
cd server
npm install
cp .env.example .env
npm start
```

Fill in `.env` before starting it:

| Variable | Required | Purpose |
|---|---|---|
| `ANTHROPIC_API_KEY` | Yes | Extracts recipes from captions and videos |
| `CODIGO` | Yes | Access code the app sends, 16 characters or more |
| `PORT` | No | Port to listen on, 8787 by default |
| `MODELO` | No | Claude model used for extraction |
| `OPENAI_API_KEY` | No | Generates dish photos; each photo is billed |
| `MODELO_IMAGEM` | No | OpenAI image model |
| `WHISPER_BIN`, `WHISPER_MODELO` | No | whisper.cpp, for recipes that are only spoken |

Put the server behind HTTPS, then enter its address and access code in the app under **Preferências**.

A single access code is fine for personal or family use. Before opening the app to the public, replace it with user accounts and per-account limits. The current limit is per IP address, so behind a proxy all requests share it.

## Prices

The starting prices in `src/core/catalog.ts` are estimates, not prices collected from shops. In the shopping list, you can enter the price from the shelf label and the app will use it for that area from then on. Costs count the amount a recipe uses, not the whole package.

## Nutrition data

`src/core/nutrition.ts` holds calories, protein, carbs and fat per 100 g for each ingredient. The values come from USDA SR Legacy (public domain), obtained through this dataset:

> Food nutrition data from TempoLife (tempolife.app), CC-BY-4.0

Keep this credit if you publish the app.

Values are approximate. They leave out bones and peel, count only part of the oil used for frying, and flag ingredients the app doesn't recognise. The daily counter is for one person and is not intended for medical use.

## Project structure

- `src/core/`: logic with no interface (ingredients, import, menu, shopping list, prices, nutrition, dish drawings)
- `src/screens/`: screens
- `src/platform/`: sharing, notifications, photos and video upload, with native and web versions
- `server/`: AI extraction and photo generation
- `tests/`: tests for the core logic

## Commands

| Command | What it does |
|---|---|
| `npm test` | Runs the app's tests |
| `npm run types` | Checks the TypeScript types |
| `npm run web` | Runs the app in the browser |
| `npm run demo` | Builds the browser demo into `demo/` |
| `cd server && npm test` | Runs the server's tests (requires `ffmpeg`) |

## Limitations

- Data stays on the device. There are no accounts and no sync between devices.
- In the browser version, importing from links is blocked by most sites. Pasting a caption works.
- The app has not yet been tested on physical devices.
