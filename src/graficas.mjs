// Gráficas en SVG, generadas al construir. Sin librerías.
// Paleta categórica de orden fijo, comprobada para daltonismo sobre los fondos de todos los temas.
export const SERIES = ['#3987e5', '#d95926', '#199e70', '#c98500', '#d55181', '#008300'];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const num = (v) => Number(v).toLocaleString('es-ES', { maximumFractionDigits: 2 });
const colorSerie = (color, k) => {
  if (color == null) return SERIES[k];
  if (/^#[0-9a-f]{6}$/i.test(color)) return color;
  if (/^[\w-]+$/.test(color)) return `var(--c-${color})`;
  throw new Error(`color de serie no válido: "${color}"`);
};

function escala(min, max) {
  const bruto = (max - min || 1) / 4;
  const mag = 10 ** Math.floor(Math.log10(bruto));
  const paso = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((p) => p >= bruto);
  const a = Math.floor(min / paso) * paso;
  const b = Math.ceil(max / paso) * paso;
  const marcas = [];
  for (let v = a; v <= b + paso / 2; v += paso) marcas.push(Math.round(v * 1e6) / 1e6);
  return marcas;
}

export function lineas(d) {
  const series = d?.series;
  if (!Array.isArray(series) || !series.length || series.some((s) => !Array.isArray(s.valores))) {
    throw new Error('la gráfica "lineas" necesita "series: [{nombre, valores: [...]}]"');
  }
  if (series.length > SERIES.length) throw new Error(`la gráfica "lineas" admite ${SERIES.length} series como máximo`);
  const n = Math.max(...series.map((s) => s.valores.length));
  const x = d.etiquetas ?? Array.from({ length: n }, (_, k) => k + 1);
  const todos = series.flatMap((s) => s.valores).filter((v) => v != null).map(Number);
  if (!todos.length || todos.some(Number.isNaN)) throw new Error('la gráfica "lineas" tiene valores que no son números');
  const marcas = escala(Number(d.min ?? Math.min(0, ...todos)), Number(d.max ?? Math.max(...todos)));
  const [lo, hi] = [marcas[0], marcas.at(-1)];
  const rotular = series.length <= 4;
  const [W, H, izq, der, arr, aba] = [1000, 480, 90, rotular && series.length > 1 ? 170 : 30, 20, 50];
  const px = (k) => izq + (n === 1 ? 0.5 : k / (n - 1)) * (W - izq - der);
  const py = (v) => arr + (1 - (v - lo) / (hi - lo)) * (H - arr - aba);
  const u = d.unidad ? ` ${d.unidad}` : '';

  const rejilla = marcas
    .map((v) => `<line class="ejeg" x1="${izq}" x2="${W - der}" y1="${py(v)}" y2="${py(v)}"/><text class="eje" x="${izq - 14}" y="${py(v) + 7}" text-anchor="end">${num(v)}</text>`)
    .join('');
  const cada = Math.ceil(n / 10);
  const abscisas = x.slice(0, n)
    .map((t, k) => (k % cada ? '' : `<text class="eje" x="${px(k)}" y="${H - 14}" text-anchor="middle">${esc(t)}</text>`))
    .join('');
  const usadas = [];
  const trazos = series
    .map((s, i) => {
      const c = colorSerie(s.color, i);
      let abierto = false;
      const camino = s.valores
        .map((v, k) => {
          if (v == null) { abierto = false; return ''; }
          const cmd = `${abierto ? 'L' : 'M'}${px(k).toFixed(1)},${py(v).toFixed(1)}`;
          abierto = true;
          return cmd;
        })
        .join('');
      const puntos = s.valores
        .map((v, k) => (v == null ? '' : `<circle cx="${px(k).toFixed(1)}" cy="${py(v).toFixed(1)}" r="6" style="fill:${c}"><title>${esc(s.nombre ?? '')} · ${esc(x[k] ?? '')}: ${num(v)}${esc(u)}</title></circle>`))
        .join('');
      let rotulo = '';
      if (rotular && series.length > 1) {
        const k = s.valores.findLastIndex((v) => v != null);
        let y = py(s.valores[k]) + 7;
        while (usadas.some((o) => Math.abs(o - y) < 24)) y += 24;
        usadas.push(y);
        rotulo = `<text class="rot" x="${px(k) + 16}" y="${y}">${esc(s.nombre ?? '')}</text>`;
      }
      return `<path class="trazo" pathLength="1" d="${camino}" style="stroke:${c}"/>${puntos}${rotulo}`;
    })
    .join('');
  const leyenda = series.length > 1
    ? `<div class="leyenda">${series.map((s, i) => `<span><i style="background:${colorSerie(s.color, i)}"></i>${esc(s.nombre ?? `Serie ${i + 1}`)}</span>`).join('')}</div>`
    : '';
  return `<figure class="graf g-lineas">${leyenda}<svg viewBox="0 0 ${W} ${H}" role="img">${rejilla}${abscisas}${trazos}</svg>${d.unidad ? `<figcaption class="mut">${esc(d.unidad)}</figcaption>` : ''}</figure>`;
}

export function tarta(datos, attrs = {}) {
  const items = Array.isArray(datos) ? datos : datos?.items;
  const o = Array.isArray(datos) ? attrs : { ...attrs, ...datos };
  if (!Array.isArray(items) || !items.length) throw new Error('la gráfica "tarta" necesita "items: [{etiqueta, valor}]"');
  if (items.length > SERIES.length) throw new Error(`la gráfica "tarta" admite ${SERIES.length} porciones como máximo: agrupa el resto en "Otros" o usa "barras"`);
  const valores = items.map((i) => Number(i.valor));
  const total = valores.reduce((a, b) => a + b, 0);
  if (valores.some((v) => !(v >= 0)) || !total) throw new Error('la gráfica "tarta" necesita valores positivos');
  let ini = 0;
  const hueco = items.length > 1 ? 0.5 : 0;
  const arcos = items
    .map((it, k) => {
      const p = (valores[k] / total) * 100;
      const arco = `<circle class="porcion" cx="200" cy="200" r="150" pathLength="100" style="stroke:${colorSerie(it.color, k)}" stroke-dasharray="${Math.max(0, p - hueco)} ${100 - Math.max(0, p - hueco)}" stroke-dashoffset="${-ini}"><title>${esc(it.etiqueta)}: ${num(valores[k])} (${num(Math.round(p))} %)</title></circle>`;
      ini += p;
      return arco;
    })
    .join('');
  const centro = o.centro ? `<text class="centro" x="200" y="216" text-anchor="middle">${esc(o.centro)}</text>` : '';
  const leyenda = items
    .map((it, k) => `<li><i style="background:${colorSerie(it.color, k)}"></i><span>${esc(it.etiqueta)}</span><b>${num(valores[k])}</b><em>${num(Math.round((valores[k] / total) * 100))} %</em></li>`)
    .join('');
  return `<figure class="graf g-tarta"><svg viewBox="0 0 400 400" role="img"><g transform="rotate(-90 200 200)">${arcos}</g>${centro}</svg><ul>${leyenda}</ul></figure>`;
}
