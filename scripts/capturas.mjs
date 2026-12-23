import fs from 'node:fs';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import YAML from 'yaml';
import { chromium } from 'playwright-core';
import { construir } from '../src/build.mjs';
import { TEMAS } from '../src/temas.mjs';

const raiz = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const ejemplo = path.join(raiz, 'example');
const GALERIA = { 3: 'kpis', 5: 'tarjetas', 6: 'flujo', 13: 'comparar', 14: 'barras', 15: 'imagen' };
const CATALOGO = { 3: 'pasos', 5: 'animaciones', 6: 'componentes', 8: 'fondos', 9: 'graficas', 10: 'libre' };
// Recorrido del GIF: [diapositiva, pasos a revelar]
const RECORRIDO = [[1, 0], [3, 3], [5, 0], [6, 2], [9, 0], [10, 0], [11, 0]];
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

async function grabarGif(browser) {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'proscenio-gif-'));
  construir(path.join(raiz, 'catalogo'), path.join(tmp, 'dist'));
  const pagina = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  await pagina.goto(pathToFileURL(path.join(tmp, 'dist/index.html')).href);
  await pagina.addStyleTag({ content: '#mini,#fsb{display:none!important}' });
  let n = 0;
  const grabar = async (ms) => {
    for (const fin = Date.now() + ms; Date.now() < fin;) {
      const t = Date.now();
      await pagina.screenshot({ path: path.join(tmp, `${String(n++).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 80 });
      await pagina.waitForTimeout(Math.max(0, 125 - (Date.now() - t)));
    }
  };
  await pagina.evaluate(() => start());
  for (const [diapo, pasos] of RECORRIDO) {
    await pagina.evaluate((k) => go(k), diapo - 1);
    await grabar(1500);
    for (let k = 0; k < pasos; k++) {
      await pagina.evaluate(() => next());
      await grabar(900);
    }
  }
  await pagina.close();
  execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '8', '-i', path.join(tmp, '%04d.jpg'), '-vf',
    'scale=800:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=96[p];[b][p]paletteuse=dither=bayer:bayer_scale=4', path.join(raiz, 'docs/demo.gif')]);
  console.log('docs/demo.gif');
}

const browser = await lanzar();
await capturar(browser, ejemplo, GALERIA, (n) => path.join(raiz, 'docs/galeria', `${n}.jpg`));
await capturar(browser, path.join(raiz, 'catalogo'), CATALOGO, (n) => path.join(raiz, 'docs/galeria', `${n}.jpg`));
await grabarGif(browser);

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
