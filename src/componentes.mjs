import MarkdownIt from 'markdown-it';
import { ICONOS } from './iconos.mjs';
import { lineas, tarta } from './graficas.mjs';

const md = new MarkdownIt({ html: true, breaks: false });
const COLORES = { c: '', a: 'a', o: 'o', b: 'b' };
const colorDe = (c) => (c in COLORES ? COLORES[c] : /^[\w-]+$/.test(String(c ?? '')) ? c : '');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export const svg = (n, extra = '') => `<svg class="ic ${extra}"><use href="#i-${n}"/></svg>`;

const aplicarMarcas = (s) =>
  s
    .replace(/\[([^\]]+)\]\{((?:\.[\w-]+\s*)+)\}/g, (m, t, c) => `<span class="${c.replace(/\./g, ' ').trim().replace(/\s+/g, ' ')}">${t}</span>`)
    .replace(/\[([^\]]+)\]\{(#[0-9a-fA-F]{6})\}/g, '<span style="color:$2">$1</span>')
    .replace(/ -> /g, ` ${svg('arrow', 'ar')} `)
    .replace(/:([a-z0-9-]+):/g, (m, n) => (ICONOS[n] ? svg(n) : m));

const marcas = (s) => s.split(/(<code[^>]*>[\s\S]*?<\/code>)/).map((t, k) => (k % 2 ? t : aplicarMarcas(t))).join('');

export const inline = (s) => (s == null ? '' : marcas(md.renderInline(String(s))));
export const bloque = (s) => (s == null ? '' : marcas(md.render(String(s))));
export const titulo = (s) => inline(s).replace(/<strong>(.*?)<\/strong>/g, '<span class="grad">$1</span>');

const paso = (it, attrs) => (it.paso || attrs.pasos ? ' step' : '');
const icono = (it, sm = '') =>
  it.icono ? `<div class="ib ${colorDe(it.color)} ${sm}">${svg(it.icono)}</div>` : '';
const lista = (xs) => (xs?.length ? `<ul class="bl">${xs.map((x) => `<li>${inline(x)}</li>`).join('')}</ul>` : '');
const lis = (v) => (Array.isArray(v) ? v : v ? [v] : []);

export const COMPONENTES = {
  lineas,
  tarta,
  tarjetas(items, a) {
    const cols = Number(a.cols) || Math.min(items.length, 4);
    return `<div class="cards" style="--cols:${cols}">${items
      .map(
        (it) =>
          `<div class="card${paso(it, a)} ${it.color ? 'tone-' + it.color : ''}" style="text-align:${it.alinear ?? 'center'}">${icono(it)}${
            it.titulo ? `<h3>${inline(it.titulo)}</h3>` : ''
          }${it.texto ? `<div class="txt">${bloque(it.texto)}</div>` : ''}${lista(it.lista)}</div>`,
      )
      .join('')}</div>`;
  },
  kpis(items, a) {
    return `<div class="row kpis">${items
      .map(
        (it) =>
          `<div class="card kpi${paso(it, a)}"><div class="big ${it.color ? colorDe(it.color) + ' solid' : 'grad'}">${esc(it.valor)}</div><div class="lab">${inline(it.etiqueta)}</div>${
            it.nota ? `<div class="mut nota">${inline(it.nota)}</div>` : ''
          }</div>`,
      )
      .join('')}</div>`;
  },
  barras(items, a) {
    const max = Number(a.max) || Math.max(...items.map((i) => Number(i.valor))) / 0.92;
    return `<div class="bars" data-max="${max}">${items
      .map(
        (it) =>
          `<div class="br${it.destacar ? ' hl' : ''}" data-v="${it.valor}"><span>${inline(it.etiqueta)}${
            it.sub ? `<small>${inline(it.sub)}</small>` : ''
          }</span><div class="t"><div class="f"></div></div><span class="v">${esc(it.texto ?? it.valor)}</span></div>`,
      )
      .join('')}</div>`;
  },
  flujo(items, a) {
    return `<div class="flow${a.pasos ? ' step' : ''}">${items
      .map(
        (it, k) =>
          `${k ? `<div class="arrow">${it.enlace ? `<small>${inline(it.enlace)}</small>` : ''}${svg('arrow')}</div>` : ''}<div class="node ${it.color ? 'tone-' + it.color : ''}">${icono(it)}<b>${inline(it.titulo)}</b>${
            it.texto ? `<span>${inline(it.texto)}</span>` : ''
          }</div>`,
      )
      .join('')}</div>`;
  },
  comparar(items, a) {
    return `<div class="compare${a.pasos ? ' step' : ''}">${items
      .map(
        (it) =>
          `<div class="card ${it.color ? 'tone-' + it.color : ''}"><h3>${it.icono ? svg(it.icono) : ''}${inline(it.titulo)}</h3>${
            it.subtitulo ? `<p class="mut sub">${inline(it.subtitulo)}</p>` : ''
          }${
            it.cifras
              ? `<div class="mini">${it.cifras
                  .map((c) => `<div><b class="${c.color ?? ''}">${esc(c.valor)}</b><span>${inline(c.etiqueta)}</span></div>`)
                  .join('')}</div>`
              : ''
          }${it.texto ? `<div class="txt">${bloque(it.texto)}</div>` : ''}${lista(it.lista)}</div>`,
      )
      .join('')}</div>`;
  },
  chips(items, a) {
    return `<div class="chips${a.pasos ? ' step' : ''}">${items
      .map((it) => {
        const o = typeof it === 'string' ? { texto: it } : it;
        return `<span class="pill ${o.color ?? 'c'}">${inline(o.texto)}</span>`;
      })
      .join('')}</div>`;
  },
  enlaces(items) {
    return `<div class="links">${items
      .map(
        (it) =>
          `<a href="${esc(it.url)}" target="_blank" rel="noopener">${esc(it.texto ?? it.url)}${it.sub ? `<small>${esc(it.sub)}</small>` : ''}</a>`,
      )
      .join('')}</div>`;
  },
  imagen(it) {
    return `<figure class="fig${it.paso ? ' step' : ''}"><img class="shot" src="${esc(it.src)}" alt="${esc(it.alt ?? '')}"${
      it.alto ? ` style="max-height:${it.alto}px;object-fit:contain"` : ''
    }>${it.pie ? `<figcaption class="mut">${inline(it.pie)}</figcaption>` : ''}</figure>`;
  },
  video(it) {
    return `<div class="vid"><video src="${esc(it.src)}"${it.poster ? ` poster="${esc(it.poster)}"` : ''} controls muted preload="metadata"${
      it.auto === false ? '' : ' data-auto'
    }></video></div>`;
  },
  destacado(it) {
    return `<div class="card callout${it.paso ? ' step' : ''} ${it.color ? 'tone-' + it.color : ''}">${it.titulo ? `<h3>${inline(it.titulo)}</h3>` : ''}${bloque(it.texto)}</div>`;
  },
  columnas(partes, a) {
    return `<div class="cols" style="--cols:${partes.length}">${partes
      .map((p) => `<div class="card col-md${a.pasos ? ' step' : ''}">${bloque(p)}</div>`)
      .join('')}</div>`;
  },
};

const DATOS = new Set(['tarjetas', 'kpis', 'barras', 'flujo', 'comparar', 'chips', 'enlaces', 'imagen', 'video', 'destacado']);
export const esDato = (n) => DATOS.has(n);
export { bloque as markdown };
