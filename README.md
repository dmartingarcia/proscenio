# proscenio

Presentaciones en HTML a partir de markdown y YAML. Un fichero `.md` por diapositiva, un `deck.yml` para la configuración global, y una salida estática (`dist/`) con consola del presentador, reloj con presupuesto de tiempo, notas, voz en off, subtítulos y fondos animados.

## Uso

```
npm install
node bin/proscenio.mjs dev example      # servidor con reconstrucción al guardar
node bin/proscenio.mjs build example    # genera example/dist
node bin/proscenio.mjs tipos            # lista los tipos de diapositiva
```

Vista del público: `/`. Consola del presentador: `/?presentador` (se sincronizan solas). Tecla `?` para la ayuda.

## Estructura de un proyecto

```
mi-charla/
  deck.yml
  slides/01-portada.md, 02-...
  assets/            (se copia tal cual a dist/assets)
```

## deck.yml

| Clave | Qué hace |
|---|---|
| `titulo`, `pie`, `idioma` | Título de la pestaña, pie de cada diapositiva, idioma HTML |
| `logo`, `favicon` | Rutas dentro de `assets/` |
| `diapositivas` | Lista opcional de ficheros para fijar el orden (por defecto, alfabético) |
| `minutos_por_defecto` | Duración si una diapositiva no define `minutos` |
| `tema` | `fondo`, `fondo2`, `acento`, `acento2`, `acento3`, `aviso`, `ok`, `error`, `texto`, `fuente`, `fuentes_url` |
| `fondo` | `por_defecto: [escenas]` y `palabras: [...]` para la escena `codes` |
| `canal`, `noindex`, `carpeta`, `assets` | Avanzado |

## Diapositiva

```markdown
---
tipo: tarjetas
kicker: Etiqueta superior
titulo: Título con **acento degradado**
minutos: 1
pasos: true
fondo: [docs, codes]
notas: |
  Lo que dirás (también alimenta voz y subtítulos).
items: [...]
---

Markdown libre debajo.
```

### Tipos

| tipo | Datos |
|---|---|
| `portada`, `cierre` | `titulo`, `subtitulo`, `izquierda`, `derecha` (markdown) |
| `seccion` | `titulo`, `subtitulo` |
| `contenido` | solo el cuerpo markdown |
| `columnas` | cuerpo con `::: columnas` y `\|\|\|` entre columnas |
| `tarjetas` | `items: [{icono, color, titulo, texto, lista}]`, `cols` |
| `kpis` | `items: [{valor, etiqueta, nota}]` (los números cuentan al aparecer) |
| `comparar` | `items: [{icono, titulo, subtitulo, cifras: [{valor, etiqueta, color}], texto, lista}]` |
| `barras` | `items: [{etiqueta, sub, valor, texto, destacar}]`, `max` |
| `flujo` | `items: [{icono, color, titulo, texto}]` |
| `imagen` | `imagen: {src, pie, alto}` |
| `video` | `src`, `poster` |
| `cita` | `cita`, `autor` |

`pasos: true` revela los elementos de uno en uno con → ; `pasos_texto: true` hace lo mismo con los párrafos del cuerpo. En cualquier elemento, `paso: true` lo revela individualmente.

### Componentes dentro del cuerpo

Cualquier tipo admite bloques `::: nombre` con YAML dentro (o markdown, en `columnas`):

`tarjetas`, `kpis`, `barras`, `flujo`, `comparar`, `chips`, `enlaces`, `imagen`, `video`, `destacado`, `columnas`. Atributos en la apertura: `::: tarjetas cols=2 pasos`.

### Marcas en el texto

- `**x**` en un título: degradado. Fuera del título: negrita.
- `[x]{.amb}` `{.ok}` `{.bad}` `{.mut}` `{.grad}`: colores.
- `A -> B`: flecha. `:check:`: icono en línea.
- Iconos: file cpu steth clip book search monitor server pen db scale box zap shield trash sliders chart lock globe refresh x check arrow euro clock tv vol max net alert activity stream.
- Escenas de fondo: ecg cross codes molecules docs pills cells net.

Los cuadros en paralelo tienen siempre la misma altura.

## Salidas extra

`dist/guion.json`, `guion.srt` y `guion.vtt` se generan a partir de `notas` y `minutos`.
