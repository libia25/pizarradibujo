# Sprint 1 · Recreación H1.2 · Lumina

Tres pantallas creadas desde cero con **HTML, CSS y JavaScript puro**: sin TypeScript,
sin frameworks, sin dependencias y sin recursos externos.

| Archivo | Pantalla |
| --- | --- |
| `index.html` | Inicio: cabecera, hero con «Abrir lienzo», funciones y pizarras recientes. |
| `listado.html` | «Mis pizarras»: buscador, filtros, orden, tarjetas con miniatura y estado vacío. |
| `detalle.html` | Editor: canvas con pointer events, 8 herramientas, colores, grosor, fondo, cuadrícula, zoom, deshacer/rehacer, guardado y exportación PNG. |
| `styles.css` | Paleta Lumina, diseño móvil primero y media queries a 760/640/420 px. |
| `main.js` | Lógica compartida; detecta la página con `document.body.dataset.page`. |

## Herramientas del editor

- **Lápiz** y **resaltador** para trazos libres.
- **Borrador** que pinta con el color del fondo.
- **Rectángulo**, **elipse**, **línea** y **flecha** con vista previa mientras arrastras.
- **Texto**: al hacer clic se pide el texto y se coloca en el lienzo.
- **Lienzo**: fondo (blanco, crema, lila, menta, oscuro), cuadrícula y zoom (botones, `+`/`−`, `0`).
- **Historial**: deshacer, rehacer, limpiar y exportar a PNG.

Atajos de teclado: `P` lápiz, `H` resaltador, `E` borrador, `R` rectángulo, `O` elipse,
`L` línea, `A` flecha, `T` texto, `Ctrl+Z` deshacer, `Ctrl+Y` rehacer.

## Cómo probar

1. Desde la raíz del repositorio: `python -m http.server 8765 --directory clon`.
2. Abre `http://127.0.0.1:8765/index.html`.
3. Pulsa «Abrir lienzo» o «Nueva pizarra»: se crea una entrada en `localStorage` con la clave `lumina.boards.v1` y se abre `detalle.html?id=...`.
4. Dibuja con mouse o dedo, cambia herramienta/color/grosor/fondo, usa el zoom, deshacer, rehacer, limpia y exporta.
5. Vuelve a «Mis pizarras» para buscar, filtrar, ordenar, duplicar o eliminar.

El pie de las tres pantallas dice **«Creado por Libia Berríos»**.
