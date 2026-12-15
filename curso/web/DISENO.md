# Sistema de diseño del portal

Definido con la skill ui-ux-pro-max. La consulta para una plataforma de cursos
minimalista devolvió el estilo Minimalism & Swiss Style y la paleta de verde azulado
para el avance con naranja para la acción. Su tipografía sugerida, Varela Round, está
pensada para productos infantiles, así que se hizo una segunda consulta por tipografía
minimalista y profesional, de la que salió Plus Jakarta Sans como familia única.

## La idea: hoja de respuestas

Lo redondo no es decoración. Viene de la hoja de respuestas de un examen, donde cada
respuesta es una burbuja que se rellena. En el portal, todo lo que se completa es una
burbuja:

- las unidades en el índice del módulo: vacía, a medias o rellena con un visto;
- los pasos numerados de un laboratorio, que se rellenan al verificarse;
- la letra de cada opción en cuestionarios y simulacro;
- la hoja de respuestas del simulacro, con una burbuja por pregunta.

## Principios

- Página blanca, una sola familia tipográfica, sin sombras ni degradados.
- Nada de cajas repetidas, insignias ni etiquetas. El temario y las opciones son
  filas sin borde; solo se tiñen al pasar el cursor o al elegirlas.
- Los únicos paneles con fondo son los que contienen algo distinto del texto que los
  rodea: código, notas al margen y la respuesta del emulador.
- Los términos del examen llevan un trazo de destacador bajo el texto, no un fondo
  completo.
- Un solo botón naranja por pantalla, para la acción principal.
- Los cambios de estado duran 160 ms y se anulan con `prefers-reduced-motion`.
- Nunca se comunica algo solo con color: verificado, correcto e incorrecto llevan
  icono y texto; contestada y sin contestar se distinguen por relleno.

## Fichas

| Ficha | Valor | Uso |
|---|---|---|
| `--color-background` | `#ffffff` | Fondo |
| `--color-foreground` | `#10302c` | Texto y burbujas elegidas |
| `--color-surface` | `#f2f6f5` | Código, notas neutras, fila bajo el cursor |
| `--color-rule` | `#dde6e3` | Líneas finas de tablas y separadores |
| `--color-control` | `#7d918b` | Borde de las burbujas vacías y de los botones secundarios |
| `--color-muted-foreground` | `#566863` | Texto secundario |
| `--color-primary` | `#0d9488` | Avance, como relleno |
| `--color-primary-text` | `#0f766e` | Verificado y correcto, como texto o bajo texto blanco |
| `--color-primary-soft` | `#d9f2ee` | Opción elegida, respuesta correcta, nota de examen |
| `--color-accent` | `#ea580c` | La acción principal, con texto negro |
| `--color-accent-soft` | `#fdf0e6` | Nota de advertencia |
| `--color-destructive-text` | `#b91c1c` | Error e incorrecto |
| `--color-destructive-soft` | `#fdecec` | Fondo de error e incorrecto |

Los componentes usan solo estas fichas, nunca un valor directo.

## Radios

| Ficha | Valor | Uso |
|---|---|---|
| `--radio-s` | 8 px | Foco |
| `--radio-m` | 14 px | Código, opciones, respuesta del emulador, índice |
| `--radio-l` | 20 px | Notas al margen y filas del temario |
| `--radio-boton` | 1,4 rem | Botones: píldora en una línea, esquinas amplias en dos |
| `--radio-pildora` | 999 px | Barras de avance |

## Tipografía

| Familia | Papel |
|---|---|
| Plus Jakarta Sans | Todo el texto. Títulos en 700 con interletra negativa; lectura en 400, entre 65 y 75 caracteres por línea, interlínea 1,65 |
| JetBrains Mono | Solo código y la salida del emulador |

## Reglas que se revisan antes de entregar

- Contraste de texto de al menos 4,5 a 1 en cada pareja de fichas, medido. Blanco
  sobre `--color-primary` no lo cumple: el texto blanco va sobre
  `--color-primary-text`, y sobre el naranja va negro.
- Bordes de control y rellenos de avance con al menos 3 a 1 contra su fondo.
- Foco visible de 3 px en todo control.
- Todo lo que se toca mide al menos 44 px de alto (`--objetivo`).
- Sin desplazamiento horizontal a 390, 768, 1024 y 1440 px.
