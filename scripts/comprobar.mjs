// Todo en un navegador: ejemplo, catálogo, plantilla, prueba de estrés, PDF
// y una charla rota a propósito, para saber que el comprobador detecta fallos.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { comprobar } from '../src/check.mjs';
import { exportarPdf } from '../src/pdf.mjs';

const raiz = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'proscenio-todo-'));
let fallos = 0;
const resultado = (ok, texto, detalle = []) => {
  console.log(`${ok ? '✔' : '✖'} ${texto}`);
  detalle.forEach((d) => console.log(`    ${d}`));
  if (!ok) fallos++;
};

// Los ficheros de la prueba de estrés comparten los recursos del catálogo y del ejemplo.
const estres = tmp();
fs.cpSync(path.join(raiz, 'catalogo/assets'), path.join(estres, 'assets'), { recursive: true });
fs.copyFileSync(path.join(raiz, 'example/assets/demo.webm'), path.join(estres, 'assets/demo.webm'));
fs.copyFileSync(path.join(raiz, 'test/estres.yml'), path.join(estres, 'deck.yml'));

for (const [nombre, dir] of [['example', path.join(raiz, 'example')], ['catalogo', path.join(raiz, 'catalogo')], ['plantilla', path.join(raiz, 'plantilla')], ['estrés', estres]]) {
  const r = await comprobar(dir);
  resultado(!r.errores.length, `${nombre}: ${r.diapositivas} diapositivas`, [...r.errores, ...r.avisos.map((a) => `aviso: ${a}`)]);
}

try {
  const copia = tmp();
  fs.cpSync(estres, copia, { recursive: true });
  const r = await exportarPdf(copia, path.join(copia, 'salida.pdf'));
  const paginas = (fs.readFileSync(r.destino, 'latin1').match(/\/Type\s*\/Page\b/g) ?? []).length;
  resultado(paginas === r.paginas, `pdf: ${paginas} páginas de ${r.paginas}`);
} catch (e) {
  resultado(false, 'pdf', [e.message]);
}

const rota = tmp();
fs.writeFileSync(path.join(rota, 'deck.yml'), `titulo: rota
diapositivas:
  - { bloques: [ { imagen: assets/no-existe.png } ] }
  - { columnas: 1, bloques: [ ${Array(20).fill('{ icono: cpu, titulo: a, texto: b }').join(', ')} ] }
`);
const r = await comprobar(rota);
const esperado = [/no-existe\.png/, /diapositiva 2: el contenido se sale/];
resultado(esperado.every((re) => r.errores.some((e) => re.test(e))), 'una charla rota se detecta', r.errores.length ? [] : ['no se detectó ningún error']);

console.log(fallos ? `\n${fallos} comprobaciones fallan` : '\ntodo en orden');
process.exit(fallos ? 1 : 0);
