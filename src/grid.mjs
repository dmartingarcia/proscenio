import { COMPONENTES, inline, markdown, svg } from './componentes.mjs';
import { ICONOS } from './iconos.mjs';

export const ENTRADAS = ['subir', 'zoom', 'izquierda', 'derecha', 'aparecer'];
export const MOVIMIENTOS = ['flotar', 'girar', 'latir'];
const ALINEAR = { izquierda: 'left', centro: 'center', derecha: 'right' };
const CON_ITEMS = ['tarjetas', 'kpis', 'barras', 'flujo', 'comparar', 'chips', 'enlaces', 'tarta'];
const BLOQUES = ['texto', 'ficha', 'icono', 'cifra', 'imagen', 'video', 'destacado', 'codigo', 'lineas', 'grid', ...CON_ITEMS];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Sin "tipo" explícito, se deduce de la clave que trae el bloque.
function tipoDe(b) {
  if (b.tipo) return b.tipo;
  if (b.bloques) return 'grid';
  if (b.series) return 'lineas';
  if (b.valor != null) return 'cifra';
  if (b.codigo != null) return 'codigo';
  if (b.imagen || b.motivo || b.src) return 'imagen';
  if (b.icono) return b.titulo || b.texto ? 'ficha' : 'icono';
  if (b.titulo) return 'ficha';
  if (b.texto != null) return 'texto';
  return undefined;
}

function icono(nombre, color, ctx) {
  if (!ICONOS[nombre]) throw new Error(`${ctx}: icono "${nombre}" desconocido (${Object.keys(ICONOS).join(', ')})`);
  return `<div class="ib ${color ?? ''}">${svg(nombre)}</div>`;
}

function interior(tipo, b, ctx, h) {
  if (CON_ITEMS.includes(tipo)) {
    if (!Array.isArray(b.items)) throw new Error(`${ctx}: el bloque "${tipo}" necesita "items"`);
    return COMPONENTES[tipo](b.items, { cols: b.cols, max: b.max, centro: b.centro });
  }
  switch (tipo) {
    case 'grid':
      if (b.pasos) throw new Error(`${ctx}: una rejilla anidada no admite "pasos"; ponlos en la rejilla principal`);
      return grid(b, ctx, h);
    case 'lineas':
      return COMPONENTES.lineas(b);
    case 'texto':
      return `<div class="prosa">${markdown(b.texto)}</div>`;
    case 'ficha':
      return `${b.icono ? icono(b.icono, b.color, ctx) : ''}${b.titulo ? `<h3>${inline(b.titulo)}</h3>` : ''}${b.texto ? `<div class="prosa">${markdown(b.texto)}</div>` : ''}`;
    case 'icono':
      return icono(b.icono, b.color, ctx);
    case 'cifra':
      return COMPONENTES.kpis([{ ...b, etiqueta: b.etiqueta ?? '' }], {});
    case 'imagen': {
      const src = b.motivo || /\.svg$/i.test(b.imagen ?? b.src ?? '') && b.color
        ? h.svgColoreado({ motivo: b.motivo, archivo: b.imagen ?? b.src, color: b.color, forzar: b.forzar }, ctx)
        : b.imagen ?? b.src;
      if (!src) throw new Error(`${ctx}: el bloque "imagen" necesita "imagen" o "motivo"`);
      const fig = COMPONENTES.imagen({ src, alto: b.alto_imagen ?? (b.motivo ? 200 : undefined), pie: b.pie, alt: b.alt });
      // Un SVG es un dibujo, no una captura: va sin marco ni sombra.
      return /^data:|\.svg$/i.test(src) && b.marco !== true && (b.motivo || b.color) ? fig.replace('class="shot"', 'class="dibujo"') : fig;
    }
    case 'video':
      return COMPONENTES.video(b);
    case 'destacado':
      return COMPONENTES.destacado({ titulo: b.titulo, texto: b.texto, color: b.color });
    case 'codigo':
      return `<pre class="codigo">${esc(String(b.codigo).replace(/\n$/, ''))}</pre>`;
    default:
      throw new Error(`${ctx}: bloque "${tipo}" desconocido (${BLOQUES.join(', ')})`);
  }
}

function celda(b, ctx, h, grupo) {
  const o = typeof b === 'string' ? { texto: b } : b;
  const tipo = tipoDe(o);
  if (!tipo) throw new Error(`${ctx}: bloque sin "tipo" (${BLOQUES.join(', ')})`);
  const entrada = o.animacion;
  if (entrada && !ENTRADAS.includes(entrada)) throw new Error(`${ctx}: animacion "${entrada}" desconocida (${ENTRADAS.join(', ')})`);
  if (o.mover && !MOVIMIENTOS.includes(o.mover)) throw new Error(`${ctx}: mover "${o.mover}" desconocido (${MOVIMIENTOS.join(', ')})`);
  // Las fichas, textos y código llevan caja por defecto; el resto ya trae la suya o va suelto.
  if (o.color != null && !h.colores.includes(o.color)) {
    throw new Error(`${ctx}: color desconocido "${o.color}" (usa un nombre de la paleta: ${h.colores.join(', ')}; los propios se definen en tema.colores)`);
  }
  const caja = o.caja ?? ['ficha', 'texto', 'codigo', 'cifra'].includes(tipo);
  const clases = ['cel', `b-${tipo}`];
  if (caja) clases.push('card', o.color ? `tone-${o.color}` : '');
  if (entrada) clases.push(`in-${entrada}`);
  if (grupo) clases.push('step', grupo.primero ? '' : 'sigue');
  const suelto = o.x != null || o.y != null;
  if (suelto) clases.push('suelto');
  const medida = (v, clave) => {
    const t = typeof v === 'number' ? `${v}%` : String(v);
    if (!/^-?\d+(\.\d+)?(%|px)$/.test(t)) throw new Error(`${ctx}: "${clave}" debe ser un número (%) o algo como "200px"`);
    return t;
  };
  const estilo = [
    ...(suelto
      ? [`left:${medida(o.x ?? 0, 'x')}`, `top:${medida(o.y ?? 0, 'y')}`, `width:${medida(o.w ?? 30, 'w')}`, o.h != null ? `height:${medida(o.h, 'h')}` : '']
      : [
          o.columna || o.ancho ? `grid-column:${o.columna ? Number(o.columna) : 'auto'} / span ${Number(o.ancho ?? 1)}` : '',
          o.fila || o.alto ? `grid-row:${o.fila ? Number(o.fila) : 'auto'} / span ${Number(o.alto ?? 1)}` : '',
        ]),
    o.alinear ? `text-align:${ALINEAR[o.alinear] ?? 'center'}` : '',
  ].filter(Boolean).join(';');
  const dentro = interior(tipo, o, ctx, h);
  return `<div class="${clases.filter(Boolean).join(' ')}"${grupo ? ` data-g="${grupo.n}"` : ''}${estilo ? ` style="${estilo}"` : ''}>${
    o.mover ? `<div class="mv-${o.mover}">${dentro}</div>` : dentro
  }</div>`;
}

const lista = (x) => (Array.isArray(x) ? x : x?.bloques ?? [x]);

export function grid(fm, ctx, h) {
  const fijos = fm.bloques ?? [];
  const pasos = Array.isArray(fm.pasos) ? fm.pasos : [];
  if (!Array.isArray(fijos)) throw new Error(`${ctx}: "bloques" debe ser una lista`);
  const total = fijos.length + pasos.reduce((a, p) => a + lista(p).length, 0);
  if (!total) throw new Error(`${ctx}: el tipo "grid" necesita "bloques" o "pasos"`);
  const cols = fm.columnas ?? Math.min(total, 3);
  const plantilla = Array.isArray(cols)
    ? cols.map((c) => `minmax(0,${Number(c)}fr)`).join(' ')
    : `repeat(${Number(cols)},minmax(0,1fr))`;
  const celdas = fijos.map((b, k) => celda(b, `${ctx} bloques[${k + 1}]`, h));
  pasos.forEach((p, n) => lista(p).forEach((b, k) => celdas.push(celda(b, `${ctx} pasos[${n + 1}]`, h, { n, primero: k === 0 }))));
  const libre = celdas.some((c) => /^<div class="[^"]*\bsuelto\b/.test(c)) ? ' libre' : '';
  return `<div class="grid${libre}" style="grid-template-columns:${plantilla}">${celdas.join('')}</div>`;
}
