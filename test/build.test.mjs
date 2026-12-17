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
  assert.equal(r.diapositivas, 13);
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
