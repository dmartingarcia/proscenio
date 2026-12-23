# Configuration reference

Everything you can put in a proscenio deck. For a tour, start with the [README](../README.md).

Keys are in Spanish; each one is explained here in English. The slide and deck examples here are built by the test suite.

- [Deck folder](#deck-folder)
- [deck.yml](#deckyml)
- [Slide files](#slide-files)
- [Common slide options](#common-slide-options)
- [Slide types](#slide-types)
- [The grid](#the-grid)
- [Charts](#charts)
- [Fitting content](#fitting-content)
- [Export and check](#export-and-check)
- [Components inside Markdown](#components-inside-markdown)
- [Steps](#steps)
- [Text formatting](#text-formatting)
- [Theme and colours](#theme-and-colours)
- [Backgrounds](#backgrounds)
- [Icons](#icons)
- [Timing, notes and voice-over](#timing-notes-and-voice-over)
- [Command line](#command-line)
- [Errors](#errors)

---

## Deck folder

```text
my-talk/
├── deck.yml       required
├── slides/        one file per slide, sorted by name (not needed if slides are inline)
└── assets/        images, videos, SVGs; copied to dist/
```

Paths inside the deck (`assets/…`) are relative to the deck folder.

## deck.yml

Only `titulo` is really needed.

<!-- deck -->
```yaml
titulo: My talk                 # browser tab
pie: My talk · 2027             # footer (default: titulo)
idioma: en                      # <html lang>
logo: assets/logo.svg
favicon: assets/logo.svg
minutos_por_defecto: 1          # slides without "minutos"
ver_yaml: false                 # true: each slide can reveal its own source
noindex: true                   # false: let search engines index it
tema:
  preset: oceano
fondo:
  por_defecto: [cross]
```

| Key | Default | Purpose |
|---|---|---|
| `titulo` | | tab title, and cover title if the cover has none |
| `pie` | `titulo` | footer on every slide |
| `idioma` | `es` | HTML language attribute |
| `logo`, `favicon` | none | image paths |
| `diapositivas` | all files in `slides/`, by name | list of file names and/or inline slides |
| `minutos_por_defecto` | `1` | time budget of a slide |
| `tema` | `oceano` | [theme and colours](#theme-and-colours) |
| `fondo`, `fondos` | | [backgrounds](#backgrounds) |
| `ver_yaml` | `false` | add a last step showing the slide source |
| `ajustar` | `true` | [shrink](#fitting-content) content that does not fit |
| `noindex` | `true` | adds a `robots` meta tag |
| `carpeta` | `slides` | folder of slide files |
| `assets` | `assets` | folder copied to the output |
| `canal` | from `titulo` | name of the channel that syncs audience and presenter; change it if two decks on one origin interfere |

### Inline slides

The whole talk can be one file:

<!-- deck -->
```yaml
titulo: One-file talk
diapositivas:
  - tipo: portada
    titulo: Hello
  - titulo: Two ideas
    bloques:
      - { icono: zap, titulo: Fast }
      - { icono: lock, titulo: Safe }
```

You can mix file names and inline slides in the same list.

## Slide files

| Extension | Format |
|---|---|
| `.yml`, `.yaml` | the whole file is the slide; optional `cuerpo:` holds Markdown |
| `.md` | YAML front matter between `---`, Markdown body below |

<!-- slide -->
```yaml
tipo: contenido
titulo: A YAML slide with a body
cuerpo: |
  - first point
  - second point
```

```markdown
---
tipo: contenido
titulo: The same, as Markdown
---

- first point
- second point
```

Quote values that contain `: ` or start with `*`, `[`, `{` or `"`.

## Common slide options

| Key | Purpose |
|---|---|
| `tipo` | [slide type](#slide-types). Default: `grid` if there are `bloques` or a `pasos` list, otherwise `contenido` |
| `titulo` | heading; `**bold**` gets the theme gradient |
| `kicker` | small label above the heading |
| `minutos` | time budget |
| `notas` | speaker notes, subtitles and voice-over |
| `nombre` | label in the timeline (default: `kicker`, then `titulo`) |
| `fondo` | list of animated scenes |
| `imagen_fondo` | still image behind this slide |
| `alinear: arriba` | align content to the top instead of centring it |
| `tema` | [own theme](#theme-per-slide) for this slide |
| `ajustar: false` | do not [shrink](#fitting-content) content that does not fit |
| `pasos` | `true`, or the list of steps of a grid |
| `pasos_texto: true` | the Markdown body is a step (revealed on `→`) |
| `ver_yaml` | show this slide's source as a last step (overrides `deck.yml`) |

## Slide types

### `portada` and `cierre`: cover and closing

`izquierda` and `derecha` are Markdown blocks at the bottom corners.

<!-- slide -->
```yaml
tipo: portada
kicker: Conference 2027
titulo: Slides as **code**
subtitulo: Plain text, versioned
izquierda: "**Ada Example**"
derecha: Madrid
```

### `seccion`: divider

<!-- slide -->
```yaml
tipo: seccion
kicker: Part two
titulo: The **results**
subtitulo: What we measured
```

### `contenido`: free Markdown

Lists, tables, code blocks and quotes, written in the body.

<!-- slide -->
```yaml
tipo: contenido
titulo: Plain Markdown
cuerpo: |
  | Model | Score |
  |---|---|
  | Rules | 0.61 |
  | Ours | 0.81 |

  > A quote
```

### `columnas`: text side by side

<!-- slide -->
```yaml
tipo: columnas
titulo: Before and after
cuerpo: |
  ::: columnas
  ### Before
  Manual triage
  |||
  ### After
  Assisted triage
  :::
```

### `tarjetas`: cards

Item keys: `titulo`, `texto`, `lista`, `icono`, `color`, `alinear` (CSS values: `left`, `center`, `right`), `paso`. Slide keys: `cols` (default: number of items, up to 4).

<!-- slide -->
```yaml
tipo: tarjetas
titulo: Three pillars
cols: 3
pasos: true
items:
  - { icono: zap, titulo: Fast, texto: Answers in seconds }
  - { icono: lock, color: ok, titulo: Private, texto: Runs on your machine }
  - { icono: chart, color: aviso, titulo: Measured, lista: [accuracy, latency] }
```

### `kpis`: big numbers

Item keys: `valor`, `etiqueta`, `nota`, `color`, `paso`.

Numbers count up. They are read in Spanish format (`12.480`, `0,81`); text around them is kept (`38 %`). Integers between 1900 and 2100 are treated as years and do not animate.

<!-- slide -->
```yaml
tipo: kpis
titulo: In figures
items:
  - { valor: "12.480", etiqueta: Tickets per month }
  - { valor: "38 %", etiqueta: Misrouted, color: error, nota: last quarter }
```

### `comparar`: two approaches

Item keys: `titulo`, `subtitulo`, `icono`, `color`, `cifras` (`[{valor, etiqueta, color}]`), `texto`, `lista`.

<!-- slide -->
```yaml
tipo: comparar
titulo: Two engines
items:
  - icono: book
    titulo: Dictionary
    cifras: [{ valor: "0,61", etiqueta: MAP }]
    lista: [transparent, rigid]
  - icono: cpu
    color: ok
    titulo: Classifier
    cifras: [{ valor: "0,81", etiqueta: MAP, color: ok }]
    lista: [learns, needs data]
```

### `barras`: ranking

Item keys: `etiqueta`, `sub`, `valor` (a number, with a dot), `texto` (what to print instead of `valor`), `destacar`. Slide key: `max` (value of a full bar).

<!-- slide -->
```yaml
tipo: barras
titulo: Ranking
max: 1
items:
  - { etiqueta: Team A, valor: 0.593, texto: "0,593" }
  - { etiqueta: Us, sub: combined, valor: 0.554, texto: "0,554", destacar: true }
```

### `flujo`: pipeline

Item keys: `titulo`, `texto`, `icono`, `color`, `enlace` (label on the incoming arrow).

<!-- slide -->
```yaml
tipo: flujo
titulo: The pipeline
items:
  - { icono: file, titulo: Email }
  - { icono: cpu, titulo: Model, enlace: classify }
  - { icono: check, color: ok, titulo: Label, enlace: review }
```

### `dividido`: two components side by side

`lado_a` and `lado_b` take `componente: texto` with `texto`, or one of `tarjetas`, `kpis`, `barras`, `flujo`, `comparar`, `chips`, `enlaces`, `imagen`, `video`, `destacado`, `lineas`, `tarta`, `grid` with its data. `proporcion` sets the relative widths.

<!-- slide -->
```yaml
tipo: dividido
titulo: The data
proporcion: [1, 1.4]
lado_a: { componente: texto, texto: "**48.000** labelled tickets" }
lado_b:
  componente: barras
  items:
    - { etiqueta: ACCESS, valor: 9200 }
    - { etiqueta: BILLING, valor: 7100 }
```

### `imagen`: screenshot or illustration

`imagen` keys: `src`, `alto` (max height in px), `alt`, `pie` (caption).

<!-- slide -->
```yaml
tipo: imagen
titulo: The interface
imagen: { src: assets/screenshot.png, alto: 640, pie: Review screen }
```

### `video`

Starts muted when you enter the slide; `P` pauses it.

<!-- slide -->
```yaml
tipo: video
titulo: Demo
src: assets/demo.webm
poster: assets/poster.jpg
```

### `cita`: one big quote

<!-- slide -->
```yaml
tipo: cita
cita: Make it work, then make it **pretty**.
autor: Someone sensible
```

## The grid

A slide of type `grid` places blocks on columns.

| Key | Purpose |
|---|---|
| `columnas` | a number, or relative widths like `[2, 1]`. Default: number of blocks, up to 3 |
| `bloques` | blocks visible from the start |
| `pasos` | list of steps; each entry is a block or a list of blocks, revealed together |

Blocks fill the grid left to right, top to bottom: first `bloques`, then the steps. Hidden blocks keep their place, so nothing jumps.

<!-- slide -->
```yaml
titulo: How it works
columnas: 3
bloques:
  - { icono: file, titulo: Input, texto: An email comes in }
pasos:
  - { icono: cpu, color: aviso, titulo: Suggest }        # a step with one block
  - - { valor: "38 %", etiqueta: fewer errors }          # a step with two
    - { texto: "Free **Markdown**" }
```

### Block types

`tipo` can be omitted when the last column says what it is inferred from.

| `tipo` | Keys | Inferred when there is |
|---|---|---|
| `ficha` | `icono`, `titulo`, `texto` | `titulo`, or `icono` + `texto` |
| `icono` | `icono` | only `icono` |
| `texto` | `texto` (Markdown) | `texto` |
| `cifra` | `valor`, `etiqueta`, `nota` | `valor` |
| `codigo` | `codigo` | `codigo` |
| `imagen` | `imagen` or `src`, or `motivo`; `pie`, `alt`, `alto_imagen` (px), `forzar`, `marco` | `imagen`, `src` or `motivo` |
| `video` | `src`, `poster`, `auto: false` | must be written (`src` alone means image) |
| `destacado` | `titulo`, `texto` | must be written |
| `tarjetas` | `items`, `cols` | must be written |
| `kpis`, `flujo`, `comparar`, `chips` | `items` | must be written |
| `barras` | `items`, `max` | must be written |
| `enlaces` | `items: [{url, texto, sub}]` | must be written |
| `lineas` | [line chart](#charts) keys | `series` |
| `tarta` | [donut chart](#charts) keys | must be written |
| `grid` | `columnas`, `bloques` | `bloques` |

An SVG given with `color` is tinted with that colour (it must use `currentColor`, or add `forzar: true`) and drawn without the screenshot frame; `marco: true` brings the frame back.

<!-- slide -->
```yaml
columnas: [2, 1]
bloques:
  - tipo: barras
    items: [{ etiqueta: Rules, valor: 0.61 }, { etiqueta: Ours, valor: 0.81, destacar: true }]
  - { motivo: hoja, color: ok, alto_imagen: 160 }
  - { codigo: "make up DECK=../my-talk", ancho: 2 }
  - tipo: enlaces
    ancho: 2
    items: [{ url: "https://example.com", texto: Project page }]
```

### Options for every block

| Key | Values | Purpose |
|---|---|---|
| `ancho` | number | columns it spans |
| `alto` | number | rows it spans |
| `color` | [colour name](#theme-and-colours), not a hex | tints card and icon |
| `alinear` | `izquierda`, `centro`, `derecha` | text alignment |
| `caja` | `true`, `false` | card around it (on by default for `ficha`, `texto`, `codigo`, `cifra`) |
| `animacion` | `subir`, `zoom`, `izquierda`, `derecha`, `aparecer` | entrance |
| `mover` | `flotar`, `girar`, `latir` | looping motion (float, spin, pulse); `girar` on a card spins only its icon |

`subir` rises, `izquierda` and `derecha` slide in from that side, `aparecer` fades.

<!-- slide -->
```yaml
columnas: 3
bloques:
  - { icono: zap, titulo: Enters, animacion: zoom }
  - { motivo: estrella, color: aviso, mover: girar }
  - { texto: Wide and left, alinear: izquierda, caja: false }
```

### Exact cells and free position

`columna` and `fila` put a block in a given cell. `x`, `y`, `w`, `h` take it out of the flow and place it anywhere in the grid area: a number is a percentage, or write `"200px"` (on a 1920×1080 stage).

<!-- slide -->
```yaml
bloques:
  - { texto: Top left, x: 0, y: 0, w: 25 }
  - { icono: zap, titulo: Middle, x: 40, y: 35, w: 20 }
  - { valor: "99", etiqueta: Bottom right, x: 70, y: 65, w: 30 }
```

Free blocks can overlap: that is up to you.

### Nested grids

A block with its own `bloques` is a grid inside the grid. It takes `columnas` and the usual block options, but no `pasos` (put steps on the outer grid). A side of `dividido` can also be `componente: grid`, and `::: grid` works in a Markdown body.

<!-- slide -->
```yaml
columnas: 2
bloques:
  - { texto: Left }
  - columnas: 2
    bloques:
      - { icono: cpu }
      - { icono: db }
      - { texto: Under both, ancho: 2 }
```

## Charts

`lineas` and `tarta` work as slide types, grid blocks, `dividido` sides and `:::` blocks. For rankings use [`barras`](#barras-ranking).

### Line chart

| Key | Purpose |
|---|---|
| `series` | `[{nombre, valores, color}]`, up to 6; `null` leaves a gap |
| `etiquetas` | x axis labels |
| `min`, `max` | y axis limits (the axis starts at 0) |
| `unidad` | unit, shown under the chart and in tooltips |

<!-- slide -->
```yaml
tipo: lineas
titulo: Tickets per quarter
etiquetas: [Q1, Q2, Q3, Q4]
unidad: tickets
series:
  - { nombre: Access, valores: [2100, 2400, 2600, 2900] }
  - { nombre: Billing, valores: [1800, 1700, null, 1750] }
```

### Donut chart

`items: [{etiqueta, valor, color}]`, up to 6 slices; `centro` writes text in the hole. A donut reads well for shares of a whole; to compare similar values use `barras`.

<!-- slide -->
```yaml
tipo: tarta
titulo: What people ask about
centro: 48k
items:
  - { etiqueta: Access, valor: 9200 }
  - { etiqueta: Billing, valor: 7100 }
  - { etiqueta: Other, valor: 5400 }
```

Series colours are a fixed set chosen to stay apart for colour-blind readers. Override one with `color` (a palette name or a hex).

## Fitting content

If the content of a slide does not fit, it is shrunk until it does (down to about half size). `proscenio check` reports which slides were shrunk. Turn it off with `ajustar: false`, on a slide or in `deck.yml`.

## Export and check

| Command | Docker | Does |
|---|---|---|
| `proscenio pdf <dir> [file]` | `make pdf DECK=…` | one page per slide, all steps visible; default `<dir>/dist/<name>.pdf` (`deck.pdf` with `make`) |
| `proscenio check <dir>` | `make check-deck DECK=…` | opens the deck in a browser and walks through it |

Both need Chrome (or set `CHROME_PATH`) and `npm install`; the Docker commands bring their own browser.

PDF pages are images, so their text cannot be selected. The next build of the deck empties `dist/`, PDF included.

`check` fails on: build errors, JavaScript errors, missing images or videos, content that does not fit even shrunk, steps that do not go forward and back, and a presenter console that does not follow. Shrunk slides are warnings; `--estricto` makes them fail.

### In your talk's CI

If your talk lives in its own repository, this GitHub Actions workflow (`.github/workflows/talk.yml`) checks it on every push. GitHub's Ubuntu runners already include Chrome.

```yaml
name: talk
on: [push, pull_request]
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
        with:
          path: talk
      - uses: actions/checkout@v7
        with:
          repository: dmartingarcia/proscenio
          path: proscenio
      - uses: actions/setup-node@v7
        with:
          node-version: 22
      - run: npm ci
        working-directory: proscenio
      - run: node proscenio/bin/proscenio.mjs check talk
```

## Components inside Markdown

Any slide body accepts `::: name` blocks with YAML inside: `tarjetas`, `kpis`, `barras`, `flujo`, `comparar`, `chips`, `enlaces`, `imagen`, `video`, `destacado`, `columnas`, `lineas`, `tarta`, `grid`. Attributes go on the opening line (`cols=2`, `max=1`, `pasos`).

<!-- slide -->
```yaml
titulo: Mixed
cuerpo: |
  Some text first.

  ::: destacado
  titulo: Remember
  texto: Every suggestion can be audited.
  paso: true
  :::

  ::: chips
  - Route to the right team
  - { texto: Measure times, color: aviso }
  :::
```

## Steps

A step is revealed with `→` before moving to the next slide.

| Where | How |
|---|---|
| Grid | the `pasos` list |
| `tarjetas`, `kpis`, `columnas` | `pasos: true` reveals items one by one |
| `flujo`, `comparar`, `chips` | `pasos: true` reveals the whole block in one click |
| one card or number | `paso: true` on the item |
| `destacado`, `imagen` | `paso: true` |
| body text | `pasos_texto: true` |

## Text formatting

Works in titles, texts and labels. Markdown applies, plus:

| Write | Result |
|---|---|
| `**x**` in a title | gradient |
| `[x]{.coral}` | coloured text |
| `[x]{.marca-coral}` | marker-pen underline |
| `[x]{.fondo-coral}` | filled background |
| `[x]{#ff66cc}` | any hex colour |
| `[x]{.grad}`, `[x]{.mut}`, `[x]{.negrita}` | gradient, muted, bold |
| `[x]{.coral .negrita}` | combined |
| `:check:` | [icon](#icons) |
| ` -> ` (with spaces) | arrow |

Inside code these are left as written.

## Theme and colours

`tema.preset`: `oceano` (default), `violeta`, `atardecer`, `bosque`, `grafito`. Any other key overrides the preset. Colours are `#rrggbb`.

<!-- deck -->
```yaml
titulo: Themed
tema:
  preset: violeta
  acento: "#a78bfa"       # main colour
  acento2: "#f0abfc"      # gradient, second stop
  acento3: "#fbcfe8"      # gradient, third stop
  aviso: "#fbbf24"        # emphasis / warning
  ok: "#4ade80"
  error: "#fb7185"
  fondo: "#0b0618"        # background gradient, from
  fondo2: "#1b1040"       # background gradient, to
  texto: "#f8f7ff"
  suave: "#c4bde6"        # secondary text
  colores:                # your own names
    coral: "#ff7a59"
    lila: "#b69cff"
diapositivas:
  - { titulo: "[Coral]{.coral} and [lilac]{.lila}" }
```

Colour names usable anywhere: `acento`, `acento2`, `acento3`, `aviso`, `ok`, `error` and yours. Short aliases: `c`/`cyan` (acento), `a`/`amb` (aviso), `o` (ok), `b`/`bad` (error).

### Theme per slide

A slide takes a preset name, or keys like the ones above. It changes colours and background while on screen; animated particles keep the deck colours.

<!-- slide -->
```yaml
titulo: Sunset slide
tema: atardecer
```

<!-- slide -->
```yaml
titulo: One colour changed
tema: { acento: "#ff66cc" }
```

### Fonts

| Key | Default |
|---|---|
| `tema.fuente` | `Inter` |
| `tema.fuentes_url` | Google Fonts stylesheet for Inter |

To change the font set both:

```yaml
tema:
  fuente: Lora
  fuentes_url: "https://fonts.googleapis.com/css2?family=Lora:wght@400;700&display=swap"
```

`fuentes_url: ""` makes no network request and uses a system font.

## Backgrounds

### Animated scenes

Built in: `ecg` (heartbeat line), `cross`, `codes` (your words), `molecules`, `docs`, `pills`, `cells`, `net`.

<!-- deck -->
```yaml
titulo: Backgrounds
fondo:
  por_defecto: [codes, net]         # slides without "fondo"
  palabras: [ACCESS, BILLING, VPN]  # used by "codes"
  opacidad: 0.5                     # animation intensity
  desenfoque: 3.5                   # blur, px
  # imagen: assets/photo.jpg        # picture behind the whole deck
diapositivas:
  - { titulo: Uses the default }
  - { titulo: Picks its own, fondo: [ecg] }
  - { titulo: No animation, fondo: [] }
```

### Your own scenes

<!-- deck -->
```yaml
titulo: Particles
fondos:
  rain:
    motivo: gota
    color: acento
    modo: caer
    cantidad: 30
    tamano: [18, 42]
    opacidad: 0.4
  tickets:
    archivo: assets/ticket.svg
    color: aviso
    velocidad: 0.5
    rotar: false
fondo:
  por_defecto: [rain]
diapositivas:
  - { titulo: Rain }
  - { titulo: Tickets, fondo: [tickets] }
```

| Key | Default | Purpose |
|---|---|---|
| `motivo` | | bundled shape |
| `archivo` | | your SVG (one of the two is required) |
| `color` | `acento` | name or hex |
| `modo` | `flotar` | `flotar` (rise), `caer` (fall), `deriva` (drift sideways), `fijo` (twinkle in place) |
| `cantidad` | `14` | number of particles |
| `tamano` | `[40, 110]` | size range, px on a 1920×1080 stage |
| `opacidad` | `0.3` | 0 to 1 |
| `velocidad` | `1` | speed multiplier |
| `rotar` | `true` | slow rotation |
| `forzar` | `false` | repaint every `fill` and `stroke` |

Motifs: `circulo`, `cruz`, `estrella`, `gota`, `hexagono`, `hoja`, `malla`, `onda`, `puntos`, `rayo`, `rombo`, `topografia`.

A scene cannot reuse a built-in name. Animations inside your SVG are not played in particle scenes.

### Still image on one slide

`imagen_fondo` takes a path, or:

<!-- slide -->
```yaml
titulo: Watermark
imagen_fondo:
  motivo: topografia        # or archivo: assets/photo.jpg
  color: acento             # SVG only
  opacidad: 0.12            # default 0.35
  ajuste: cover             # cover | contain | 240px
  posicion: center
  repetir: false            # true: tile
bloques:
  - { texto: Content on top }
```

## Icons

`activity` `alert` `arrow` `book` `box` `chart` `check` `cpu` `clip` `clock` `db` `euro` `file` `globe` `lock` `max` `monitor` `net` `pen` `refresh` `scale` `search` `server` `shield` `sliders` `steth` `stream` `trash` `tv` `vol` `x` `zap`

Use them as `icono: cpu`, or inline as `:cpu:`.

## Timing, notes and voice-over

- `minutos` sets each slide's budget. The clock is elastic: if you run long or short, the remaining slides adjust.
- `notas` show in the presenter console, become subtitles (`guion.srt`, `guion.vtt`) and are read aloud by the voice-over (`V`). Only Spanish system voices are offered today.
- **Notes are part of the published HTML.** Do not put private information in them.

## Command line

| Command | Does |
|---|---|
| `proscenio init <dir>` | new deck from the template (empty folder) |
| `proscenio dev <dir> [port]` | build, serve and rebuild on save (port 4321 or `PORT`) |
| `proscenio build <dir>` | write `<dir>/dist` |
| `proscenio pdf <dir> [file]` | [export to PDF](#export-and-check) |
| `proscenio check <dir> [--estricto]` | [verify a deck](#export-and-check) |
| `proscenio tipos` | list slide types |

Run them with `node bin/proscenio.mjs …`, or `npm link` once to get the `proscenio` command. For Docker, see the [README](../README.md#docker).

## Errors

The build stops and says where the problem is (file, or position in `deck.yml`) for: unknown slide type, block, icon, motif, scene, preset, block colour, animation or motion; a missing SVG file; a data block without `items`; chart data that is missing or too long; and `pasos` as a list outside a grid. Messages are in Spanish.

Missing images and videos are found by [`check`](#export-and-check), not by `build`.
