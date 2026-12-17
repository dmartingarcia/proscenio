<p align="center">
  <img src="docs/banner.svg" alt="proscenio" width="100%">
</p>

> El **proscenio** es la franja del escenario que queda por delante del telón, la más cercana al público. Esto es lo mismo para tus diapositivas: tú escribes el guion, proscenio monta el escenario.

Cada diapositiva es un fichero de texto. La charla entera es una carpeta que cabe en git, se revisa en un *pull request* y no se corrompe nunca. Sale un HTML estático con **consola de presentador**, reloj elástico, notas, voz en off, subtítulos y fondos animados.

<p align="center">
  <img src="docs/galeria/portada.jpg" width="49%">
  <img src="docs/galeria/barras.jpg" width="49%">
</p>

## Empieza en 30 segundos

```bash
git clone <este-repo> proscenio && cd proscenio
npm install
npm run dev            # http://localhost:4321  (se reconstruye al guardar)
```

¿Sin Node? Solo Docker:

```bash
make up                # http://localhost:4321
```

Tu propia charla:

```bash
node bin/proscenio.mjs init ../mi-charla
node bin/proscenio.mjs dev  ../mi-charla
```

| Qué | Dónde |
|---|---|
| Vista del público | `http://localhost:4321/` |
| Consola del presentador | `http://localhost:4321/?presentador` (se sincronizan solas) |
| Ayuda de teclas | tecla `?` |

## Anatomía de una charla

```
mi-charla/
├── deck.yml              ← tema, fondos, logo, pie…
├── slides/
│   ├── 01-portada.md     ← una diapositiva por fichero (se ordenan por nombre)
│   ├── 02-problema.md
│   └── …
└── assets/               ← imágenes, vídeos, SVG propios
```

Una diapositiva es un front matter YAML más markdown opcional debajo:

```markdown
---
tipo: kpis
kicker: El problema
titulo: Clasificar a mano **no escala**
pasos: true
minutos: 0.5
notas: |
  Lo que dirás. Alimenta las notas, la voz y los subtítulos.
items:
  - { valor: "12.480", etiqueta: Incidencias al mes }
  - { valor: "6 min",  etiqueta: De media por incidencia }
  - { valor: "38 %",   etiqueta: Reasignadas por error, color: coral }
---

Exige conocimiento del producto -> [cuello de botella]{.marca-aviso}.
```

`**negrita**` en un título se pinta con el degradado del tema. `->` es una flecha. `:check:` es un icono. `[texto]{.marca-aviso}` es un rotulador.

## Tipos de diapositiva

`node bin/proscenio.mjs tipos` los lista. Todos aceptan `kicker`, `titulo`, `minutos`, `notas`, `fondo`, `imagen_fondo`, `pasos` y un cuerpo markdown.

| `tipo` | Para qué | Datos |
|---|---|---|
| `portada`, `cierre` | Abrir y cerrar | `subtitulo`, `izquierda`, `derecha` (markdown) |
| `seccion` | Separar partes | `subtitulo` |
| `contenido` | Markdown libre: listas, tablas, código, citas | el cuerpo |
| `columnas` | Texto en paralelo | cuerpo con `::: columnas` y `\|\|\|` entre columnas |
| `tarjetas` | Cuadros de igual altura | `items: [{icono, color, titulo, texto, lista, alinear}]`, `cols` |
| `kpis` | Cifras grandes que cuentan al aparecer | `items: [{valor, etiqueta, nota, color}]` |
| `comparar` | Dos enfoques con sus cifras | `items: [{icono, titulo, subtitulo, cifras, texto, lista}]` |
| `barras` | Ranking animado | `items: [{etiqueta, sub, valor, texto, destacar}]`, `max` |
| `flujo` | Piezas unidas por flechas con rótulo | `items: [{icono, color, titulo, texto, enlace}]` |
| `dividido` | Dos componentes lado a lado | `lado_a`, `lado_b`, `proporcion: [1, 1.2]` |
| `imagen` | Captura o ilustración | `imagen: {src, alto, pie}` |
| `video` | Vídeo que arranca solo | `src`, `poster` |
| `cita` | Frase grande | `cita`, `autor` |

<p align="center">
  <img src="docs/galeria/kpis.jpg" width="32%">
  <img src="docs/galeria/tarjetas.jpg" width="32%">
  <img src="docs/galeria/flujo.jpg" width="32%">
  <img src="docs/galeria/dividido.jpg" width="32%">
  <img src="docs/galeria/comparar.jpg" width="32%">
  <img src="docs/galeria/imagen.jpg" width="32%">
</p>

El lado de un `dividido` es `{componente: texto, texto: "markdown"}` o cualquier componente de la lista siguiente con sus datos.

### Componentes dentro del cuerpo

Cualquier tipo admite bloques `::: nombre` con YAML dentro, para mezclar a tu gusto:

```markdown
::: destacado
titulo: Justifica + Resume = Explicabilidad
texto: Cada propuesta se puede auditar en segundos.
paso: true
:::

::: chips
- Enrutar al equipo adecuado
- { texto: Medir tiempos, color: aviso }
:::
```

Disponibles: `tarjetas`, `kpis`, `barras`, `flujo`, `comparar`, `chips`, `enlaces`, `imagen`, `video`, `destacado`, `columnas`. Atributos en la apertura: `::: tarjetas cols=2 pasos`.

### Pasos

`pasos: true` en la diapositiva revela los elementos de uno en uno con `→`. `pasos_texto: true` hace lo mismo con los párrafos del cuerpo. `paso: true` en un elemento lo revela individualmente.

## Personalizar el aspecto

Todo está en `deck.yml` y en los front matter. Nada de CSS.

### Temas

Cinco paletas listas: `tema.preset: oceano | violeta | atardecer | bosque | grafito`.

<p align="center">
  <img src="docs/temas/oceano.jpg" width="19%">
  <img src="docs/temas/violeta.jpg" width="19%">
  <img src="docs/temas/atardecer.jpg" width="19%">
  <img src="docs/temas/bosque.jpg" width="19%">
  <img src="docs/temas/grafito.jpg" width="19%">
</p>

Cambian también las escenas animadas del fondo, los iconos y los resaltados. Cualquier clave suelta pisa el preset:

```yaml
tema:
  preset: violeta
  acento: "#a78bfa"       # color principal (kicker, degradados, bordes)
  acento2: "#f0abfc"      # segundo tono del degradado
  acento3: "#fbcfe8"      # tercer tono
  aviso: "#fbbf24"        # ámbar: enfatizar
  ok: "#4ade80"
  error: "#fb7185"
  fondo: "#0b0618"        # degradado de fondo: fondo -> fondo2
  fondo2: "#1b1040"
  texto: "#f8f7ff"
  suave: "#c4bde6"        # texto secundario
  fuente: Inter           # cualquier familia de Google Fonts
  fuentes_url: ""         # vacío = sin red, usa la fuente del sistema
```

### Colores propios

```yaml
tema:
  colores:
    coral: "#ff7a59"
    lila: "#b69cff"
```

Un color propio sirve en todas partes por su nombre: `color: coral` en tarjetas, iconos, chips, nodos y cifras, y en el texto como `[x]{.coral}`. Los de la paleta (`acento`, `aviso`, `ok`, `error`) funcionan igual. Atajos antiguos: `a` (aviso), `o` (ok), `b` (error), `c` (acento), `amb`, `bad`.

### Resaltar letras

| Escribes | Resultado |
|---|---|
| `[x]{.aviso}` o `[x]{.coral}` | texto en ese color |
| `[x]{.marca-aviso}` | subrayado grueso, como un rotulador |
| `[x]{.fondo-coral}` | fondo relleno |
| `[x]{#ff66cc}` | cualquier hex |
| `[x]{.grad}` · `{.mut}` · `{.negrita}` | degradado · atenuado · negrita |
| `[x]{.coral .negrita}` | combinadas |

<p align="center"><img src="docs/galeria/marcas.jpg" width="60%"></p>

### Fondos animados

Cada diapositiva elige sus escenas con `fondo: [escena, …]`; `deck.yml` fija las de por defecto. Hay ocho integradas: `ecg`, `cross`, `codes`, `molecules`, `docs`, `pills`, `cells`, `net`. `codes` usa tus propias palabras:

```yaml
fondo:
  por_defecto: [hexagonos, cross]
  palabras: [ACCESO, FACTURACIÓN, VPN]
  imagen: assets/fondo.jpg      # imagen detrás de todo (opcional)
  opacidad: 0.5                 # intensidad de la animación
  desenfoque: 3.5               # px
```

### Fondos con tus SVG, y el color que quieras

Define escenas nuevas a partir de un motivo SVG. Se dibujan como partículas que flotan, caen, derivan o titilan, en el color que digas:

```yaml
fondos:
  hexagonos:
    motivo: hexagono          # uno de los incluidos…
    color: acento             # nombre de la paleta, un color propio o un hex
    modo: deriva              # flotar | caer | deriva | fijo
    cantidad: 12
    tamano: [50, 120]
    opacidad: 0.22
  tickets:
    archivo: assets/fondos/ticket.svg     # …o tu propio SVG
    color: lila
    modo: flotar
```

Tu SVG debe usar `currentColor` donde quieras que entre el color (si no, añade `forzar: true` y se repintan todos sus `fill`/`stroke`). Luego se usan por nombre: `fondo: [tickets, hexagonos]`.

Motivos incluidos: `hexagono`, `estrella`, `circulo`, `cruz`, `rombo`, `hoja`, `gota`, `rayo`, `onda`, `malla`, `puntos`, `topografia`.

También puedes poner un SVG (o una foto) fijo como fondo de **una** diapositiva:

```yaml
imagen_fondo:
  motivo: topografia          # o archivo: assets/foto.jpg
  color: acento
  opacidad: 0.1
  ajuste: cover               # cover | contain | 240px
  repetir: false
```

## Modo presentador

| Tecla | Hace |
|---|---|
| `→` `Espacio` / `←` | siguiente (revela pasos) / anterior |
| `1`-`9`, `Inicio`, `Fin` | saltar |
| `E` | modo editor en la vista del público: reloj, notas y voz |
| `N` · `T` | notas del orador · línea de tiempo |
| `S` · `R` | pausar / reiniciar el reloj |
| `V` · `C` | voz en off · subtítulos |
| `P` · `F` | play/pausa del vídeo · pantalla completa |

La consola del presentador (`?presentador`) y la vista del público van sincronizadas en el mismo navegador. El reloj es **elástico**: cada diapositiva tiene un presupuesto de tiempo (`minutos`) y, si te pasas o te adelantas, las siguientes se acortan o se alargan. Las `notas` alimentan la voz en off (voces del sistema) y los subtítulos.

## Docker

Sin instalar Node: solo hace falta Docker.

```bash
make up                       # construye la imagen y sirve example en http://localhost:4321
make up DECK=../mi-charla     # sirve otra charla (carpeta con deck.yml)
make up PORT=8080             # otro puerto
make nueva DECK=../mi-charla  # crea una charla nueva desde la plantilla
make build-deck               # genera $(DECK)/dist estático
make test                     # tests dentro del contenedor
make logs · make down · make clean
make help                     # todos los comandos
```

La charla se monta como volumen: editas los `.md` y el `deck.yml` en tu editor y se reconstruye al momento (recarga el navegador). Sin make: `docker compose up --build`.

## Qué sale

`proscenio build mi-charla` deja en `mi-charla/dist/`:

- `index.html`: la presentación, autocontenida salvo `assets/` y la fuente de Google.
- `assets/`: copia de tus recursos.
- `guion.json`, `guion.srt`, `guion.vtt`: guion, subtítulos y tiempos, generados desde `notas` y `minutos`.

Súbelo a cualquier hosting estático. Por defecto lleva `noindex`; `noindex: false` en `deck.yml` lo quita.

## Referencia de `deck.yml`

| Clave | Qué hace |
|---|---|
| `titulo`, `pie`, `idioma` | pestaña, pie de cada diapositiva, idioma HTML |
| `logo`, `favicon` | rutas dentro de `assets/` |
| `diapositivas` | lista de ficheros para fijar el orden (por defecto, alfabético) |
| `minutos_por_defecto` | duración si una diapositiva no define `minutos` |
| `tema` | `preset`, colores y fuente (arriba), `colores: {nombre: hex}` |
| `fondo` | escenas por defecto, `palabras`, `imagen`, `opacidad`, `desenfoque` |
| `fondos` | escenas nuevas a partir de SVG (arriba) |
| `canal`, `noindex`, `carpeta`, `assets` | avanzado |

Los errores dicen el fichero y la clave: un `tipo` o un `preset` que no existen, un `motivo` o una escena de fondo sin definir, o un color de fondo que no está en la paleta paran la construcción con un mensaje claro.

## Desarrollo

```bash
npm test               # construye el ejemplo y las plantillas, y comprueba las salidas
make capturas          # regenera docs/galeria y docs/temas (necesita Chrome)
```

`example/` es una charla completa de 21 diapositivas que usa todos los tipos: es a la vez la documentación viva y el banco de pruebas.

## Límites conocidos

- La interfaz del modo presentador (botones, ayuda) está en español.
- Los contadores animados usan el formato numérico español (`12.480`, `0,81`).
- Sin exportación a PDF por ahora.
- La fuente se pide a Google Fonts; con `fuentes_url: ""` usa la del sistema.

## Origen

Nació para defender un Trabajo Fin de Grado con una presentación que era un único HTML de 800 líneas. Esto es esa presentación, sin el TFG.
