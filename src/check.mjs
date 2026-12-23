import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { construir } from './build.mjs';
import { abrirNavegador } from './navegador.mjs';

// Abre la charla en un navegador de verdad y la recorre entera.
// errores: algo está roto. avisos: se ve, pero conviene mirarlo.
export async function comprobar(dir) {
  const salida = fs.mkdtempSync(path.join(os.tmpdir(), 'proscenio-check-'));
  const errores = [];
  const avisos = [];
  let navegador;
  try {
    construir(dir, salida);
    navegador = await abrirNavegador();
    const contexto = await navegador.newContext({ viewport: { width: 1280, height: 720 } });
    await contexto.route(/^https?:/, (r) => r.abort()); // sin red: no depende de fuentes ni de terceros
    const url = pathToFileURL(path.join(salida, 'index.html')).href;
    const publico = await contexto.newPage();
    publico.on('pageerror', (e) => errores.push(`error de JavaScript: ${e.message}`));
    publico.on('requestfailed', (r) => {
      if (r.url().startsWith('file:')) errores.push(`no se encuentra ${decodeURIComponent(r.url().split(`${path.basename(salida)}/`)[1] ?? r.url())}`);
    });
    await publico.goto(url, { waitUntil: 'load' });
    await publico.evaluate(async () => { await document.fonts.ready; fit(); ajustar(); start(); });

    const rotas = await publico.evaluate(() => [...document.querySelectorAll('.slide img')]
      .filter((i) => i.complete && !i.naturalWidth)
      .map((i) => [slides.indexOf(i.closest('.slide')) + 1, i.getAttribute('src').slice(0, 80)]));
    for (const [n, src] of rotas) errores.push(`diapositiva ${n}: la imagen no carga (${src})`);

    const total = await publico.evaluate(() => slides.length);
    let conPasos = -1;
    let pasosMax = 0;
    for (let k = 0; k < total; k++) {
      const r = await publico.evaluate((n) => {
        const s = slides[n];
        const visibles = () => s.querySelectorAll('.step.show').length;
        go(n);
        const clics = s.querySelectorAll('.step:not(.sigue)').length;
        for (let j = 0; j < clics; j++) next();
        const alFinal = visibles();
        const piezas = s.querySelectorAll('.step').length;
        const seQueda = i === n;
        for (let j = 0; j < clics; j++) prev();
        const alVolver = visibles();
        go(n, true);
        return { clics, alFinal, piezas, seQueda, alVolver, zoom: s.dataset.zoom };
      }, k);
      const n = k + 1;
      if (r.alFinal !== r.piezas || !r.seQueda || r.alVolver !== 0) errores.push(`diapositiva ${n}: los pasos no avanzan y retroceden bien`);
      if (r.zoom) avisos.push(`diapositiva ${n}: contenido reducido al ${Math.round(r.zoom * 100)} % para que quepa`);
      if (r.clics > pasosMax) { pasosMax = r.clics; conPasos = k; }

      const fuera = await publico.evaluate((n) => {
        const s = slides[n];
        document.body.classList.add('midiendo');
        const marco = s.getBoundingClientRect();
        const c = s.querySelector(':scope>.grow');
        let alineado;
        if (c) { alineado = c.style.justifyContent; c.style.justifyContent = 'flex-start'; }
        const noCabe = !!c && s.dataset.ajustar !== 'no' && (c.scrollHeight > c.clientHeight + 6 || c.scrollWidth > c.clientWidth + 6);
        if (c) c.style.justifyContent = alineado;
        const salido = [...s.querySelectorAll('.cel, .card, .graf, .fig')].some((e) => {
          const r = e.getBoundingClientRect();
          return r.width && (r.right > marco.right + 2 || r.bottom > marco.bottom + 2 || r.left < marco.left - 2 || r.top < marco.top - 2);
        });
        document.body.classList.remove('midiendo');
        return noCabe || salido;
      }, k);
      if (fuera) errores.push(`diapositiva ${n}: el contenido se sale de la pantalla`);
    }

    if (conPasos >= 0) {
      const consola = await contexto.newPage();
      await consola.goto(`${url}?presentador`, { waitUntil: 'load' });
      const estado = (p) => p.evaluate(() => `${i}:${slides[i].querySelectorAll('.step.show').length}`);
      await publico.evaluate((n) => { go(n); next(); }, conPasos);
      await consola.waitForTimeout(300);
      const [a, b] = [await estado(publico), await estado(consola)];
      if (a !== b) errores.push(`la consola del presentador no sigue al público (${a} frente a ${b})`);
    }
    return { diapositivas: total, errores: [...new Set(errores)], avisos };
  } catch (e) {
    return { diapositivas: 0, errores: [...errores, e.message], avisos };
  } finally {
    await navegador?.close();
    fs.rmSync(salida, { recursive: true, force: true });
  }
}
