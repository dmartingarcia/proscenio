import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import YAML from 'yaml';
import { chromium } from 'playwright-core';
import { construir } from '../src/build.mjs';
import { TEMAS } from '../src/temas.mjs';

const raiz = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const ejemplo = path.join(raiz, 'example');
const GALERIA = { 1: 'portada', 3: 'kpis', 5: 'tarjetas', 6: 'flujo', 7: 'dividido', 8: 'marcas', 12: 'seccion', 13: 'comparar', 14: 'barras', 15: 'imagen', 19: 'contenido' };
const SLIDE_TEMAS = 5;

const lanzar = () =>
  chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' });

async function capturar(browser, dir, indices, destino) {
  const salida = fs.mkdtempSync(path.join(os.tmpdir(), 'proscenio-cap-'));
  construir(dir, salida);
  const pagina = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await pagina.goto(pathToFileURL(path.join(salida, 'index.html')).href);
  await pagina.waitForTimeout(600);
  for (const [n, nombre] of Object.entries(indices)) {
    await pagina.evaluate((k) => go(k, true), Number(n) - 1);
    await pagina.waitForTimeout(1800);
    const f = destino(nombre);
    fs.mkdirSync(path.dirname(f), { recursive: true });
    await pagina.screenshot({ path: f, type: 'jpeg', quality: 84 });
    console.log(path.relative(raiz, f));
  }
  await pagina.close();
}

const browser = await lanzar();
await capturar(browser, ejemplo, GALERIA, (n) => path.join(raiz, 'docs/galeria', `${n}.jpg`));

for (const tema of Object.keys(TEMAS)) {
  const copia = fs.mkdtempSync(path.join(os.tmpdir(), 'proscenio-tema-'));
  fs.cpSync(ejemplo, copia, { recursive: true, filter: (s) => !s.endsWith('dist') });
  const f = path.join(copia, 'deck.yml');
  const deck = YAML.parse(fs.readFileSync(f, 'utf8'));
  deck.tema = { ...deck.tema, preset: tema };
  fs.writeFileSync(f, YAML.stringify(deck));
  await capturar(browser, copia, { [SLIDE_TEMAS]: tema }, (n) => path.join(raiz, 'docs/temas', `${n}.jpg`));
}
await browser.close();
