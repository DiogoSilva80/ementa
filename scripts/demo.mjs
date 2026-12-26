// Junta a exportação web em dois ficheiros com caminhos relativos: index.html e app.js.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const [src = 'dist', out = 'demo'] = process.argv.slice(2);
const dir = join(src, '_expo/static/js/web');
let js = readFileSync(join(dir, readdirSync(dir).find(f => f.endsWith('.js'))), 'utf8');
js = js.replace(/"(\/assets\/[^"]+\.(ttf|png))"/g, (_, p, ext) => `"data:${ext === 'ttf' ? 'font/ttf' : 'image/png'};base64,${readFileSync(join(src, p)).toString('base64')}"`);
mkdirSync(out, { recursive: true });
writeFileSync(join(out, 'app.js'), js);
writeFileSync(join(out, 'index.html'), `<!DOCTYPE html>
<html lang="pt-PT">
<head>
<meta charset="utf-8">
<title>Ementa</title>
<meta name="claude:search" content="Meal planner app demo in Portuguese: recipes, weekly menu, swipe to choose dishes, grocery list that merges ingredients, budget, and a step-by-step cooking mode with timers. White and blue kitchen-cloth look, with a woven pattern per recipe. App de receitas, ementa semanal e lista de compras.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<style>
html,body{height:100%;margin:0}
body{overflow:hidden;background:#fff;font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif}
#root{display:flex;height:100%;flex:1}
:focus-visible{outline:3px solid #6C8BFF;outline-offset:2px}
@media (prefers-color-scheme:dark){body{background:#0E1430}}
@media (prefers-reduced-motion:reduce){*,*::before,*::after{animation:none!important;transition:none!important}}
</style>
</head>
<body>
<noscript>Esta demonstração precisa de JavaScript.</noscript>
<div id="root"></div>
<script src="app.js"></script>
</body>
</html>
`);
