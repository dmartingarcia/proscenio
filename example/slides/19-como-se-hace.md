---
tipo: contenido
kicker: Meta
titulo: Esta presentación **es solo texto**
minutos: 0.75
notas: |
  Cada diapositiva es un fichero de texto con una cabecera YAML. Cambiar un color o un tipo es cambiar una línea.
---

Cada diapositiva es un `.md`. Cambiar el aspecto es cambiar una línea:

```yaml
tipo: tarjetas
cols: 3
pasos: true
items:
  - { icono: cpu, color: coral, titulo: Propone }
```

| Quiero… | Escribo |
|---|---|
| Un color propio | `tema.colores.coral: "#ff7a59"` |
| Resaltar texto | `[esto]{.marca-aviso}` |
| Otro fondo animado | `fondo: [tickets, chispas]` |
