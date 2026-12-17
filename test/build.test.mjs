import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { construir, TIPOS } from '../src/build.mjs';

const ejemplo = path.resolve('example');

test('el ejemplo se construye con todos los tipos y las salidas extra', () => {
  const salida = fs.mkdtempSync(path.join(os.tmpdir(), 'proscenio-'));
  const r = construir(ejemplo, salida);
  assert.equal(r.diapositivas, 21);
  const html = fs.readFileSync(path.join(salida, 'index.html'), 'utf8');
  for (const t of TIPOS) assert.match(html, new RegExp(`t-${t}`), t);
  for (const f of ['guion.json', 'guion.srt', 'guion.vtt', 'assets/logo.svg']) assert.ok(fs.existsSync(path.join(salida, f)), f);
});

test('un tipo desconocido da un error con el nombre del fichero', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'proscenio-'));
  fs.mkdirSync(path.join(dir, 'slides'));
  fs.writeFileSync(path.join(dir, 'deck.yml'), 'titulo: x\n');
  fs.writeFileSync(path.join(dir, 'slides', 'a.md'), '---\ntipo: nada\n---\n');
  assert.throws(() => construir(dir, path.join(dir, 'dist')), /a\.md.*nada/);
});

test('un bloque de datos sin items da un error claro', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'proscenio-'));
  fs.mkdirSync(path.join(dir, 'slides'));
  fs.writeFileSync(path.join(dir, 'deck.yml'), 'titulo: x\n');
  fs.writeFileSync(path.join(dir, 'slides', 'a.md'), '---\ntipo: kpis\n---\n');
  assert.throws(() => construir(dir, path.join(dir, 'dist')), /necesita "items"/);
});

const montar = (deck, slides) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'proscenio-'));
  fs.mkdirSync(path.join(dir, 'slides'));
  fs.writeFileSync(path.join(dir, 'deck.yml'), deck);
  for (const [n, t] of Object.entries(slides)) fs.writeFileSync(path.join(dir, 'slides', n), t);
  return dir;
};
const html = (dir) => {
  const salida = path.join(dir, 'dist');
  construir(dir, salida);
  return fs.readFileSync(path.join(salida, 'index.html'), 'utf8');
};

test('un preset de tema cambia la paleta y un color propio genera sus clases', () => {
  const dir = montar('titulo: x\ntema:\n  preset: violeta\n  colores:\n    coral: "#ff7a59"\n', { 'a.md': '---\ntipo: contenido\n---\n[hola]{.coral} y [adiós]{.marca-coral}\n' });
  const h = html(dir);
  assert.match(h, /--cyan:#a78bfa/);
  assert.match(h, /\.coral\{color:#ff7a59\}/);
  assert.match(h, /\.marca-coral\{/);
  assert.match(h, /<span class="coral">hola<\/span>/);
  assert.match(h, /<span class="marca-coral">adiós<\/span>/);
});

test('un preset desconocido da un error con la lista', () => {
  const dir = montar('titulo: x\ntema:\n  preset: neon\n', { 'a.md': '---\ntipo: contenido\n---\nx\n' });
  assert.throws(() => html(dir), /preset "neon".*oceano/);
});

test('los marcadores dentro de un bloque de código se quedan literales', () => {
  const dir = montar('titulo: x\n', { 'a.md': '---\ntipo: contenido\n---\nuso `[x]{.amb}` así\n' });
  assert.match(html(dir), /<code>\[x\]\{\.amb\}<\/code>/);
});

test('los fondos SVG se colorean y se pasan al runtime; una escena desconocida falla', () => {
  const deck = 'titulo: x\nfondos:\n  ojos:\n    motivo: estrella\n    color: aviso\n    modo: caer\n';
  const dir = montar(deck, { 'a.md': '---\ntipo: contenido\nfondo: [ojos]\n---\nx\n' });
  const h = html(dir);
  assert.match(h, /"ojos":\{"svg":".*?#ffb92e/);
  assert.match(h, /"modo":"caer"/);
  const malo = montar(deck, { 'a.md': '---\ntipo: contenido\nfondo: [nada]\n---\nx\n' });
  assert.throws(() => html(malo), /escena de fondo "nada" desconocida/);
});

test('imagen_fondo con un motivo genera un fondo SVG de la diapositiva', () => {
  const dir = montar('titulo: x\n', { 'a.md': '---\ntipo: contenido\nimagen_fondo:\n  motivo: malla\n  color: ok\n  opacidad: 0.2\n---\nx\n' });
  const h = html(dir);
  assert.match(h, /class="bgimg" style="background-image:url\('data:image\/svg\+xml/);
  assert.match(h, /opacity:0\.2/);
});

test('el tipo dividido reparte dos componentes con su proporción', () => {
  const dir = montar('titulo: x\n', {
    'a.md': '---\ntipo: dividido\nproporcion: [1, 2]\nlado_a:\n  componente: texto\n  texto: hola\nlado_b:\n  componente: kpis\n  items:\n    - { valor: "1", etiqueta: uno }\n---\n',
  });
  const h = html(dir);
  assert.match(h, /class="lado" style="flex:1 1 0"/);
  assert.match(h, /class="lado" style="flex:2 1 0"/);
  assert.match(h, /class="card kpi/);
});

test('los flujos admiten rótulos en las flechas', () => {
  const dir = montar('titulo: x\n', { 'a.md': '---\ntipo: flujo\nitems:\n  - { titulo: A }\n  - { titulo: B, enlace: REST }\n---\n' });
  assert.match(html(dir), /<div class="arrow"><small>REST<\/small>/);
});

test('la plantilla de proscenio init se construye', () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'proscenio-'));
  const destino = path.join(dir, 'nueva');
  fs.cpSync(path.resolve('plantilla'), destino, { recursive: true });
  assert.equal(construir(destino, path.join(destino, 'dist')).diapositivas, 4);
});
