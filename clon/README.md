# Sprint 1 · Recreación H1.2 · Lumina

Tres pantallas creadas desde cero con **HTML, CSS y JavaScript puro**: sin TypeScript,
sin frameworks, sin dependencias y sin recursos externos.

| Archivo | Pantalla |
| --- | --- |
| `index.html` | Inicio: cabecera, hero con «Abrir lienzo», funciones y pizarras recientes. |
| `listado.html` | «Mis pizarras»: buscador, filtro, tarjetas con miniatura y estado vacío. |
| `detalle.html` | Editor: canvas con pointer events, herramientas, colores, grosor, deshacer/rehacer, guardado y exportación PNG. |
| `styles.css` | Paleta Lumina, diseño móvil primero y media queries a 760/640/420 px. |
| `main.js` | Lógica compartida; detecta la página con `document.body.dataset.page`. |

## Cómo probar

1. Desde la raíz del repositorio: `python -m http.server 8765 --directory clon`.
2. Abre `http://127.0.0.1:8765/index.html`.
3. Pulsa «Abrir lienzo» o «Nueva pizarra»: se crea una entrada en `localStorage` con la clave `lumina.boards.v1` y se abre `detalle.html?id=...`.
4. Dibuja con mouse o dedo, cambia herramienta/color/grosor, deshacer, rehacer, limpiar y exportar PNG.
5. Recarga la página: el título y los trazos vuelven a aparecer.
6. Comprueba la consola del navegador (debe estar vacía) y los anchos de 375 px y 1280 px (sin desbordamiento horizontal).

También funciona abriendo los archivos directamente, aunque servir por HTTP es más fiel al comportamiento real.

## Documentación

La explicación línea por línea de los cinco archivos de código está en
`docs/clon-codigo-comentado.md`, junto a las notas de canvas 2D, pointer events,
localStorage, media queries y data URI.
