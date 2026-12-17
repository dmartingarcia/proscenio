---
tipo: comparar
kicker: Idea central
titulo: Dos motores que **se complementan**
minutos: 0.5
items:
  - icono: book
    titulo: Diccionario
    subtitulo: Determinista, reglas del dominio
    cifras:
      - { valor: "0,30", etiqueta: F1, color: bad }
      - { valor: "0,79", etiqueta: Cobertura, color: ok }
      - { valor: "0,15", etiqueta: MAP, color: bad }
    texto: Acierta el **bloque**, no sabe **ordenar** dentro de él.
  - icono: net
    titulo: Modelo de lenguaje
    subtitulo: Aprende de los tickets
    cifras:
      - { valor: "0,50", etiqueta: F1, color: ok }
      - { valor: "0,46", etiqueta: Cobertura, color: bad }
      - { valor: "0,45", etiqueta: MAP, color: ok }
    texto: Ordena mejor y acierta más, pero **cubre** menos casos.
notas: |
  El diccionario cubre y el modelo ordena. Juntos suman lo mejor de cada uno.
---

::: destacado
titulo: Juntos suman lo mejor de cada uno
texto: El diccionario cubre, el modelo ordena · MAP 0,45 -> **0,55** · **+10 puntos**
paso: true
:::
