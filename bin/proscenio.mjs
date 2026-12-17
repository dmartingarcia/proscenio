#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import http from 'node:http';
import { construir, TIPOS } from '../src/build.mjs';

const [, , cmd = 'help', dirArg = '.', ...resto] = process.argv;
const dir = path.resolve(dirArg);
const MIME = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.mp4': 'video/mp4', '.srt': 'text/plain', '.vtt': 'text/vtt' };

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
  const vigilar = (p) => fs.existsSync(p) && fs.watch(p, { recursive: true }, () => { clearTimeout(t); t = setTimeout(build, 150); });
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
} else if (cmd === 'tipos') {
  console.log(TIPOS.join('\n'));
} else {
  console.log('uso: proscenio build <carpeta> | proscenio dev <carpeta> [puerto] | proscenio tipos');
}
