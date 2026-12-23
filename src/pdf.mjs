import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { construir } from './build.mjs';
import { abrirNavegador } from './navegador.mjs';

// Un PDF con una página por diapositiva y todos sus pasos a la vista.
// Cada página es una imagen: se ve igual que en pantalla, pero el texto no se puede seleccionar.
export async function exportarPdf(dir, destino = path.join(dir, 'dist', `${path.basename(dir)}.pdf`)) {
  const { salida } = construir(dir);
  const navegador = await abrirNavegador();
  try {
    const pagina = await navegador.newPage({ viewport: { width: 1920, height: 1080 } });
    await pagina.goto(pathToFileURL(path.join(salida, 'index.html')).href, { waitUntil: 'load' });
    await pagina.addStyleTag({ content: '#mini,#fsb,#timeline,#notes,#sub,#help{display:none!important}*{animation:none!important;transition:none!important}' });
    await pagina.evaluate(() => document.fonts.ready);
    const total = await pagina.evaluate(() => { fit(); ajustar(); return slides.length; });
    const fotos = [];
    const avisos = [];
    for (let k = 0; k < total; k++) {
      const zoom = await pagina.evaluate((n) => {
        go(n, true);
        slides[n].querySelectorAll('video').forEach((v) => v.pause());
        return slides[n].dataset.zoom;
      }, k);
      if (zoom) avisos.push(`diapositiva ${k + 1}: contenido reducido al ${Math.round(zoom * 100)} % para que quepa`);
      await pagina.waitForTimeout(900);
      fotos.push((await pagina.screenshot({ type: 'jpeg', quality: 90 })).toString('base64'));
    }
    const hoja = await navegador.newPage();
    await hoja.setContent(`<style>@page{size:1920px 1080px;margin:0}body{margin:0}img{display:block;width:1920px;height:1080px;break-after:page}</style>${fotos.map((f) => `<img src="data:image/jpeg;base64,${f}">`).join('')}`, { waitUntil: 'load' });
    fs.mkdirSync(path.dirname(destino), { recursive: true });
    await hoja.pdf({ path: destino, width: '1920px', height: '1080px', printBackground: true });
    return { destino, paginas: total, avisos };
  } finally {
    await navegador.close();
  }
}
