import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { criarServidor } from './index.js';

const receita = { titulo: 'Sopa', doses: 4, minutos: 30, ingredientes: ['500 g de abóbora'], passos: ['Coze 20 minutos.'] };
let ultimo, base, srv, foto;
const cliente = { messages: { create: async p => { ultimo = p; return { stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(p.output_config.format.schema.properties.melhor_imagem ? { ...receita, melhor_imagem: 2 } : receita) }] }; } } };
const pedir = async (url, o) => { foto = { url, corpo: JSON.parse(o.body) }; return new Response(JSON.stringify({ data: [{ b64_json: 'QUJD' }] })); };
const auth = { Authorization: 'Bearer segredo-de-teste-123' };
before(async () => { srv = criarServidor({ cliente, pedir, codigo: 'segredo-de-teste-123' }); await new Promise(ok => srv.listen(0, ok)); base = `http://127.0.0.1:${srv.address().port}`; });
after(() => srv.close());

test('recusa sem código', async () => assert.equal((await fetch(`${base}/texto`, { method: 'POST', body: '{}' })).status, 401));
test('texto', async () => {
  const r = await fetch(`${base}/texto`, { method: 'POST', headers: auth, body: JSON.stringify({ texto: 'sopa de abóbora' }) });
  assert.deepEqual(await r.json(), receita); assert.match(ultimo.messages[0].content, /sopa de abóbora/); assert.equal(ultimo.output_config.format.type, 'json_schema');
});
test('pedidos inválidos', async () => {
  for (const body of ['x', '{}', '{"texto":""}', JSON.stringify({ texto: 'a'.repeat(20001) })]) assert.equal((await fetch(`${base}/texto`, { method: 'POST', headers: auth, body })).status, 400);
  assert.equal((await fetch(`${base}/outro`, { method: 'POST', headers: auth })).status, 404);
});
test('vídeo real vira fotografias JPEG', async () => {
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-f', 'lavfi', '-i', 'testsrc=duration=12:size=720x1280:rate=10', '-pix_fmt', 'yuv420p', '/tmp/t.mp4']);
  const r = await fetch(`${base}/video`, { method: 'POST', headers: auth, body: readFileSync('/tmp/t.mp4') });
  assert.equal(r.status, 200);
  const im = ultimo.messages[0].content.filter(c => c.type === 'image');
  const j = await r.json(); assert.equal(j.foto, im[1].source.data); assert.equal(j.melhor_imagem, undefined);
  assert.equal(im.length, 4); assert.ok(im.every(i => Buffer.from(i.source.data, 'base64').subarray(0, 2).toString('hex') === 'ffd8'));
  rmSync('/tmp/t.mp4');
});
test('ficheiro que não é vídeo', async () => assert.equal((await fetch(`${base}/video`, { method: 'POST', headers: auth, body: 'olá' })).status, 415));

test('foto por IA', async () => {
  const pede = corpo => fetch(`${base}/foto`, { method: 'POST', headers: auth, body: JSON.stringify(corpo) });
  delete process.env.OPENAI_API_KEY;
  assert.equal((await pede({ titulo: 'Sopa', ingredientes: [] })).status, 501);
  process.env.OPENAI_API_KEY = 'teste';
  assert.deepEqual(await (await pede({ titulo: 'Sopa', ingredientes: ['abóbora', 3] })).json(), { imagem: 'QUJD' });
  assert.match(foto.corpo.prompt, /Sopa.*abóbora/); assert.equal(foto.corpo.output_format, 'jpeg');
  assert.equal((await pede({ titulo: '' })).status, 400);
});
