#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { fileURLToPath } from 'node:url';
import { construir, TIPOS } from '../src/build.mjs';
import { exportarPdf } from '../src/pdf.mjs';
import { comprobar } from '../src/check.mjs';

const [, , cmd = 'help', dirArg = '.', ...resto] = process.argv;
const dir = path.resolve(dirArg);
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.srt': 'text/plain', '.vtt': 'text/vtt', '.pdf': 'application/pdf' };

function build() {
  try {
    const r = construir(dir);
    console.log(`${r.diapositivas} diapositivas -> ${path.relative(process.cwd(), r.salida) || r.salida}`);
    return true;
  } catch (e) {
    console.error(`error: ${e.message}`);
    return false;
  }
}

if (cmd === 'build') {
  process.exit(build() ? 0 : 1);
} else if (cmd === 'dev') {
  const puerto = Number(resto[0] ?? process.env.PORT ?? 4321);
  build();
  let t;
  const vigilar = (p) => fs.existsSync(p) && fs.watch(p, { recursive: true }, (_, f) => {
    if (f && /^dist([\\/]|$)/.test(f)) return; clearTimeout(t); t = setTimeout(build, 150); });
  vigilar(dir);
  http
    .createServer((req, res) => {
      const u = decodeURIComponent(req.url.split('?')[0]);
      const f = path.join(dir, 'dist', u.endsWith('/') ? u + 'index.html' : u);
      if (!f.startsWith(path.join(dir, 'dist')) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404).end('no encontrado'); return; }
      res.writeHead(200, { 'content-type': MIME[path.extname(f)] ?? 'application/octet-stream' });
      fs.createReadStream(f).pipe(res);
    })
    .listen(puerto, () => console.log(`http://localhost:${puerto}  (recarga el navegador tras cada cambio)`));
} else if (cmd === 'init') {
  const plantilla = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'plantilla');
  if (fs.existsSync(dir) && fs.readdirSync(dir).length) {
    console.error(`error: ${dir} ya existe y no está vacía`);
    process.exit(1);
  }
  fs.cpSync(plantilla, dir, { recursive: true });
  console.log(`charla creada en ${path.relative(process.cwd(), dir) || dir}\n  proscenio dev ${path.relative(process.cwd(), dir) || '.'}`);
} else if (cmd === 'pdf') {
  try {
    const r = await exportarPdf(dir, resto[0] ? path.resolve(resto[0]) : undefined);
    r.avisos.forEach((a) => console.warn(`aviso: ${a}`));
    console.log(`${r.paginas} páginas -> ${path.relative(process.cwd(), r.destino) || r.destino}`);
  } catch (e) {
    console.error(`error: ${e.message}`);
    process.exit(1);
  }
} else if (cmd === 'check') {
  const r = await comprobar(dir);
  r.avisos.forEach((a) => console.warn(`aviso: ${a}`));
  r.errores.forEach((e) => console.error(`error: ${e}`));
  console.log(`${r.errores.length ? 'MAL' : 'OK'}: ${r.diapositivas} diapositivas, ${r.errores.length} errores, ${r.avisos.length} avisos`);
  process.exit(r.errores.length || (resto.includes('--estricto') && r.avisos.length) ? 1 : 0);
} else if (cmd === 'tipos') {
  console.log(TIPOS.join('\n'));
} else {
  console.log('uso: proscenio init <carpeta> | proscenio dev <carpeta> [puerto] | proscenio build <carpeta> | proscenio check <carpeta> [--estricto] | proscenio pdf <carpeta> [fichero.pdf] | proscenio tipos');
}
