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
  assert.equal(r.diapositivas, 24);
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
  assert.match(h, /--c-coral:#ff7a59/);
  assert.match(h, /\.coral\{color:var\(--c-coral\)\}/);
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
  assert.equal(construir(destino, path.join(destino, 'dist')).diapositivas, 5);
});

const mini = (deck) => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'proscenio-'));
  fs.writeFileSync(path.join(dir, 'deck.yml'), deck);
  return () => { construir(dir, path.join(dir, 'dist')); return fs.readFileSync(path.join(dir, 'dist', 'index.html'), 'utf8'); };
};

test('una charla entera en deck.yml, con pasos agrupados en la rejilla', () => {
  const html = mini(`titulo: x
diapositivas:
  - titulo: y
    bloques:
      - { icono: cpu, titulo: fijo }
    pasos:
      - - { texto: a }
        - { texto: b }
`)();
  assert.match(html, /t-grid/);
  assert.equal(html.match(/class="cel b-texto card step" data-g="0"/g).length, 1);
  assert.equal(html.match(/class="cel b-texto card step sigue" data-g="0"/g).length, 1);
});

test('ver_yaml añade el YAML de la diapositiva como último paso', () => {
  const html = mini('titulo: x\nver_yaml: true\ndiapositivas:\n  - { titulo: y, bloques: [ { texto: hola } ] }\n')();
  assert.match(html, /class="fuente-yaml step"/);
});

test('un icono o una animación desconocidos dan un error que dice dónde', () => {
  assert.throws(mini('titulo: x\ndiapositivas:\n  - { bloques: [ { icono: nada } ] }\n'), /diapositivas\[1\] bloques\[1\].*nada/);
  assert.throws(mini('titulo: x\ndiapositivas:\n  - { bloques: [ { texto: a, animacion: salto } ] }\n'), /salto/);
});

test('el catálogo y sus ejemplos se construyen', () => {
  const salida = fs.mkdtempSync(path.join(os.tmpdir(), 'proscenio-'));
  assert.equal(construir(path.resolve('catalogo'), salida).diapositivas, 12);
});

test('los ejemplos del README y de docs/CONFIGURATION.md se construyen', () => {
  const doc = ['README.md', 'docs/CONFIGURATION.md'].map((f) => fs.readFileSync(f, 'utf8')).join('\n');
  const ejemplos = [...doc.matchAll(/<!-- (slide|deck|blocks) -->\n```yaml\n([\s\S]*?)\n```/g)];
  assert.ok(ejemplos.length > 20, `solo ${ejemplos.length} ejemplos`);
  for (const [, clase, yaml] of ejemplos) {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'proscenio-doc-'));
    fs.cpSync(path.resolve('catalogo/assets'), path.join(dir, 'assets'), { recursive: true });
    fs.mkdirSync(path.join(dir, 'slides'));
    if (clase === 'blocks') {
      fs.writeFileSync(path.join(dir, 'deck.yml'), 'titulo: x\ntema: { colores: { coral: "#ff7a59" } }\n');
      fs.writeFileSync(path.join(dir, 'slides', 'a.yml'), `bloques:\n${yaml.replace(/^/gm, '  ')}`);
    } else if (clase === 'slide') {
      fs.writeFileSync(path.join(dir, 'deck.yml'), 'titulo: x\ntema: { colores: { coral: "#ff7a59", lila: "#b69cff" } }\n');
      fs.writeFileSync(path.join(dir, 'slides', 'a.yml'), yaml);
    } else {
      fs.writeFileSync(path.join(dir, 'deck.yml'), yaml.includes('titulo:') ? yaml : `titulo: x\n${yaml}`);
      if (!yaml.includes('diapositivas:')) fs.writeFileSync(path.join(dir, 'slides', 'a.yml'), 'titulo: x\n');
    }
    assert.doesNotThrow(() => construir(dir, path.join(dir, 'dist')), yaml);
  }
});

test('un color que no está en la paleta para la construcción', () => {
  for (const color of ['rosa', '"#ff0000"']) {
    assert.throws(mini(`titulo: x\ndiapositivas:\n  - { bloques: [ { texto: a, color: ${color} } ] }\n`), /color desconocido/);
  }
});

test('las clases de la rejilla no chocan con las de la línea de tiempo', () => {
  const html = mini('titulo: x\ndiapositivas:\n  - { pasos: [ [ { texto: a }, { texto: b } ] ] }\n')();
  assert.doesNotMatch(html, /class="cel [^"]*\bseg\b/);
});

const una = (diapo, deck = 'titulo: x\n') => mini(`${deck}diapositivas:\n  - ${diapo}\n`);

test('gráficas de líneas y tarta, como tipo y como bloque', () => {
  const h = una('{ tipo: lineas, series: [ { nombre: a, valores: [1, null, 3] }, { nombre: b, valores: [2, 2, 2] } ] }')();
  assert.match(h, /class="graf g-lineas"/);
  assert.match(h, /class="leyenda"/);
  assert.match(una('{ bloques: [ { tipo: tarta, items: [ { etiqueta: a, valor: 1 }, { etiqueta: b, valor: 3 } ] } ] }')(), /75 %/);
  assert.throws(una('{ tipo: tarta, items: [1,2,3,4,5,6,7] }'), /diapositivas\[1\].*6 porciones/);
  assert.throws(una('{ tipo: lineas }'), /diapositivas\[1\].*series/);
});

test('rejilla anidada y posición libre', () => {
  const h = una('{ bloques: [ { bloques: [ { texto: dentro } ] }, { texto: fuera, x: 10, y: "200px", w: 40 } ] }')();
  assert.equal(h.match(/class="grid[ "]/g).length, 2);
  assert.match(h, /class="grid libre"/);
  assert.match(h, /left:10%;top:200px;width:40%/);
  assert.throws(una('{ bloques: [ { texto: a, x: mucho } ] }'), /"x" debe ser/);
  assert.throws(una('{ bloques: [ { bloques: [ { texto: a } ], pasos: [ { texto: b } ] } ] }'), /anidada/);
});

test('tema propio en una diapositiva', () => {
  const h = una('{ titulo: a, tema: violeta }\n  - { titulo: b, tema: { acento: "#ff0000" } }\n  - { titulo: c }')();
  const cfg = JSON.parse(h.match(/window\.__DECK__=(.*?);<\/script>/)[1]);
  assert.equal(cfg.temas[0]['--cyan'], '#a78bfa');
  assert.equal(cfg.temas[1]['--cyan'], '#ff0000');
  assert.equal(cfg.temas[2], null);
  assert.throws(una('{ tema: neon }'), /tema "neon"/);
});

test('la hoja de estilos usa variables, no los colores del tema base', () => {
  const css = una('{ titulo: a }')().match(/<style>([\s\S]*?)<\/style>/)[1].replace(/:root\{[^}]*\}/g, '');
  assert.doesNotMatch(css, /#2fe0cf|47,224,207/i);
});
