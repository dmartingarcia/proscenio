import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import YAML from 'yaml';
import { COMPONENTES, esDato, inline, titulo, markdown, svg } from './componentes.mjs';
import { SIMBOLOS } from './iconos.mjs';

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
  fuente: 'Inter',
  fuentes_url: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap',
};
const BASE = { acento: '#2fe0cf', aviso: '#ffb92e', ok: '#6be28f', error: '#ff7a90' };

const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)).join(',');

function recolorear(texto, tema) {
  let t = texto;
  for (const k of Object.keys(BASE)) {
    if (tema[k].toLowerCase() === BASE[k]) continue;
    t = t.replaceAll(BASE[k], tema[k]).replaceAll(rgb(BASE[k]), rgb(tema[k]));
  }
  return t;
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
  const f = COMPONENTES[c.nombre];
  if (!f) throw new Error(`${ctx}: componente desconocido "${c.nombre}"`);
  const txt = c.lineas.join('\n');
  if (c.nombre === 'columnas') return f(txt.split(/^\|\|\|$/m).map((s) => s.trim()), c.attrs);
  const datos = YAML.parse(txt);
  if (datos == null) throw new Error(`${ctx}: el bloque "${c.nombre}" está vacío`);
  return f(datos, c.attrs);
}

function renderCuerpo(cuerpo, ctx, pasosTexto) {
  return bloques(cuerpo)
    .map((b) => (b.md ? `<div class="prosa${pasosTexto ? ' step' : ''}">${markdown(b.md)}</div>` : renderCont(b, ctx)))
    .join('\n');
}

const DATOS_FM = {
  tarjetas: (fm) => COMPONENTES.tarjetas(fm.items, { cols: fm.cols, pasos: fm.pasos }),
  kpis: (fm) => COMPONENTES.kpis(fm.items, { pasos: fm.pasos }),
  barras: (fm) => COMPONENTES.barras(fm.items, { max: fm.max }),
  flujo: (fm) => COMPONENTES.flujo(fm.items, { pasos: fm.pasos }),
  comparar: (fm) => COMPONENTES.comparar(fm.items, { pasos: fm.pasos }),
  chips: (fm) => COMPONENTES.chips(fm.items, { pasos: fm.pasos }),
  imagen: (fm) => COMPONENTES.imagen(fm.imagen ?? { src: fm.src, pie: fm.pie, alt: fm.alt }),
  video: (fm) => COMPONENTES.video(fm.video ?? { src: fm.src, poster: fm.poster }),
};

export const TIPOS = ['portada', 'seccion', 'contenido', 'columnas', 'tarjetas', 'kpis', 'comparar', 'barras', 'flujo', 'imagen', 'video', 'cita', 'cierre'];

function slide(fm, cuerpo, deck, ctx) {
  const tipo = fm.tipo ?? 'contenido';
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
  } else if (tipo === 'video') {
    html = `${h2 ? kicker + h2 : ''}${centro(DATOS_FM.video(fm) + extra)}`;
  } else if (tipo === 'columnas' || tipo === 'contenido') {
    html = `${kicker}${h2}${centro(extra)}`;
  } else {
    if (!fm.items && !['imagen'].includes(tipo)) throw new Error(`${ctx}: el tipo "${tipo}" necesita "items"`);
    html = `${kicker}${h2}${centro(DATOS_FM[tipo](fm) + extra)}`;
  }
  const clases = ['slide', `t-${tipo}`, fm.alinear === 'arriba' ? 'top' : ''].filter(Boolean).join(' ');
  return `<section class="${clases}">${html}</section>`;
}

const plano = (s) => String(s ?? '').replace(/\[([^\]]+)\]\{[^}]*\}/g, '$1').replace(/[*_`]/g, '').replace(/\s+/g, ' ').trim();

function cargarDeck(dir) {
  const f = path.join(dir, 'deck.yml');
  if (!fs.existsSync(f)) throw new Error(`no existe ${f}`);
  const deck = YAML.parse(fs.readFileSync(f, 'utf8')) ?? {};
  const sd = path.join(dir, deck.carpeta ?? 'slides');
  const nombres = deck.diapositivas ?? fs.readdirSync(sd).filter((x) => x.endsWith('.md')).sort();
  const slides = nombres.map((n) => {
    const ruta = path.join(sd, n);
    const { fm, cuerpo } = frontMatter(fs.readFileSync(ruta, 'utf8'));
    return { n, fm, cuerpo };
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
  const tema = { ...TEMA, ...(deck.tema ?? {}) };
  const secciones = slides.map((s) => slide(s.fm, s.cuerpo, deck, s.n));
  const plan = slides.map((s) => [Number(s.fm.minutos ?? deck.minutos_por_defecto ?? 1), plano(s.fm.nombre ?? s.fm.kicker ?? s.fm.titulo ?? s.n)]);
  const guion = slides.map((s, k) => ({ titulo: plan[k][1], minutos: plan[k][0], texto: String(s.fm.notas ?? '').trim() }));
  const cfg = {
    plan,
    notas: guion,
    canal: deck.canal ?? `proscenio-${plano(deck.titulo).toLowerCase().replace(/\W+/g, '-')}`,
    codigos: deck.fondo?.palabras ?? ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
    escenas: slides.map((s) => s.fm.fondo ?? deck.fondo?.por_defecto ?? ['cross']),
  };
  const vars = `:root{--bg:${tema.fondo};--bg2:${tema.fondo2};--cyan:${tema.acento};--ind:${tema.acento2};--vio:${tema.acento3};--amb:${tema.aviso};--ok:${tema.ok};--bad:${tema.error};--txt:${tema.texto};--glow1:${tema.acento}33;--glow2:${tema.acento2}2a}
html,body{font-family:"${tema.fuente}","SF Pro Display",system-ui,-apple-system,"Segoe UI",sans-serif}`;
  let css = leer('style.css') + '\n' + leer('componentes.css') + '\n' + leer('extra.css');
  css = recolorear(css, tema);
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
