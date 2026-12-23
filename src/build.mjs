import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import { COMPONENTES, esDato, inline, titulo, markdown, svg } from './componentes.mjs';
import { SIMBOLOS } from './iconos.mjs';
import { TEMAS } from './temas.mjs';
import { grid } from './grid.mjs';

const AQUI = path.dirname(fileURLToPath(import.meta.url));
const leer = (f) => fs.readFileSync(path.join(AQUI, 'runtime', f), 'utf8');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

const TEMA = {
  fondo: '#041216',
  fondo2: '#08242c',
  acento: '#2fe0cf',
  acento2: '#7ff0c4',
  acento3: '#c4f8da',
  aviso: '#ffb92e',
  ok: '#6be28f',
  error: '#ff7a90',
  texto: '#f7f9ff',
  suave: '#b4ccd0',
  fuente: 'Inter',
  fuentes_url: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap',
};
const BASE = {
  fondo: '#041216', fondo2: '#08242c', acento: '#2fe0cf', acento2: '#7ff0c4', acento3: '#c4f8da',
  aviso: '#ffb92e', ok: '#6be28f', error: '#ff7a90', texto: '#f7f9ff', suave: '#b4ccd0',
};

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(',');

function recolorear(texto, tema) {
  const mapa = new Map();
  for (const k of Object.keys(BASE)) {
    const nuevo = String(tema[k] ?? BASE[k]);
    if (nuevo.toLowerCase() === BASE[k]) continue;
    mapa.set(BASE[k], nuevo);
    if (/^#[0-9a-f]{6}$/i.test(nuevo)) mapa.set(rgb(BASE[k]), rgb(nuevo));
  }
  if (!mapa.size) return texto;
  const re = new RegExp([...mapa.keys()].map((x) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'gi');
  return texto.replace(re, (m) => mapa.get(m.toLowerCase()));
}

const ALIAS = { cyan: 'acento', amb: 'aviso', bad: 'error', c: 'acento', a: 'aviso', o: 'ok', b: 'error' };

function paleta(tema) {
  const p = { acento: tema.acento, acento2: tema.acento2, acento3: tema.acento3, aviso: tema.aviso, ok: tema.ok, error: tema.error };
  for (const [n, v] of Object.entries(tema.colores ?? {})) if (/^[\w-]+$/.test(n) && HEX.test(String(v))) p[n] = v;
  return p;
}

const HEX = /^#[0-9a-f]{6}$/i;

function resolverColor(tema, v, ctx) {
  const p = paleta(tema);
  const k = p[v] ? v : ALIAS[v];
  if (p[k]) return p[k];
  if (HEX.test(String(v))) return v;
  throw new Error(`${ctx}: color desconocido "${v}" (usa un nombre de la paleta: ${Object.keys(p).join(', ')}, o un hex #rrggbb)`);
}

const VARIABLES = { fondo: '--bg', fondo2: '--bg2', acento: '--cyan', acento2: '--ind', acento3: '--vio', aviso: '--amb', ok: '--ok', error: '--bad', texto: '--txt', suave: '--mut' };
const mezcla = (variable, p) => `color-mix(in srgb,var(${variable}) ${Math.round(p * 1000) / 10}%,transparent)`;

// Sustituye los colores fijos de la hoja de estilos por variables.
function aVariables(css) {
  for (const [clave, v] of Object.entries(VARIABLES)) {
    const hex = BASE[clave];
    css = css
      .replace(new RegExp(`${hex}([0-9a-f]{2})?(?![0-9a-f])`, 'gi'), (m, a) => (a ? mezcla(v, parseInt(a, 16) / 255) : `var(${v})`))
      .replace(new RegExp(`rgba\\(${rgb(hex)},\\s*([\\d.]+)\\)`, 'g'), (m, a) => mezcla(v, Number(a)));
  }
  return css;
}

function valores(tema) {
  const out = {};
  for (const [clave, v] of Object.entries(VARIABLES)) out[v] = tema[clave];
  for (const [n, v] of Object.entries(paleta(tema))) out[`--c-${n}`] = v;
  out['--glow1'] = `${tema.acento}33`;
  out['--glow2'] = `${tema.acento2}2a`;
  return out;
}

function coloresPropios(nombres) {
  const estilos = (clase, n) => {
    const c = `--c-${n}`;
    return `.marca-${clase}{background:linear-gradient(transparent 58%,${mezcla(c, 0.4)} 58%);padding:0 .1em;border-radius:.15em;-webkit-box-decoration-break:clone;box-decoration-break:clone}`
      + `.fondo-${clase}{background:${mezcla(c, 0.19)};padding:.02em .25em;border-radius:.28em;-webkit-box-decoration-break:clone;box-decoration-break:clone}`;
  };
  const cls = nombres.map((n) => {
    const c = `--c-${n}`;
    const v = `var(${c})`;
    return estilos(n, n) + `.${n}{color:${v}}.pill.${n}{border-color:${mezcla(c, 0.67)};color:${v};background:${mezcla(c, 0.08)}}`
      + `.ib.${n}{color:${v};background:linear-gradient(145deg,${mezcla(c, 0.2)},${mezcla(c, 0.05)});border-color:${mezcla(c, 0.53)};box-shadow:inset 0 0 0 1.5px ${mezcla(c, 0.47)},0 12px 30px #0006,0 0 40px ${mezcla(c, 0.13)}}`
      + `.card.tone-${n},.node.tone-${n}{border-color:${mezcla(c, 0.67)};background:${mezcla(c, 0.08)}}`;
  });
  const alias = Object.entries(ALIAS).filter(([a]) => a.length > 1).map(([a, n]) => estilos(a, n));
  return [...cls, ...alias].join('\n');
}

function temaDe(deck, fm, ctx) {
  const global = { ...TEMA, ...TEMAS[deck.tema?.preset ?? 'oceano'], ...(deck.tema ?? {}) };
  if (!fm.tema) return global;
  const propio = typeof fm.tema === 'string' ? { preset: fm.tema } : fm.tema;
  if (propio.preset && !TEMAS[propio.preset]) throw new Error(`${ctx}: tema "${propio.preset}" desconocido (${Object.keys(TEMAS).join(', ')})`);
  const base = propio.preset ? { ...global, ...BASE, ...TEMAS[propio.preset] } : global;
  return { ...base, ...propio, colores: { ...global.colores, ...propio.colores } };
}

const MOTIVOS = path.join(AQUI, 'motivos');
const ESCENAS_INTEGRADAS = ['ecg', 'cross', 'codes', 'molecules', 'docs', 'pills', 'cells', 'net'];
const MODOS = ['flotar', 'caer', 'deriva', 'fijo'];

function leerSvg(dir, deck, o, tema, ctx) {
  let t;
  if (o.motivo) {
    const f = path.join(MOTIVOS, `${o.motivo}.svg`);
    if (!fs.existsSync(f)) {
      const lista = fs.readdirSync(MOTIVOS).map((x) => x.replace('.svg', '')).join(', ');
      throw new Error(`${ctx}: motivo "${o.motivo}" desconocido (motivos: ${lista})`);
    }
    t = fs.readFileSync(f, 'utf8');
  } else if (o.archivo) {
    const f = path.join(dir, o.archivo);
    if (!fs.existsSync(f)) throw new Error(`${ctx}: no existe ${o.archivo}`);
    t = fs.readFileSync(f, 'utf8');
  } else throw new Error(`${ctx}: hace falta "motivo" o "archivo"`);
  const hex = resolverColor(tema, o.color ?? 'acento', ctx);
  if (o.forzar) t = t.replace(/(fill|stroke)="(?!none)[^"]*"/g, `$1="${hex}"`);
  t = t.replaceAll('currentColor', hex);
  return t.replace(/<svg(?![^>]*xmlns=)/, '<svg xmlns="http://www.w3.org/2000/svg"');
}

const dataSvg = (t) => `data:image/svg+xml;charset=utf-8,${encodeURIComponent(t).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29')}`;

function motivosFondo(dir, deck, tema) {
  const out = {};
  for (const [n, o] of Object.entries(deck.fondos ?? {})) {
    const ctx = `deck.yml fondos.${n}`;
    if (ESCENAS_INTEGRADAS.includes(n)) throw new Error(`${ctx}: el nombre choca con una escena integrada`);
    const modo = o.modo ?? 'flotar';
    if (!MODOS.includes(modo)) throw new Error(`${ctx}: modo "${modo}" desconocido (${MODOS.join(', ')})`);
    out[n] = {
      svg: leerSvg(dir, deck, o, tema, ctx),
      modo,
      cantidad: Number(o.cantidad ?? 14),
      tamano: o.tamano ?? [40, 110],
      opacidad: Number(o.opacidad ?? 0.3),
      velocidad: Number(o.velocidad ?? 1),
      rotar: o.rotar !== false,
    };
  }
  return out;
}

function imagenFondo(spec, dir, deck, tema, ctx) {
  const o = typeof spec === 'string' ? { archivo: spec } : spec;
  const esSvg = o.motivo || /\.svg$/i.test(o.archivo ?? '');
  const url = esSvg ? dataSvg(leerSvg(dir, deck, o, tema, ctx)) : o.archivo;
  if (!url) throw new Error(`${ctx}: imagen_fondo necesita "archivo" o "motivo"`);
  const repetir = o.repetir ? 'repeat' : 'no-repeat';
  const tam = o.tamano ?? o.ajuste ?? 'cover';
  const estilo = `background-image:url('${String(url).replace(/'/g, '%27')}');opacity:${Number(o.opacidad ?? 0.35)};background-size:${tam};background-position:${o.posicion ?? 'center'};background-repeat:${repetir}`;
  return `<div class="bgimg" style="${estilo}"></div>`;
}

function frontMatter(src) {
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  return m ? { fm: YAML.parse(m[1]) ?? {}, cuerpo: m[2] } : { fm: {}, cuerpo: src };
}

function bloques(cuerpo) {
  const out = [];
  let buf = [];
  let cont = null;
  const vaciar = () => {
    const t = buf.join('\n').trim();
    if (t) out.push({ md: t });
    buf = [];
  };
  for (const l of cuerpo.split('\n')) {
    const ab = l.match(/^:::\s*([a-zñ]+)\s*(.*)$/i);
    if (!cont && ab) {
      vaciar();
      const attrs = {};
      for (const p of ab[2].split(/\s+/).filter(Boolean)) {
        const [k, v] = p.split('=');
        attrs[k] = v ?? true;
      }
      cont = { nombre: ab[1], attrs, lineas: [] };
    } else if (cont && l.trim() === ':::') {
      out.push(cont);
      cont = null;
    } else if (cont) cont.lineas.push(l);
    else buf.push(l);
  }
  vaciar();
  return out;
}

function renderCont(c, ctx) {
  const f = c.nombre === 'grid' ? rejilla : COMPONENTES[c.nombre];
  if (!f) throw new Error(`${ctx}: componente desconocido "${c.nombre}"`);
  const txt = c.lineas.join('\n');
  if (c.nombre === 'columnas') return f(txt.split(/^\|\|\|$/m).map((s) => s.trim()), c.attrs);
  const datos = YAML.parse(txt);
  if (datos == null) throw new Error(`${ctx}: el bloque "${c.nombre}" está vacío`);
  if (c.nombre === 'grid') return rejilla(datos, ctx);
  return con(ctx, () => f(datos, c.attrs));
}

function renderCuerpo(cuerpo, ctx, pasosTexto) {
  return bloques(cuerpo)
    .map((b) => (b.md ? `<div class="prosa${pasosTexto ? ' step' : ''}">${markdown(b.md)}</div>` : renderCont(b, ctx)))
    .join('\n');
}

const DATOS_FM = {
  lineas: (fm) => COMPONENTES.lineas(fm),
  tarta: (fm) => COMPONENTES.tarta(fm.items, { centro: fm.centro }),
  tarjetas: (fm) => COMPONENTES.tarjetas(fm.items, { cols: fm.cols, pasos: fm.pasos }),
  kpis: (fm) => COMPONENTES.kpis(fm.items, { pasos: fm.pasos }),
  barras: (fm) => COMPONENTES.barras(fm.items, { max: fm.max }),
  flujo: (fm) => COMPONENTES.flujo(fm.items, { pasos: fm.pasos }),
  comparar: (fm) => COMPONENTES.comparar(fm.items, { pasos: fm.pasos }),
  chips: (fm) => COMPONENTES.chips(fm.items, { pasos: fm.pasos }),
  imagen: (fm) => COMPONENTES.imagen(fm.imagen ?? { src: fm.src, pie: fm.pie, alt: fm.alt }),
  video: (fm) => COMPONENTES.video(fm.video ?? { src: fm.src, poster: fm.poster }),
};

export const TIPOS = ['portada', 'seccion', 'contenido', 'columnas', 'tarjetas', 'kpis', 'comparar', 'barras', 'flujo', 'dividido', 'imagen', 'video', 'cita', 'grid', 'lineas', 'tarta', 'cierre'];

let CTX = null;

// Añade dónde ha fallado a los errores de los componentes.
function con(ctx, f) {
  try {
    return f();
  } catch (e) {
    throw e.message.startsWith(ctx) ? e : new Error(`${ctx}: ${e.message}`);
  }
}

function rejilla(spec, ctx) {
  const svgColoreado = (o, c) => dataSvg(leerSvg(CTX.dir, CTX.deck, o, CTX.tema, c));
  return con(ctx, () => grid(spec, ctx, { svgColoreado, colores: [...Object.keys(paleta(CTX.tema)), ...Object.keys(ALIAS)] }));
}

function lado(l, ctx) {
  if (!l) throw new Error(`${ctx}: el tipo "dividido" necesita "lado_a" y "lado_b"`);
  if (l.componente === 'texto') return `<div class="card prosa">${markdown(l.texto)}</div>`;
  if (l.componente === 'grid') return rejilla(l, ctx);
  const f = COMPONENTES[l.componente];
  if (!f) throw new Error(`${ctx}: componente "${l.componente}" desconocido en un lado de "dividido"`);
  return con(ctx, () => f(l.items ?? l.datos ?? l, l));
}

function fuenteYaml(fuente) {
  const lineas = fuente.trim().split('\n');
  const columnas = lineas.length > 28 ? 2 : 1;
  const porColumna = Math.ceil(lineas.length / columnas) + 2;
  const letra = Math.max(13, Math.min(26, Math.floor(820 / (porColumna * 1.4))));
  return `<div class="fuente-yaml step"><small>Así se escribe</small><pre style="font-size:${letra}px;columns:${columnas}">${esc(fuente.trim()).replace(/>/g, '&gt;')}</pre></div>`;
}

function slide(fm, cuerpo, deck, ctx, fuente) {
  const tipo = fm.tipo ?? (fm.bloques || Array.isArray(fm.pasos) ? 'grid' : 'contenido');
  if (Array.isArray(fm.pasos) && tipo !== 'grid') throw new Error(`${ctx}: "pasos" como lista solo vale en el tipo "grid" (en "${tipo}" usa pasos: true)`);
  if (!TIPOS.includes(tipo)) throw new Error(`${ctx}: tipo "${tipo}" desconocido (${TIPOS.join(', ')})`);
  const extra = renderCuerpo(cuerpo, ctx, fm.pasos_texto);
  const kicker = fm.kicker ? `<div class="kicker">${inline(fm.kicker)}</div>` : '';
  const pie = (fm.izquierda || fm.derecha)
    ? `<div class="row bottom"><div>${fm.izquierda ? markdown(fm.izquierda) : ''}</div><div class="right">${fm.derecha ? markdown(fm.derecha) : ''}</div></div>`
    : '';
  const logo = deck.logo ? `<img class="logo" src="${esc(deck.logo)}" alt="">` : '';
  const cab = `<div class="row" style="align-items:center;gap:26px">${logo}${kicker}</div>`;
  const h2 = fm.titulo ? `<h2>${titulo(fm.titulo)}</h2>` : '';
  const centro = (x) => `<div class="grow body">${x}</div>`;
  let html;
  if (tipo === 'portada' || tipo === 'cierre') {
    html = `${cab}<div class="col grow" style="justify-content:center"><h1>${titulo(fm.titulo ?? deck.titulo)}</h1>${
      fm.subtitulo ? `<p class="subt">${inline(fm.subtitulo)}</p>` : ''
    }${extra ? `<div class="after">${extra}</div>` : ''}</div>${pie}`;
  } else if (tipo === 'seccion') {
    html = `<div class="col grow center sec">${kicker}<h1>${titulo(fm.titulo)}</h1>${fm.subtitulo ? `<p class="subt">${inline(fm.subtitulo)}</p>` : ''}${extra}</div>`;
  } else if (tipo === 'cita') {
    html = `<div class="col grow center quote">${kicker}<blockquote>${inline(fm.cita)}</blockquote>${fm.autor ? `<p class="mut">${inline(fm.autor)}</p>` : ''}${extra}</div>`;
  } else if (tipo === 'grid') {
    html = `${kicker}${h2}${centro(rejilla(fm, ctx) + extra)}`;
  } else if (tipo === 'video') {
    html = `${h2 ? kicker + h2 : ''}${centro(DATOS_FM.video(fm) + extra)}`;
  } else if (tipo === 'dividido') {
    const [pa, pb] = fm.proporcion ?? [1, 1];
    html = `${kicker}${h2}${centro(`<div class="split"><div class="lado" style="flex:${pa} 1 0">${lado(fm.lado_a, ctx)}</div><div class="lado" style="flex:${pb} 1 0">${lado(fm.lado_b, ctx)}</div></div>${extra}`)}`;
  } else if (tipo === 'columnas' || tipo === 'contenido') {
    html = `${kicker}${h2}${centro(extra)}`;
  } else {
    if (!fm.items && !['imagen', 'lineas'].includes(tipo)) throw new Error(`${ctx}: el tipo "${tipo}" necesita "items"`);
    html = `${kicker}${h2}${centro(con(ctx, () => DATOS_FM[tipo](fm)) + extra)}`;
  }
  const fondoSlide = fm.imagen_fondo ? imagenFondo(fm.imagen_fondo, CTX.dir, deck, CTX.tema, ctx) : '';
  const clases = ['slide', `t-${tipo}`, fm.alinear === 'arriba' ? 'top' : ''].filter(Boolean).join(' ');
  const yaml = (fm.ver_yaml ?? deck.ver_yaml) ? fuenteYaml(fuente) : '';
  const fijo = (fm.ajustar ?? deck.ajustar) === false ? ' data-ajustar="no"' : '';
  return `<section class="${clases}"${fijo}>${fondoSlide}${html}${yaml}</section>`;
}

const plano = (s) => String(s ?? '').replace(/\[([^\]]+)\]\{[^}]*\}/g, '$1').replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();

function cargarDeck(dir) {
  const f = path.join(dir, 'deck.yml');
  if (!fs.existsSync(f)) throw new Error(`no existe ${f}`);
  const deck = YAML.parse(fs.readFileSync(f, 'utf8')) ?? {};
  const sd = path.join(dir, deck.carpeta ?? 'slides');
  const entradas = deck.diapositivas ?? fs.readdirSync(sd).filter((x) => /\.(md|ya?ml)$/.test(x)).sort();
  const slides = entradas.map((e, k) => {
    // Una diapositiva puede ser un fichero (.md o .yml) o un objeto escrito dentro de deck.yml.
    if (e && typeof e === 'object') {
      const { cuerpo = '', ...fm } = e;
      return { n: `deck.yml diapositivas[${k + 1}]`, fm, cuerpo, fuente: YAML.stringify([e], { lineWidth: 0 }) };
    }
    const fuente = fs.readFileSync(path.join(sd, e), 'utf8');
    if (/\.ya?ml$/.test(e)) {
      const { cuerpo = '', ...fm } = YAML.parse(fuente) ?? {};
      return { n: e, fm, cuerpo, fuente };
    }
    const { fm, cuerpo } = frontMatter(fuente);
    return { n: e, fm, cuerpo, fuente };
  });
  return { deck, slides };
}

export function cues(guion, ini = 1.5, fin = 0.05) {
  let t0 = 0;
  const out = [];
  for (const d of guion) {
    const dur = d.minutos * 60;
    const util = dur * (1 - fin) - ini;
    const fs_ = (d.texto ?? '').trim().split(/(?<=[.!?])\s+/).filter(Boolean);
    const total = fs_.reduce((a, f) => a + f.length, 0) || 1;
    let t = t0 + ini;
    for (const f of fs_) {
      const e = t + (util * f.length) / total;
      out.push({ ini: t, fin: e, texto: f });
      t = e;
    }
    t0 += dur;
  }
  return out;
}

const p2 = (n, w = 2) => String(n).padStart(w, '0');
const ts = (s, sep) => {
  const ms = Math.round(s * 1000);
  return `${p2(Math.floor(ms / 3600000))}:${p2(Math.floor(ms / 60000) % 60)}:${p2(Math.floor(ms / 1000) % 60)}${sep}${p2(ms % 1000, 3)}`;
};

export function construir(dir, salida = path.join(dir, 'dist')) {
  const { deck, slides } = cargarDeck(dir);
  for (const e of deck.fondo?.por_defecto ?? []) if (!ESCENAS_INTEGRADAS.includes(e) && !(e in (deck.fondos ?? {}))) throw new Error(`deck.yml: fondo.por_defecto usa la escena desconocida "${e}"`);
  const nombreTema = deck.tema?.preset ?? 'oceano';
  if (!TEMAS[nombreTema]) throw new Error(`deck.yml: tema.preset "${nombreTema}" desconocido (${Object.keys(TEMAS).join(', ')})`);
  const tema = { ...TEMA, ...TEMAS[nombreTema], ...(deck.tema ?? {}) };
  CTX = { dir, tema, deck };
  const motivos = motivosFondo(dir, deck, tema);
  const conocidas = new Set([...ESCENAS_INTEGRADAS, ...Object.keys(motivos)]);
  for (const s of slides) {
    for (const e of s.fm.fondo ?? []) if (!conocidas.has(e)) throw new Error(`${s.n}: escena de fondo "${e}" desconocida (${[...conocidas].join(', ')})`);
  }
  const temas = slides.map((s) => temaDe(deck, s.fm, s.n));
  const secciones = slides.map((s, k) => {
    CTX.tema = temas[k];
    return slide(s.fm, s.cuerpo, deck, s.n, s.fuente);
  });
  CTX.tema = tema;
  const nombresColor = [...new Set(temas.concat(tema).flatMap((t) => Object.keys(paleta(t))))];
  const plan = slides.map((s) => [Number(s.fm.minutos ?? deck.minutos_por_defecto ?? 1), plano(s.fm.nombre ?? s.fm.kicker ?? s.fm.titulo ?? s.n)]);
  const guion = slides.map((s, k) => ({ titulo: plan[k][1], minutos: plan[k][0], texto: String(s.fm.notas ?? '').trim() }));
  const cfg = {
    plan,
    notas: guion,
    canal: deck.canal ?? `proscenio-${plano(deck.titulo).toLowerCase().replace(/\W+/g, '-')}`,
    codigos: deck.fondo?.palabras ?? ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
    motivos,
    temas: slides.map((s, k) => (s.fm.tema ? valores(temas[k]) : null)),
    escenas: slides.map((s) => s.fm.fondo ?? deck.fondo?.por_defecto ?? ['cross']),
  };
  const fd = deck.fondo ?? {};
  const fondoVars = (fd.imagen ? `;--bgimg:url("${String(fd.imagen).replace(/["\\]/g, '')}")` : '')
    + (fd.opacidad != null ? `;--fxop:${Number(fd.opacidad)}` : '')
    + (fd.desenfoque != null ? `;--fxblur:${Number(fd.desenfoque)}px` : '');
  // Un color que solo definen algunas diapositivas necesita un valor por defecto.
  const porDefecto = Object.assign({}, ...temas.map(valores), valores(tema));
  const vars = `:root{${Object.entries(porDefecto).map(([k, v]) => `${k}:${v}`).join(';')}${fondoVars}}
html,body{font-family:"${tema.fuente}","SF Pro Display",system-ui,-apple-system,"Segoe UI",sans-serif}`;
  let css = ['style.css', 'componentes.css', 'extra.css', 'grid.css', 'graficas.css'].map(leer).join('\n');
  css = aVariables(css) + '\n' + coloresPropios(nombresColor);
  const js = recolorear(leer('runtime.js'), tema);
  const fuentes = tema.fuentes_url ? `<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link rel="stylesheet" href="${esc(tema.fuentes_url)}">` : '';
  const html = leer('plantilla.html')
    .replaceAll('{{idioma}}', esc(deck.idioma ?? 'es'))
    .replaceAll('{{titulo}}', esc(plano(deck.titulo)))
    .replaceAll('{{pie}}', esc(plano(deck.pie ?? deck.titulo)))
    .replaceAll('{{favicon}}', deck.favicon ? `<link rel="icon" href="${esc(deck.favicon)}">` : '')
    .replaceAll('{{noindex}}', deck.noindex === false ? '' : '<meta name="robots" content="noindex,nofollow,noarchive">')
    .replaceAll('{{fuentes}}', fuentes)
    .replaceAll('{{simbolos}}', SIMBOLOS)
    .replaceAll('{{slides}}', secciones.join('\n'))
    .replaceAll('{{css}}', () => css + '\n' + vars)
    .replaceAll('{{cfg}}', () => JSON.stringify(cfg).replace(/</g, '\\u003c'))
    .replaceAll('{{js}}', () => js);
  fs.rmSync(salida, { recursive: true, force: true });
  fs.mkdirSync(salida, { recursive: true });
  fs.writeFileSync(path.join(salida, 'index.html'), html);
  const assets = path.join(dir, deck.assets ?? 'assets');
  if (fs.existsSync(assets)) fs.cpSync(assets, path.join(salida, path.basename(assets)), { recursive: true });
  fs.writeFileSync(path.join(salida, 'guion.json'), JSON.stringify({ duracion_total_s: plan.reduce((a, x) => a + x[0] * 60, 0), diapositivas: guion }, null, 1));
  const c = cues(guion);
  fs.writeFileSync(path.join(salida, 'guion.srt'), c.map((q, n) => `${n + 1}\n${ts(q.ini, ',')} --> ${ts(q.fin, ',')}\n${q.texto}\n`).join('\n'));
  fs.writeFileSync(path.join(salida, 'guion.vtt'), 'WEBVTT\n\n' + c.map((q) => `${ts(q.ini, '.')} --> ${ts(q.fin, '.')}\n${q.texto}\n`).join('\n'));
  return { salida, diapositivas: slides.length };
}
