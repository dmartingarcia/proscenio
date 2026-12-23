<p align="center">
  <img src="docs/banner.svg" alt="proscenio: slide decks with a presenter console, written in markdown and YAML" width="100%">
</p>

<p align="center">
  <a href="https://github.com/dmartingarcia/proscenio/actions/workflows/test.yml"><img src="https://github.com/dmartingarcia/proscenio/actions/workflows/test.yml/badge.svg" alt="tests"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT%20NON--AI-2fe0cf" alt="MIT NON-AI license"></a>
  <img src="https://img.shields.io/badge/node-%E2%89%A5%2022-2fe0cf" alt="Node 22+">
  <img src="https://img.shields.io/badge/docker-ready-2fe0cf" alt="Docker ready">
</p>

<p align="center">
  <b>Write your talk in YAML. Get an animated deck with a presenter console.</b><br>
  No HTML, no JavaScript, no slide editor.
</p>

<p align="center">
  <img src="docs/demo.gif" alt="A deck revealing grid steps, animations and backgrounds" width="80%">
</p>

The **proscenium** is the strip of stage in front of the curtain, the closest to the audience. Same idea here: you write the script, proscenio builds the stage.

## Why

- **Plain text.** A talk is a folder that lives in git and gets reviewed in pull requests.
- **Layouts without CSS.** Put cards, numbers, charts and pictures on a [grid](#the-grid), and reveal them step by step.
- **Your look.** Five colour presets, your own named colours, animated backgrounds made from your SVGs.
- **Made for speaking.** Presenter console, elastic clock, speaker notes, subtitles and voice-over.
- **Static output.** One `dist/` folder for any web host, or a PDF.
- **Checkable.** One command opens your deck in a browser and reports what is broken.

> **Language:** configuration keys (`titulo`, `bloques`…), presenter UI and error messages are in **Spanish**. Your content can be in any language, the talk in `example/` and the `make nueva` template are written in Spanish too, and every key is explained in English in the [configuration reference](docs/CONFIGURATION.md). There is a short [glossary](#glossary) below.

## Quick start

With Docker:

```bash
git clone https://github.com/dmartingarcia/proscenio.git
cd proscenio
make catalogo
```

Without Docker (Node 22+):

```bash
npm install
node bin/proscenio.mjs dev catalogo
```

Open **http://localhost:4321** and press `→`. This is the **catalog**: every slide shows a feature, and one more `→` reveals the YAML behind it.

## Your first talk

```bash
make nueva DECK=../my-talk     # new deck from the template (empty folder)
make up    DECK=../my-talk     # http://localhost:4321
```

<details>
<summary>The same with Node</summary>

```bash
node bin/proscenio.mjs init ../my-talk
node bin/proscenio.mjs dev  ../my-talk
```
</details>

A whole talk can be a single `deck.yml`:

<!-- deck -->
```yaml
titulo: My talk
tema:
  preset: violeta
diapositivas:
  - tipo: portada
    titulo: Hello, **world**
    subtitulo: My first talk
  - titulo: Three ideas
    columnas: 3
    pasos:
      - { icono: zap, titulo: Fast }
      - { icono: lock, titulo: Private }
      - { icono: chart, titulo: Measured }
```

Or one file per slide in `slides/`, as YAML or as Markdown with front matter. The deck rebuilds when you save; reload the browser.

## The grid

`bloques` are visible from the start. Each entry in `pasos` appears on the next `→`.

<img src="docs/galeria/pasos.jpg" alt="Three cards revealed one per click" width="100%">

<!-- slide -->
```yaml
titulo: Steps, **one per click**
columnas: 3
bloques:
  - { texto: "Visible from the start. Press **→**.", ancho: 3 }
pasos:
  - { icono: search, titulo: Step 1, texto: Data comes in }
  - { icono: cpu, color: lila, titulo: Step 2, texto: It gets processed }
  - - { icono: check, color: ok, titulo: Step 3, texto: It leaves reviewed }
    - { texto: One step can bring several blocks, caja: false }
```

Mix any component, span columns and rows, and animate each block:

<p align="center">
  <img src="docs/galeria/componentes.jpg" alt="Bar chart, code, flow diagram and chips in one grid" width="49%">
  <img src="docs/galeria/animaciones.jpg" alt="Entrance and looping animations" width="49%">
</p>

<!-- blocks -->
```yaml
- { motivo: estrella, color: aviso, mover: girar }        # a bundled shape, spinning
- { imagen: assets/logo.svg, color: coral, mover: flotar } # your SVG, tinted, floating
- { valor: "38 %", etiqueta: fewer errors, animacion: zoom }
```

## Charts, free position and per-slide themes

<p align="center">
  <img src="docs/galeria/graficas.jpg" alt="Line and donut charts side by side" width="49%">
  <img src="docs/galeria/libre.jpg" alt="Blocks placed freely, with a nested grid" width="49%">
</p>

<!-- slide -->
```yaml
titulo: Charts and free position
columnas: 2
bloques:
  - tipo: lineas
    etiquetas: [Q1, Q2, Q3, Q4]
    series:
      - { nombre: Access, valores: [21, 24, 26, 29] }
  - { tipo: tarta, centro: 48k, items: [{ etiqueta: Access, valor: 9200 }, { etiqueta: Billing, valor: 7100 }] }
  - { texto: Anywhere, x: 40, y: 80, w: 20 }                    # percent of the grid
  - { columnas: 2, ancho: 2, bloques: [{ icono: cpu }, { icono: db }] }   # a grid inside a grid
```

Add `tema: atardecer` to a slide to change its colours. Content that does not fit is shrunk until it does.

## Ready-made slides

For common layouts, pick a `tipo` and give it data: `portada`, `seccion`, `contenido`, `columnas`, `tarjetas`, `kpis`, `comparar`, `barras`, `lineas`, `tarta`, `flujo`, `dividido`, `imagen`, `video`, `cita`, `cierre`. [Each one with an example →](docs/CONFIGURATION.md#slide-types)

<p align="center">
  <img src="docs/galeria/kpis.jpg" width="32%" alt="Big numbers">
  <img src="docs/galeria/tarjetas.jpg" width="32%" alt="Cards">
  <img src="docs/galeria/flujo.jpg" width="32%" alt="Flow">
  <img src="docs/galeria/barras.jpg" width="32%" alt="Bar ranking">
  <img src="docs/galeria/comparar.jpg" width="32%" alt="Comparison">
  <img src="docs/galeria/imagen.jpg" width="32%" alt="Screenshot slide">
</p>

A complete 24-slide talk lives in [example/](example/).

## Colours and backgrounds

<!-- deck -->
```yaml
tema:
  preset: oceano              # oceano | violeta | atardecer | bosque | grafito
  colores:
    coral: "#ff7a59"          # use it anywhere: color: coral, [text]{.coral}
fondos:
  rain: { motivo: gota, color: coral, modo: caer, cantidad: 30 }
fondo:
  por_defecto: [rain]
```

<p align="center">
  <img src="docs/temas/oceano.jpg" width="19%" alt="oceano">
  <img src="docs/temas/violeta.jpg" width="19%" alt="violeta">
  <img src="docs/temas/atardecer.jpg" width="19%" alt="atardecer">
  <img src="docs/temas/bosque.jpg" width="19%" alt="bosque">
  <img src="docs/temas/grafito.jpg" width="19%" alt="grafito">
</p>

<img src="docs/galeria/fondos.jpg" alt="Animated particles and an SVG watermark" width="100%">

Eight animated scenes are built in, twelve SVG motifs can become particles, and any slide can have its own photo or SVG behind it. [Backgrounds →](docs/CONFIGURATION.md#backgrounds)

## Presenting

Open `/` on the projector and `/?presentador` on your screen, in the same browser: they stay in sync.

| Key | Action |
|---|---|
| `→` `Space` / `←` | next or reveal / back |
| `1`-`9`, `Home`, `End` | jump |
| `N` · `T` | notes · timeline |
| `S` · `R` | pause · reset the clock |
| `V` · `C` | voice-over · subtitles |
| `P` · `F` | video play/pause · full screen |
| `E` | editor mode on the audience view |
| `?` | help |

Give each slide `minutos` and `notas`. The clock is elastic: if you run over, the remaining slides shrink.

## Publishing

```bash
make build-deck DECK=../my-talk        # or: node bin/proscenio.mjs build ../my-talk
```

Upload `my-talk/dist/` to any static host. Alongside `index.html` you get the script and subtitles (`guion.json`, `.srt`, `.vtt`).

> ⚠️ Speaker notes are included in the published files. Do not put anything private in `notas`.

## PDF and checks

```bash
make pdf        DECK=../my-talk    # ../my-talk/dist/deck.pdf
make check-deck DECK=../my-talk    # walks through the deck in a real browser
make check                         # the whole suite, including a stress test
```

With Node and Chrome: `node bin/proscenio.mjs pdf|check ../my-talk`, or `npm run check`.

`check` fails on broken images, JavaScript errors, content that does not fit, broken steps and presenter sync, so it can guard a talk in CI. [Details →](docs/CONFIGURATION.md#export-and-check)

## Docker

| Command | Does |
|---|---|
| `make up [DECK=…] [PORT=…]` | serve a deck (default: `example/`) |
| `make catalogo` | serve the catalog |
| `make nueva DECK=…` | scaffold a deck |
| `make build-deck DECK=…` | static build |
| `make pdf DECK=…` | export to PDF |
| `make check` · `check-deck DECK=…` | browser checks |
| `make test` | unit tests in the container |
| `make logs` · `down` · `clean` | logs · stop · remove container, image and `dist/` |

The deck folder is mounted as a volume, so you edit on your machine.

<details>
<summary>Troubleshooting</summary>

- **`SELF_SIGNED_CERT_IN_CHAIN` while building:** your network inspects TLS. On macOS run `make certs` once; elsewhere `NPM_CA=/path/to/ca.pem make up`.
- **Linux:** the container runs as root, so `dist/` inside your deck is owned by root.
- **Changes do not show:** reload the browser; check `make logs` for a build error.
</details>

## Glossary

| Spanish | English | Spanish | English |
|---|---|---|---|
| `diapositivas` | slides | `bloques` / `pasos` | blocks / steps |
| `tipo` | type | `columnas` | columns |
| `titulo` / `subtitulo` | title / subtitle | `ancho` / `alto` | width / height |
| `texto` | text | `icono` | icon |
| `notas` | speaker notes | `valor` / `etiqueta` | value / label |
| `minutos` | minutes | `tema` / `colores` | theme / colours |
| `fondo` | background | `portada` / `cierre` | cover / closing |

## Contributing

```bash
npm test           # unit tests: build output and every documentation snippet
npm run check      # browser tests: every deck, the stress deck (test/estres.yml) and PDF
make capturas      # regenerates the screenshots and the GIF (needs Chrome and ffmpeg)
```

Known limits: Spanish-only keys and UI, Spanish number format in animated counters, Spanish voices for voice-over, PDF pages are images, and per-slide themes do not recolour animated particles. Issues and pull requests are welcome.

## Origin

It started as the slides for a bachelor's thesis defence: a single 800-line HTML file. This is that presentation, without the thesis.

## License

[MIT NON-AI](LICENSE): the MIT terms, plus one restriction. The software may not be used to train or improve machine learning or AI systems, nor be included in datasets for that purpose. Because of that restriction it is not an OSI-approved open source license.

License text from [non-ai-licenses](https://github.com/non-ai-licenses/non-ai-licenses).
