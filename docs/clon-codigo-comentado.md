# Código comentado línea por línea · Lumina (H1.2)

Este documento explica **todas las líneas significantes** de los cinco archivos de código creados para la recreación de las tres pantallas. El objetivo es que puedas defender cada decisión en vivo: qué hace la línea y por qué se eligió.

- `clon/index.html` — inicio y acceso al lienzo.
- `clon/listado.html` — biblioteca de pizarras con búsqueda y filtro.
- `clon/detalle.html` — editor con Canvas 2D.
- `clon/styles.css` — estilos compartidos, paleta y media queries.
- `clon/main.js` — lógica compartida detectada por `document.body.dataset.page`.

> `clon/README.md` también se actualizó, pero es un texto de uso (no código) y no se documenta línea a línea. No se documenta código de `src/`.

## Actualización posterior · mejoras del clon

Las tablas de las secciones siguientes se generaron con la **primera versión** del clon. Después se
agregaron herramientas y opciones, así que los números de línea pueden no coincidir con los archivos
actuales. Esta sección explica los cambios por **nombre de función o bloque**, que sí son estables.

### Logo con degradado y crédito

- El logo del encabezado dejó de ser un cuadrado plano. Ahora es un `<svg>` con un
  `<linearGradient id="luminaGradient">` que va de `#6D5BFF` a `#4030D6`; dentro lleva una “L”
  trazada con `stroke` y una estrella ámbar. El mismo diseño se repite en el favicon como `data URI`.
- El pie de las tres páginas incluye `<p class="credit">Creado por Libia Berríos</p>`.
- **Por qué:** el degradado da identidad propia y el crédito deja claro quién hizo el trabajo.

### Ocho herramientas de dibujo

`detalle.html` declara los botones con `data-tool` y `main.js` los conecta con `selectTool()`:

| `data-tool` | Tecla | Qué dibuja |
| --- | --- | --- |
| `pencil` | P | Línea libre siguiendo el puntero. |
| `highlighter` | H | Línea libre gruesa y semitransparente (`globalAlpha = 0.35`). |
| `eraser` | E | Trazo del color del fondo: borra visualmente sin borrar píxeles. |
| `rectangle` | R | Rectángulo entre el primer y el último punto. |
| `ellipse` | O | Elipse inscrita entre el primer y el último punto. |
| `line` | L | Línea recta entre el primer y el último punto. |
| `arrow` | A | Línea recta con dos segmentos que forman la punta de flecha. |
| `text` | T | Pide un texto con `window.prompt` y lo pinta con `fillText`. |

- `drawStroke()` decide la forma con `if/else`: `rectangle` usa `strokeRect`, `ellipse` usa
  `ctx.ellipse`, `text` usa `fillText` y el resto une puntos con `lineTo`.
- La flecha calcula el ángulo con `Math.atan2` y dibuja la punta con dos líneas a ±30°.
- `selectTool()` actualiza `aria-pressed` y la clase `is-active` para que el botón activo se vea y se
  anuncie correctamente.

### Fondo, cuadrícula y zoom

- `canvas-background` cambia el fondo de la pizarra (`#FFFFFF`, `#FFF7E6`, `#F3F0FF`, `#EAF7F2`,
  `#101426`). `drawBackground()` lo pinta y el borrador usa ese mismo color.
- `canvas-grid` activa una cuadrícula de puntos. El paso cambia según el ancho (`32` o `20` px) y el
  color se adapta al fondo oscuro.
- El zoom se guarda en la variable `zoom` (de `0.5` a `3`). `paint()` aplica
  `ctx.translate` + `ctx.scale` alrededor del centro; `relativePoint()` invierte esa transformación
  para que el trazo caiga donde está el puntero.
- Botones `zoom-in`, `zoom-out` y `zoom-reset`, rueda con `Ctrl` y teclas `+`, `-`, `0`.
- **Por qué:** el mismo dibujo se puede revisar de cerca sin cambiar las coordenadas guardadas, que
  siguen normalizadas entre 0 y 1.

### Guardado, historial y exportación

- `sync()` copia el estado vivo (`strokes`, título, fondo, cuadrícula) al objeto `board` y llama a
  `persist()`, que escribe en `localStorage`.
- `commit()` agrega una copia al historial; `travel(step)` mueve el índice y restaura esa copia.
  `refreshHistoryButtons()` desactiva Deshacer/Rehacer cuando no hay adónde ir.
- `exportPng()` dibuja en un canvas de 1600 × 1000 con el fondo y la cuadrícula actuales, y descarga
  el PNG con un nombre derivado del título.
- `duplicateBoard()` y `deleteBoard()` se usan desde las tarjetas del listado; ambas piden confirmación
  antes de borrar.
- `normalizeBoard()` migra datos viejos: convierte `rect` en `rectangle`, completa `background` y
  `grid`, y descarta trazos corruptos. Así una pizarra guardada con la primera versión sigue abriendo.

### Accesibilidad y responsive

- Los botones conservan `aria-pressed`; el estado de guardado usa `role="status"` y `aria-live`.
- El canvas mantiene `aria-label` y `role="img"`, y el texto de ayuda explica los atajos.
- Las media queries siguen apilando el toolbar y el lienzo en pantallas angostas; el canvas se
  redimensiona con `getBoundingClientRect()` y `devicePixelRatio`, no con un tamaño fijo.

## `clon/index.html`

| Línea | Código | ¿Qué hace? |
| --- | --- | --- |
| 1 | `<!doctype html>` | Declara el documento como HTML5 para que el navegador use el modo estándar. |
| 2 | `<html lang="es">` | Abre el documento y fija el idioma; lang='es' ayuda a pronunciar el contenido y al SEO. |
| 3 | `<head>` | Abre los metadatos que el navegador necesita antes de dibujar. |
| 4 | `<meta charset="UTF-8" />` | Declara UTF-8 para que tildes, ñ y el signo · se lean correctamente en cualquier navegador. |
| 5 | `<meta name="viewport" content="width=device-width, initial-scale=1" />` | Ajusta el ancho al del dispositivo con escala inicial 1; no se añade user-scalable=no para no bloquear el zoom. |
| 6 | `<meta name="description" content="Lumina: pizarra de dibujo digital para crear y guardar ideas en tu navegador." />` | Aporta un resumen breve para buscadores y lectores de pantalla. |
| 7 | `<title>Lumina · Inicio</title>` | Define el título que aparece en la pestaña del navegador. |
| 8 | `<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%235B4BFF'/%3E%3Cpath d='M32 8l6 18 18 6-18 6-6 18-6-18-18-6 18-6z' fill='%23FFB020'/%3E%3C/svg%3E" />` | Pone un favicon SVG propio codificado como data URI: no descarga archivos y usa violeta y ámbar de la marca. |
| 9 | `<link rel="stylesheet" href="./styles.css" />` | Enlaza la hoja CSS única y compartida por las tres pantallas, para no repetir estilos. |
| 10 | `</head>` | Cierra el elemento head (metadatos) abierto antes, para mantener el HTML bien anidado. |
| 11 | `<body data-page="home">` | Abre el contenido visible de la pantalla. |
| 12 | `<a class="skip-link" href="#main-content">Saltar al contenido</a>` | Abre un enlace; aplica la clase 'skip-link' para compartir estilos; href='#main-content' salta directamente al contenido principal con el teclado. |
| 13 | `<header class="site-header">` | Abre la cabecera semántica, reconocible por lectores de pantalla; aplica la clase 'site-header' para compartir estilos. |
| 14 | `<div class="wrap header-inner">` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'wrap' y 'header-inner' para compartir estilos. |
| 15 | `<a class="brand" href="./index.html" aria-label="Lumina, ir al inicio">` | Abre un enlace; aplica la clase 'brand' para compartir estilos; aria-label='Lumina, ir al inicio' le da un nombre a los lectores de pantalla; href='./index.html' permite navegar con o sin JavaScript. |
| 16 | `<svg class="brand-mark" viewBox="0 0 48 48" aria-hidden="true" focusable="false">` | Abre un icono vectorial inline, dibujado aquí sin archivos externos; aplica la clase 'brand-mark' para compartir estilos; aria-hidden='true' lo marca como decorativo y lo oculta al lector de pantalla; viewBox fija un sistema de coordenadas estable para el icono; focusable='false' evita que el SVG reciba foco. |
| 17 | `<rect width="48" height="48" rx="13" fill="#5B4BFF" />` | Dibuja la base redondeada del logo propio; fill aplica un color de la paleta Lumina. |
| 18 | `<path d="M24 6l4.5 13.5L42 24l-13.5 4.5L24 42l-4.5-13.5L6 24l13.5-4.5z" fill="#FFB020" />` | Dibuja la estrella del logo propio con los colores de Lumina; fill aplica un color de la paleta Lumina. |
| 19 | `</svg>` | Cierra el elemento svg (icono) abierto antes, para mantener el HTML bien anidado. |
| 20 | `<span>Lumina</span>` | Abre un fragmento de texto en línea. |
| 21 | `</a>` | Cierra el elemento a (enlace) abierto antes, para mantener el HTML bien anidado. |
| 22 | `<button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav">Menú</button>` | Abre un botón que JavaScript puede activar; aplica la clase 'menu-toggle' para compartir estilos; aria-expanded informa de si el menú está abierto (lo cambia main.js); aria-controls relaciona el botón con el menú 'site-nav'; type='button' define su comportamiento. |
| 23 | `<nav id="site-nav" class="site-nav" aria-label="Navegación principal">` | Abre la navegación principal con un nombre accesible; aplica la clase 'site-nav' para compartir estilos; el id 'site-nav' permite a CSS y JavaScript encontrarlo; aria-label='Navegación principal' le da un nombre a los lectores de pantalla. |
| 24 | `<a href="./index.html" aria-current="page">Inicio</a>` | Abre un enlace; aria-current='page' anuncia que es la sección activa; href='./index.html' permite navegar con o sin JavaScript. |
| 25 | `<a href="./listado.html">Mis pizarras</a>` | Abre un enlace; href='./listado.html' permite navegar con o sin JavaScript. |
| 26 | `<a href="./detalle.html">Editor</a>` | Abre un enlace; href='./detalle.html' permite navegar con o sin JavaScript. |
| 27 | `</nav>` | Cierra el elemento nav (navegación) abierto antes, para mantener el HTML bien anidado. |
| 28 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 29 | `</header>` | Cierra el elemento header (cabecera) abierto antes, para mantener el HTML bien anidado. |
| 30 | `<main id="main-content">` | Abre el contenido principal; sirve de destino al enlace de salto; el id 'main-content' permite a CSS y JavaScript encontrarlo. |
| 31 | `<section class="wrap hero">` | Abre una sección agrupada bajo un título; aplica la clase 'wrap' y 'hero' para compartir estilos. |
| 32 | `<div class="hero-copy">` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'hero-copy' para compartir estilos. |
| 33 | `<p class="eyebrow">Tu espacio para crear</p>` | Abre un párrafo de texto; aplica la clase 'eyebrow' para compartir estilos. |
| 34 | `<h1>Dibuja tus ideas, guárdalas donde quieras.</h1>` | Abre el título principal de la pantalla. |
| 35 | `<p class="lead">Una pizarra ligera que funciona en tu navegador, con mouse o con el dedo.</p>` | Abre un párrafo de texto; aplica la clase 'lead' para compartir estilos. |
| 36 | `<div class="hero-actions">` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'hero-actions' para compartir estilos. |
| 37 | `<a class="button button-primary" href="./detalle.html" data-new-board>Abrir lienzo</a>` | Abre un enlace; aplica la clase 'button' y 'button-primary' para compartir estilos; href='./detalle.html' permite navegar con o sin JavaScript; data-new-board lo conecta con la creación de pizarras en main.js. |
| 38 | `<a class="button" href="./listado.html">Ver mis pizarras</a>` | Abre un enlace; aplica la clase 'button' para compartir estilos; href='./listado.html' permite navegar con o sin JavaScript. |
| 39 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 40 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 41 | `<div class="hero-art" aria-hidden="true">` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'hero-art' para compartir estilos; aria-hidden='true' lo marca como decorativo y lo oculta al lector de pantalla. |
| 42 | `<canvas id="hero-canvas" width="480" height="320"></canvas>` | Abre un lienzo 2D que se pinta desde JavaScript; el id 'hero-canvas' permite a CSS y JavaScript encontrarlo; width/height fijan el tamaño inicial del lienzo. |
| 43 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 44 | `</section>` | Cierra el elemento section (sección) abierto antes, para mantener el HTML bien anidado. |
| 45 | `<section class="wrap section" aria-labelledby="features-title">` | Abre una sección agrupada bajo un título; aplica la clase 'wrap' y 'section' para compartir estilos. |
| 46 | `<div class="section-heading">` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'section-heading' para compartir estilos. |
| 47 | `<h2 id="features-title">Todo lo que necesitas para empezar</h2>` | Abre un subtítulo de sección o grupo; el id 'features-title' permite a CSS y JavaScript encontrarlo. |
| 48 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 49 | `<div class="feature-grid">` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'feature-grid' para compartir estilos. |
| 50 | `<article class="card feature-card">` | Abre una tarjeta independiente de la cuadrícula; aplica la clase 'card' y 'feature-card' para compartir estilos. |
| 51 | `<span class="feature-index" aria-hidden="true">01</span>` | Abre un fragmento de texto en línea; aplica la clase 'feature-index' para compartir estilos; aria-hidden='true' lo marca como decorativo y lo oculta al lector de pantalla. |
| 52 | `<h3>Dibuja con libertad</h3>` | Abre el título de una tarjeta. |
| 53 | `<p>Lápiz, borrador, rectángulos y líneas con un solo toque.</p>` | Abre un párrafo de texto. |
| 54 | `</article>` | Cierra el elemento article (tarjeta) abierto antes, para mantener el HTML bien anidado. |
| 55 | `<article class="card feature-card">` | Abre una tarjeta independiente de la cuadrícula; aplica la clase 'card' y 'feature-card' para compartir estilos. |
| 56 | `<span class="feature-index" aria-hidden="true">02</span>` | Abre un fragmento de texto en línea; aplica la clase 'feature-index' para compartir estilos; aria-hidden='true' lo marca como decorativo y lo oculta al lector de pantalla. |
| 57 | `<h3>Guarda al instante</h3>` | Abre el título de una tarjeta. |
| 58 | `<p>Cada trazo queda en tu navegador y vuelve a aparecer al abrir.</p>` | Abre un párrafo de texto. |
| 59 | `</article>` | Cierra el elemento article (tarjeta) abierto antes, para mantener el HTML bien anidado. |
| 60 | `<article class="card feature-card">` | Abre una tarjeta independiente de la cuadrícula; aplica la clase 'card' y 'feature-card' para compartir estilos. |
| 61 | `<span class="feature-index" aria-hidden="true">03</span>` | Abre un fragmento de texto en línea; aplica la clase 'feature-index' para compartir estilos; aria-hidden='true' lo marca como decorativo y lo oculta al lector de pantalla. |
| 62 | `<h3>Comparte tu obra</h3>` | Abre el título de una tarjeta. |
| 63 | `<p>Exporta la pizarra como imagen PNG sin salir de la página.</p>` | Abre un párrafo de texto. |
| 64 | `</article>` | Cierra el elemento article (tarjeta) abierto antes, para mantener el HTML bien anidado. |
| 65 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 66 | `</section>` | Cierra el elemento section (sección) abierto antes, para mantener el HTML bien anidado. |
| 67 | `<section class="wrap section" aria-labelledby="recent-title">` | Abre una sección agrupada bajo un título; aplica la clase 'wrap' y 'section' para compartir estilos. |
| 68 | `<div class="section-heading">` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'section-heading' para compartir estilos. |
| 69 | `<h2 id="recent-title">Pizarras recientes</h2>` | Abre un subtítulo de sección o grupo; el id 'recent-title' permite a CSS y JavaScript encontrarlo. |
| 70 | `<a href="./listado.html">Ver todas</a>` | Abre un enlace; href='./listado.html' permite navegar con o sin JavaScript. |
| 71 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 72 | `<ul id="recent-list" class="board-grid" aria-live="polite">` | Abre una lista semántica de pizarras; aplica la clase 'board-grid' para compartir estilos; el id 'recent-list' permite a CSS y JavaScript encontrarlo; aria-live='polite' anuncia los cambios sin interrumpir al usuario. |
| 73 | `<li class="card muted">Activa JavaScript para ver tus pizarras guardadas.</li>` | Abre un elemento de esa lista; aplica la clase 'card' y 'muted' para compartir estilos. |
| 74 | `</ul>` | Cierra el elemento ul (lista) abierto antes, para mantener el HTML bien anidado. |
| 75 | `</section>` | Cierra el elemento section (sección) abierto antes, para mantener el HTML bien anidado. |
| 76 | `</main>` | Cierra el elemento main (contenido principal) abierto antes, para mantener el HTML bien anidado. |
| 77 | `<footer class="site-footer">` | Abre el pie de página semántico; aplica la clase 'site-footer' para compartir estilos. |
| 78 | `<div class="wrap">` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'wrap' para compartir estilos. |
| 79 | `<p>Lumina · Pizarra de dibujo digital</p>` | Abre un párrafo de texto. |
| 80 | `<p>Proyecto académico · HTML, CSS y JavaScript puro</p>` | Abre un párrafo de texto. |
| 81 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 82 | `</footer>` | Cierra el elemento footer (pie) abierto antes, para mantener el HTML bien anidado. |
| 83 | `<script src="./main.js"></script>` | Carga el único archivo JavaScript compartido. |
| 84 | `</body>` | Cierra el elemento body (cuerpo) abierto antes, para mantener el HTML bien anidado. |
| 85 | `</html>` | Cierra el elemento html (bloque) abierto antes, para mantener el HTML bien anidado. |

_85 líneas significantes documentadas._

## `clon/listado.html`

| Línea | Código | ¿Qué hace? |
| --- | --- | --- |
| 1 | `<!doctype html>` | Declara el documento como HTML5 para que el navegador use el modo estándar. |
| 2 | `<html lang="es">` | Abre el documento y fija el idioma; lang='es' ayuda a pronunciar el contenido y al SEO. |
| 3 | `<head>` | Abre los metadatos que el navegador necesita antes de dibujar. |
| 4 | `<meta charset="UTF-8" />` | Declara UTF-8 para que tildes, ñ y el signo · se lean correctamente en cualquier navegador. |
| 5 | `<meta name="viewport" content="width=device-width, initial-scale=1" />` | Ajusta el ancho al del dispositivo con escala inicial 1; no se añade user-scalable=no para no bloquear el zoom. |
| 6 | `<meta name="description" content="Busca, filtra y organiza tus pizarras guardadas en Lumina." />` | Aporta un resumen breve para buscadores y lectores de pantalla. |
| 7 | `<title>Lumina · Mis pizarras</title>` | Define el título que aparece en la pestaña del navegador. |
| 8 | `<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%235B4BFF'/%3E%3Cpath d='M32 8l6 18 18 6-18 6-6 18-6-18-18-6 18-6z' fill='%23FFB020'/%3E%3C/svg%3E" />` | Pone un favicon SVG propio codificado como data URI: no descarga archivos y usa violeta y ámbar de la marca. |
| 9 | `<link rel="stylesheet" href="./styles.css" />` | Enlaza la hoja CSS única y compartida por las tres pantallas, para no repetir estilos. |
| 10 | `</head>` | Cierra el elemento head (metadatos) abierto antes, para mantener el HTML bien anidado. |
| 11 | `<body data-page="list">` | Abre el contenido visible de la pantalla. |
| 12 | `<a class="skip-link" href="#main-content">Saltar al contenido</a>` | Abre un enlace; aplica la clase 'skip-link' para compartir estilos; href='#main-content' salta directamente al contenido principal con el teclado. |
| 13 | `<header class="site-header">` | Abre la cabecera semántica, reconocible por lectores de pantalla; aplica la clase 'site-header' para compartir estilos. |
| 14 | `<div class="wrap header-inner">` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'wrap' y 'header-inner' para compartir estilos. |
| 15 | `<a class="brand" href="./index.html" aria-label="Lumina, ir al inicio">` | Abre un enlace; aplica la clase 'brand' para compartir estilos; aria-label='Lumina, ir al inicio' le da un nombre a los lectores de pantalla; href='./index.html' permite navegar con o sin JavaScript. |
| 16 | `<svg class="brand-mark" viewBox="0 0 48 48" aria-hidden="true" focusable="false">` | Abre un icono vectorial inline, dibujado aquí sin archivos externos; aplica la clase 'brand-mark' para compartir estilos; aria-hidden='true' lo marca como decorativo y lo oculta al lector de pantalla; viewBox fija un sistema de coordenadas estable para el icono; focusable='false' evita que el SVG reciba foco. |
| 17 | `<rect width="48" height="48" rx="13" fill="#5B4BFF" />` | Dibuja la base redondeada del logo propio; fill aplica un color de la paleta Lumina. |
| 18 | `<path d="M24 6l4.5 13.5L42 24l-13.5 4.5L24 42l-4.5-13.5L6 24l13.5-4.5z" fill="#FFB020" />` | Dibuja la estrella del logo propio con los colores de Lumina; fill aplica un color de la paleta Lumina. |
| 19 | `</svg>` | Cierra el elemento svg (icono) abierto antes, para mantener el HTML bien anidado. |
| 20 | `<span>Lumina</span>` | Abre un fragmento de texto en línea. |
| 21 | `</a>` | Cierra el elemento a (enlace) abierto antes, para mantener el HTML bien anidado. |
| 22 | `<button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav">Menú</button>` | Abre un botón que JavaScript puede activar; aplica la clase 'menu-toggle' para compartir estilos; aria-expanded informa de si el menú está abierto (lo cambia main.js); aria-controls relaciona el botón con el menú 'site-nav'; type='button' define su comportamiento. |
| 23 | `<nav id="site-nav" class="site-nav" aria-label="Navegación principal">` | Abre la navegación principal con un nombre accesible; aplica la clase 'site-nav' para compartir estilos; el id 'site-nav' permite a CSS y JavaScript encontrarlo; aria-label='Navegación principal' le da un nombre a los lectores de pantalla. |
| 24 | `<a href="./index.html">Inicio</a>` | Abre un enlace; href='./index.html' permite navegar con o sin JavaScript. |
| 25 | `<a href="./listado.html" aria-current="page">Mis pizarras</a>` | Abre un enlace; aria-current='page' anuncia que es la sección activa; href='./listado.html' permite navegar con o sin JavaScript. |
| 26 | `<a href="./detalle.html">Editor</a>` | Abre un enlace; href='./detalle.html' permite navegar con o sin JavaScript. |
| 27 | `</nav>` | Cierra el elemento nav (navegación) abierto antes, para mantener el HTML bien anidado. |
| 28 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 29 | `</header>` | Cierra el elemento header (cabecera) abierto antes, para mantener el HTML bien anidado. |
| 30 | `<main id="main-content" class="wrap page">` | Abre el contenido principal; sirve de destino al enlace de salto; aplica la clase 'wrap' y 'page' para compartir estilos; el id 'main-content' permite a CSS y JavaScript encontrarlo. |
| 31 | `<div class="page-heading">` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'page-heading' para compartir estilos. |
| 32 | `<div>` | Abre un contenedor para aplicar estilos en conjunto. |
| 33 | `<p class="eyebrow">Tu biblioteca</p>` | Abre un párrafo de texto; aplica la clase 'eyebrow' para compartir estilos. |
| 34 | `<h1>Mis pizarras</h1>` | Abre el título principal de la pantalla. |
| 35 | `<p class="muted">Todas tus ideas guardadas en este navegador.</p>` | Abre un párrafo de texto; aplica la clase 'muted' para compartir estilos. |
| 36 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 37 | `<button class="button button-primary" type="button" data-new-board>Nueva pizarra</button>` | Abre un botón que JavaScript puede activar; aplica la clase 'button' y 'button-primary' para compartir estilos; type='button' define su comportamiento; data-new-board lo conecta con la creación de pizarras en main.js. |
| 38 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 39 | `<section class="filter-bar" aria-label="Filtros de pizarras">` | Abre una sección agrupada bajo un título; aplica la clase 'filter-bar' para compartir estilos; aria-label='Filtros de pizarras' le da un nombre a los lectores de pantalla. |
| 40 | `<div class="field">` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'field' para compartir estilos. |
| 41 | `<label for="board-search">Buscar</label>` | Abre una etiqueta accesible asociada a un campo; for='board-search' lo asocia a ese campo y mejora la accesibilidad. |
| 42 | `<input id="board-search" type="search" placeholder="Escribe un título…" autocomplete="off" />` | Abre un campo de entrada; el id 'board-search' permite a CSS y JavaScript encontrarlo; type='search' define su comportamiento; el placeholder da una pista visual al usuario; autocomplete='off' evita sugerencias del navegador. |
| 43 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 44 | `<div class="field">` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'field' para compartir estilos. |
| 45 | `<label for="board-filter">Filtrar</label>` | Abre una etiqueta accesible asociada a un campo; for='board-filter' lo asocia a ese campo y mejora la accesibilidad. |
| 46 | `<select id="board-filter">` | Abre un desplegable de filtro; el id 'board-filter' permite a CSS y JavaScript encontrarlo. |
| 47 | `<option value="all">Todas las pizarras</option>` | Abre una opción del desplegable. |
| 48 | `<option value="recent">Recientes (7 días)</option>` | Abre una opción del desplegable. |
| 49 | `<option value="empty">Sin dibujo</option>` | Abre una opción del desplegable. |
| 50 | `</select>` | Cierra el elemento select (desplegable) abierto antes, para mantener el HTML bien anidado. |
| 51 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 52 | `</section>` | Cierra el elemento section (sección) abierto antes, para mantener el HTML bien anidado. |
| 53 | `<p id="result-count" class="muted result-count" aria-live="polite"></p>` | Abre un párrafo de texto; aplica la clase 'muted' y 'result-count' para compartir estilos; el id 'result-count' permite a CSS y JavaScript encontrarlo; aria-live='polite' anuncia los cambios sin interrumpir al usuario. |
| 54 | `<ul id="board-grid" class="board-grid"></ul>` | Abre una lista semántica de pizarras; aplica la clase 'board-grid' para compartir estilos; el id 'board-grid' permite a CSS y JavaScript encontrarlo. |
| 55 | `<div id="empty-state" class="empty-state" hidden>` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'empty-state' para compartir estilos; el id 'empty-state' permite a CSS y JavaScript encontrarlo; hidden lo oculta hasta que JavaScript lo necesite. |
| 56 | `<p class="empty-mark" aria-hidden="true">✦</p>` | Abre un párrafo de texto; aplica la clase 'empty-mark' para compartir estilos; aria-hidden='true' lo marca como decorativo y lo oculta al lector de pantalla. |
| 57 | `<h2>Aún no hay pizarras aquí</h2>` | Abre un subtítulo de sección o grupo. |
| 58 | `<p class="muted">Crea una pizarra nueva o cambia los filtros para ver otras.</p>` | Abre un párrafo de texto; aplica la clase 'muted' para compartir estilos. |
| 59 | `<button class="button button-amber" type="button" data-new-board>Crear mi primera pizarra</button>` | Abre un botón que JavaScript puede activar; aplica la clase 'button' y 'button-amber' para compartir estilos; type='button' define su comportamiento; data-new-board lo conecta con la creación de pizarras en main.js. |
| 60 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 61 | `</main>` | Cierra el elemento main (contenido principal) abierto antes, para mantener el HTML bien anidado. |
| 62 | `<footer class="site-footer">` | Abre el pie de página semántico; aplica la clase 'site-footer' para compartir estilos. |
| 63 | `<div class="wrap">` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'wrap' para compartir estilos. |
| 64 | `<p>Lumina · Pizarra de dibujo digital</p>` | Abre un párrafo de texto. |
| 65 | `<p>Proyecto académico · HTML, CSS y JavaScript puro</p>` | Abre un párrafo de texto. |
| 66 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 67 | `</footer>` | Cierra el elemento footer (pie) abierto antes, para mantener el HTML bien anidado. |
| 68 | `<script src="./main.js"></script>` | Carga el único archivo JavaScript compartido. |
| 69 | `</body>` | Cierra el elemento body (cuerpo) abierto antes, para mantener el HTML bien anidado. |
| 70 | `</html>` | Cierra el elemento html (bloque) abierto antes, para mantener el HTML bien anidado. |

_70 líneas significantes documentadas._

## `clon/detalle.html`

| Línea | Código | ¿Qué hace? |
| --- | --- | --- |
| 1 | `<!doctype html>` | Declara el documento como HTML5 para que el navegador use el modo estándar. |
| 2 | `<html lang="es">` | Abre el documento y fija el idioma; lang='es' ayuda a pronunciar el contenido y al SEO. |
| 3 | `<head>` | Abre los metadatos que el navegador necesita antes de dibujar. |
| 4 | `<meta charset="UTF-8" />` | Declara UTF-8 para que tildes, ñ y el signo · se lean correctamente en cualquier navegador. |
| 5 | `<meta name="viewport" content="width=device-width, initial-scale=1" />` | Ajusta el ancho al del dispositivo con escala inicial 1; no se añade user-scalable=no para no bloquear el zoom. |
| 6 | `<meta name="description" content="Editor de pizarras de Lumina: dibuja, guarda y exporta en PNG." />` | Aporta un resumen breve para buscadores y lectores de pantalla. |
| 7 | `<title>Lumina · Editor</title>` | Define el título que aparece en la pestaña del navegador. |
| 8 | `<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 64 64'%3E%3Crect width='64' height='64' rx='16' fill='%235B4BFF'/%3E%3Cpath d='M32 8l6 18 18 6-18 6-6 18-6-18-18-6 18-6z' fill='%23FFB020'/%3E%3C/svg%3E" />` | Pone un favicon SVG propio codificado como data URI: no descarga archivos y usa violeta y ámbar de la marca. |
| 9 | `<link rel="stylesheet" href="./styles.css" />` | Enlaza la hoja CSS única y compartida por las tres pantallas, para no repetir estilos. |
| 10 | `</head>` | Cierra el elemento head (metadatos) abierto antes, para mantener el HTML bien anidado. |
| 11 | `<body data-page="editor">` | Abre el contenido visible de la pantalla. |
| 12 | `<a class="skip-link" href="#main-content">Saltar al contenido</a>` | Abre un enlace; aplica la clase 'skip-link' para compartir estilos; href='#main-content' salta directamente al contenido principal con el teclado. |
| 13 | `<header class="site-header">` | Abre la cabecera semántica, reconocible por lectores de pantalla; aplica la clase 'site-header' para compartir estilos. |
| 14 | `<div class="wrap header-inner">` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'wrap' y 'header-inner' para compartir estilos. |
| 15 | `<a class="brand" href="./index.html" aria-label="Lumina, ir al inicio">` | Abre un enlace; aplica la clase 'brand' para compartir estilos; aria-label='Lumina, ir al inicio' le da un nombre a los lectores de pantalla; href='./index.html' permite navegar con o sin JavaScript. |
| 16 | `<svg class="brand-mark" viewBox="0 0 48 48" aria-hidden="true" focusable="false">` | Abre un icono vectorial inline, dibujado aquí sin archivos externos; aplica la clase 'brand-mark' para compartir estilos; aria-hidden='true' lo marca como decorativo y lo oculta al lector de pantalla; viewBox fija un sistema de coordenadas estable para el icono; focusable='false' evita que el SVG reciba foco. |
| 17 | `<rect width="48" height="48" rx="13" fill="#5B4BFF" />` | Dibuja la base redondeada del logo propio; fill aplica un color de la paleta Lumina. |
| 18 | `<path d="M24 6l4.5 13.5L42 24l-13.5 4.5L24 42l-4.5-13.5L6 24l13.5-4.5z" fill="#FFB020" />` | Dibuja la estrella del logo propio con los colores de Lumina; fill aplica un color de la paleta Lumina. |
| 19 | `</svg>` | Cierra el elemento svg (icono) abierto antes, para mantener el HTML bien anidado. |
| 20 | `<span>Lumina</span>` | Abre un fragmento de texto en línea. |
| 21 | `</a>` | Cierra el elemento a (enlace) abierto antes, para mantener el HTML bien anidado. |
| 22 | `<button class="menu-toggle" type="button" aria-expanded="false" aria-controls="site-nav">Menú</button>` | Abre un botón que JavaScript puede activar; aplica la clase 'menu-toggle' para compartir estilos; aria-expanded informa de si el menú está abierto (lo cambia main.js); aria-controls relaciona el botón con el menú 'site-nav'; type='button' define su comportamiento. |
| 23 | `<nav id="site-nav" class="site-nav" aria-label="Navegación principal">` | Abre la navegación principal con un nombre accesible; aplica la clase 'site-nav' para compartir estilos; el id 'site-nav' permite a CSS y JavaScript encontrarlo; aria-label='Navegación principal' le da un nombre a los lectores de pantalla. |
| 24 | `<a href="./index.html">Inicio</a>` | Abre un enlace; href='./index.html' permite navegar con o sin JavaScript. |
| 25 | `<a href="./listado.html">Mis pizarras</a>` | Abre un enlace; href='./listado.html' permite navegar con o sin JavaScript. |
| 26 | `<a href="./detalle.html" aria-current="page">Editor</a>` | Abre un enlace; aria-current='page' anuncia que es la sección activa; href='./detalle.html' permite navegar con o sin JavaScript. |
| 27 | `</nav>` | Cierra el elemento nav (navegación) abierto antes, para mantener el HTML bien anidado. |
| 28 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 29 | `</header>` | Cierra el elemento header (cabecera) abierto antes, para mantener el HTML bien anidado. |
| 30 | `<main id="main-content" class="wrap page">` | Abre el contenido principal; sirve de destino al enlace de salto; aplica la clase 'wrap' y 'page' para compartir estilos; el id 'main-content' permite a CSS y JavaScript encontrarlo. |
| 31 | `<div class="editor-top">` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'editor-top' para compartir estilos. |
| 32 | `<div class="field title-field">` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'field' y 'title-field' para compartir estilos. |
| 33 | `<label for="board-title">Título de la pizarra</label>` | Abre una etiqueta accesible asociada a un campo; for='board-title' lo asocia a ese campo y mejora la accesibilidad. |
| 34 | `<input id="board-title" type="text" maxlength="60" placeholder="Pizarra sin título" autocomplete="off" />` | Abre un campo de entrada; el id 'board-title' permite a CSS y JavaScript encontrarlo; type='text' define su comportamiento; el placeholder da una pista visual al usuario; maxlength=60 evita títulos excesivamente largos; autocomplete='off' evita sugerencias del navegador. |
| 35 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 36 | `<div class="save-group">` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'save-group' para compartir estilos. |
| 37 | `<p id="save-status" class="save-status" role="status" aria-live="polite">Listo para dibujar</p>` | Abre un párrafo de texto; aplica la clase 'save-status' para compartir estilos; el id 'save-status' permite a CSS y JavaScript encontrarlo; aria-live='polite' anuncia los cambios sin interrumpir al usuario; role='status' describe su función al lector de pantalla. |
| 38 | `<button class="button button-amber" type="button" data-action="save">Guardar</button>` | Abre un botón que JavaScript puede activar; aplica la clase 'button' y 'button-amber' para compartir estilos; type='button' define su comportamiento; data-action='save' identifica la acción del editor. |
| 39 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 40 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 41 | `<div class="editor-layout">` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'editor-layout' para compartir estilos. |
| 42 | `<aside class="toolbar" aria-label="Herramientas de dibujo">` | Abre el panel lateral de herramientas del editor; aplica la clase 'toolbar' para compartir estilos; aria-label='Herramientas de dibujo' le da un nombre a los lectores de pantalla. |
| 43 | `<div class="tool-group">` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'tool-group' para compartir estilos. |
| 44 | `<h2 class="tool-title">Herramientas</h2>` | Abre un subtítulo de sección o grupo; aplica la clase 'tool-title' para compartir estilos. |
| 45 | `<div class="tool-list" role="group" aria-label="Herramienta de trazo">` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'tool-list' para compartir estilos; aria-label='Herramienta de trazo' le da un nombre a los lectores de pantalla; role='group' describe su función al lector de pantalla. |
| 46 | `<button class="tool-button is-active" type="button" data-tool="pencil" aria-pressed="true"><span aria-hidden="true">✎</span> Lápiz</button>` | Abre un botón que JavaScript puede activar; aplica la clase 'tool-button' y 'is-active' para compartir estilos; aria-hidden='true' lo marca como decorativo y lo oculta al lector de pantalla; type='button' define su comportamiento; data-tool='pencil' identifica la herramienta que main.js activará. |
| 47 | `<button class="tool-button" type="button" data-tool="eraser" aria-pressed="false"><span aria-hidden="true">⌫</span> Borrador</button>` | Abre un botón que JavaScript puede activar; aplica la clase 'tool-button' para compartir estilos; aria-hidden='true' lo marca como decorativo y lo oculta al lector de pantalla; type='button' define su comportamiento; data-tool='eraser' identifica la herramienta que main.js activará. |
| 48 | `<button class="tool-button" type="button" data-tool="rect" aria-pressed="false"><span aria-hidden="true">▭</span> Rectángulo</button>` | Abre un botón que JavaScript puede activar; aplica la clase 'tool-button' para compartir estilos; aria-hidden='true' lo marca como decorativo y lo oculta al lector de pantalla; type='button' define su comportamiento; data-tool='rect' identifica la herramienta que main.js activará. |
| 49 | `<button class="tool-button" type="button" data-tool="line" aria-pressed="false"><span aria-hidden="true">╱</span> Línea</button>` | Abre un botón que JavaScript puede activar; aplica la clase 'tool-button' para compartir estilos; aria-hidden='true' lo marca como decorativo y lo oculta al lector de pantalla; type='button' define su comportamiento; data-tool='line' identifica la herramienta que main.js activará. |
| 50 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 51 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 52 | `<div class="tool-group">` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'tool-group' para compartir estilos. |
| 53 | `<h2 class="tool-title">Color</h2>` | Abre un subtítulo de sección o grupo; aplica la clase 'tool-title' para compartir estilos. |
| 54 | `<div class="color-row" role="group" aria-label="Color del trazo">` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'color-row' para compartir estilos; aria-label='Color del trazo' le da un nombre a los lectores de pantalla; role='group' describe su función al lector de pantalla. |
| 55 | `<button class="color-swatch is-active" type="button" data-color="#101426" style="--swatch: #101426" aria-label="Color oscuro" aria-pressed="true"></button>` | Abre un botón que JavaScript puede activar; aplica la clase 'color-swatch' y 'is-active' para compartir estilos; aria-label='Color oscuro' le da un nombre a los lectores de pantalla; type='button' define su comportamiento; data-color='#101426' es el color que aplicará main.js; la variable CSS --swatch pinta la muestra de color. |
| 56 | `<button class="color-swatch" type="button" data-color="#5B4BFF" style="--swatch: #5B4BFF" aria-label="Color violeta" aria-pressed="false"></button>` | Abre un botón que JavaScript puede activar; aplica la clase 'color-swatch' para compartir estilos; aria-label='Color violeta' le da un nombre a los lectores de pantalla; type='button' define su comportamiento; data-color='#5B4BFF' es el color que aplicará main.js; la variable CSS --swatch pinta la muestra de color. |
| 57 | `<button class="color-swatch" type="button" data-color="#FFB020" style="--swatch: #FFB020" aria-label="Color ámbar" aria-pressed="false"></button>` | Abre un botón que JavaScript puede activar; aplica la clase 'color-swatch' para compartir estilos; aria-label='Color ámbar' le da un nombre a los lectores de pantalla; type='button' define su comportamiento; data-color='#FFB020' es el color que aplicará main.js; la variable CSS --swatch pinta la muestra de color. |
| 58 | `<button class="color-swatch" type="button" data-color="#F0647B" style="--swatch: #F0647B" aria-label="Color coral" aria-pressed="false"></button>` | Abre un botón que JavaScript puede activar; aplica la clase 'color-swatch' para compartir estilos; aria-label='Color coral' le da un nombre a los lectores de pantalla; type='button' define su comportamiento; data-color='#F0647B' es el color que aplicará main.js; la variable CSS --swatch pinta la muestra de color. |
| 59 | `<button class="color-swatch" type="button" data-color="#168AAD" style="--swatch: #168AAD" aria-label="Color azul" aria-pressed="false"></button>` | Abre un botón que JavaScript puede activar; aplica la clase 'color-swatch' para compartir estilos; aria-label='Color azul' le da un nombre a los lectores de pantalla; type='button' define su comportamiento; data-color='#168AAD' es el color que aplicará main.js; la variable CSS --swatch pinta la muestra de color. |
| 60 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 61 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 62 | `<div class="tool-group">` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'tool-group' para compartir estilos. |
| 63 | `<label class="tool-title" for="brush-size">Grosor: <output id="size-output" for="brush-size">4 px</output></label>` | Abre una etiqueta accesible asociada a un campo; aplica la clase 'tool-title' para compartir estilos; el id 'size-output' permite a CSS y JavaScript encontrarlo; for='brush-size' lo asocia a ese campo y mejora la accesibilidad. |
| 64 | `<input id="brush-size" type="range" min="2" max="24" step="1" value="4" />` | Abre un campo de entrada; el id 'brush-size' permite a CSS y JavaScript encontrarlo; type='range' define su comportamiento; min/max/step limitan el rango del deslizador; el valor inicial es 4 px. |
| 65 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 66 | `<div class="tool-group">` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'tool-group' para compartir estilos. |
| 67 | `<h2 class="tool-title">Acciones</h2>` | Abre un subtítulo de sección o grupo; aplica la clase 'tool-title' para compartir estilos. |
| 68 | `<div class="actions-grid">` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'actions-grid' para compartir estilos. |
| 69 | `<button class="button" type="button" data-action="undo">Deshacer</button>` | Abre un botón que JavaScript puede activar; aplica la clase 'button' para compartir estilos; type='button' define su comportamiento; data-action='undo' identifica la acción del editor. |
| 70 | `<button class="button" type="button" data-action="redo">Rehacer</button>` | Abre un botón que JavaScript puede activar; aplica la clase 'button' para compartir estilos; type='button' define su comportamiento; data-action='redo' identifica la acción del editor. |
| 71 | `<button class="button" type="button" data-action="clear">Limpiar</button>` | Abre un botón que JavaScript puede activar; aplica la clase 'button' para compartir estilos; type='button' define su comportamiento; data-action='clear' identifica la acción del editor. |
| 72 | `<button class="button" type="button" data-action="export">Exportar PNG</button>` | Abre un botón que JavaScript puede activar; aplica la clase 'button' para compartir estilos; type='button' define su comportamiento; data-action='export' identifica la acción del editor. |
| 73 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 74 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 75 | `</aside>` | Cierra el elemento aside (panel) abierto antes, para mantener el HTML bien anidado. |
| 76 | `<div class="canvas-area">` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'canvas-area' para compartir estilos. |
| 77 | `<div class="canvas-frame">` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'canvas-frame' para compartir estilos. |
| 78 | `<canvas id="drawing-canvas" aria-label="Lienzo de dibujo" role="img">Tu navegador no admite canvas.</canvas>` | Abre un lienzo 2D que se pinta desde JavaScript; el id 'drawing-canvas' permite a CSS y JavaScript encontrarlo; aria-label='Lienzo de dibujo' le da un nombre a los lectores de pantalla; role='img' describe su función al lector de pantalla. |
| 79 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 80 | `<p class="canvas-hint muted">Dibuja con el mouse o con el dedo. Los trazos se guardan automáticamente.</p>` | Abre un párrafo de texto; aplica la clase 'canvas-hint' y 'muted' para compartir estilos. |
| 81 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 82 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 83 | `<p><a href="./listado.html">← Volver a mis pizarras</a></p>` | Abre un párrafo de texto; href='./listado.html' permite navegar con o sin JavaScript. |
| 84 | `</main>` | Cierra el elemento main (contenido principal) abierto antes, para mantener el HTML bien anidado. |
| 85 | `<footer class="site-footer">` | Abre el pie de página semántico; aplica la clase 'site-footer' para compartir estilos. |
| 86 | `<div class="wrap">` | Abre un contenedor para aplicar estilos en conjunto; aplica la clase 'wrap' para compartir estilos. |
| 87 | `<p>Lumina · Pizarra de dibujo digital</p>` | Abre un párrafo de texto. |
| 88 | `<p>Proyecto académico · HTML, CSS y JavaScript puro</p>` | Abre un párrafo de texto. |
| 89 | `</div>` | Cierra el elemento div (contenedor) abierto antes, para mantener el HTML bien anidado. |
| 90 | `</footer>` | Cierra el elemento footer (pie) abierto antes, para mantener el HTML bien anidado. |
| 91 | `<script src="./main.js"></script>` | Carga el único archivo JavaScript compartido. |
| 92 | `</body>` | Cierra el elemento body (cuerpo) abierto antes, para mantener el HTML bien anidado. |
| 93 | `</html>` | Cierra el elemento html (bloque) abierto antes, para mantener el HTML bien anidado. |

_93 líneas significantes documentadas._

## `clon/styles.css`

| Línea | Código | ¿Qué hace? |
| --- | --- | --- |
| 1 | `/* Lumina · hoja de estilos compartida por las tres pantallas. */` | Comentario: explica el propósito del bloque para quien revise el código. |
| 3 | `:root {` | Abre el bloque de variables globales: centralizar la paleta evita repetir colores y facilita cambiarlos. |
| 4 | `--violet: #5B4BFF;` | Define la variable '--violet' con #5B4BFF; se reutiliza con var() en toda la hoja. |
| 5 | `--violet-dark: #4635E6;` | Define la variable '--violet-dark' con #4635E6; se reutiliza con var() en toda la hoja. |
| 6 | `--amber: #FFB020;` | Define la variable '--amber' con #FFB020; se reutiliza con var() en toda la hoja. |
| 7 | `--bg: #F6F7FF;` | Define la variable '--bg' con #F6F7FF; se reutiliza con var() en toda la hoja. |
| 8 | `--dark: #101426;` | Define la variable '--dark' con #101426; se reutiliza con var() en toda la hoja. |
| 9 | `--surface: #FFFFFF;` | Define la variable '--surface' con #FFFFFF; se reutiliza con var() en toda la hoja. |
| 10 | `--ink: #1B1F3A;` | Define la variable '--ink' con #1B1F3A; se reutiliza con var() en toda la hoja. |
| 11 | `--muted: #5F6685;` | Define la variable '--muted' con #5F6685; se reutiliza con var() en toda la hoja. |
| 12 | `--line: #DFE2F3;` | Define la variable '--line' con #DFE2F3; se reutiliza con var() en toda la hoja. |
| 13 | `--radius: 1.25rem;` | Define la variable '--radius' con 1.25rem; se reutiliza con var() en toda la hoja. |
| 14 | `--shadow: 0 14px 34px rgba(16, 20, 38, 0.08);` | Define la variable '--shadow' con 0 14px 34px rgba(16, 20, 38, 0.08); se reutiliza con var() en toda la hoja. |
| 15 | `}` | Cierra la regla o bloque anterior devolviendo el estilo al ámbito superior. |
| 17 | `*,` | Prepara el reset de box-sizing para todos los elementos y sus pseudo-elementos. |
| 18 | `*::before,` | Continúa el selector universal incluyendo los pseudo-elementos ::before y ::after para que el reset cubra todo. |
| 19 | `*::after { box-sizing: border-box; }` | Completa el selector universal del reset de box-sizing. |
| 21 | `html { scroll-behavior: smooth; }` | La regla 'html' aplica hace que el salto al contenido principal sea suave (valor: smooth), para lograr ese comportamiento. |
| 23 | `body {` | La regla 'body' agrupa las declaraciones que siguen. |
| 24 | `margin: 0;` | Ajusta el margen para controlar el espacio exterior (valor: 0). |
| 25 | `min-height: 100vh;` | Garantiza altura mínima para que el pie quede abajo y el lienzo sea usable (valor: 100vh). |
| 26 | `display: flex;` | Define el modelo de maquetación (flex/grid) para organizar los hijos (valor: flex). |
| 27 | `flex-direction: column;` | Apila los elementos en columna para empujar el pie al final (valor: column). |
| 28 | `background: var(--bg);` | Aplica un fondo de la paleta Lumina (valor: var(--bg)). |
| 29 | `color: var(--ink);` | Aplica un color de texto con contraste suficiente (valor: var(--ink)). |
| 30 | `font-family: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;` | Usa tipografía del sistema: no hay que descargar fuentes externas (valor: system-ui, -apple-system, "Segoe UI", Roboto, sans-serif). |
| 31 | `line-height: 1.5;` | Mejora la legibilidad de los párrafos largos (valor: 1.5). |
| 32 | `}` | Cierra la regla o bloque anterior devolviendo el estilo al ámbito superior. |
| 34 | `main { flex: 1; }` | La regla 'main' aplica hace que el elemento crezca y ocupe el espacio disponible (valor: 1), para lograr ese comportamiento. |
| 35 | `img, svg, canvas { max-width: 100%; }` | La regla 'img, svg, canvas' aplica limita el ancho para no perder legibilidad en pantallas grandes (valor: 100%), para lograr ese comportamiento. |
| 36 | `a { color: var(--violet); }` | La regla 'a' aplica aplica un color de texto con contraste suficiente (valor: var(--violet)), para lograr ese comportamiento. |
| 37 | `h1, h2, h3 { line-height: 1.2; letter-spacing: -0.02em; }` | La regla 'h1, h2, h3' aplica mejora la legibilidad de los párrafos largos (valor: 1.2); ajusta el espaciado para dar ritmo a los titulares (valor: -0.02em), para lograr ese comportamiento. |
| 39 | `:focus-visible { outline: 3px solid var(--amber); outline-offset: 3px; }` | La regla ':focus-visible' aplica dibuja un foco ámbar visible para navegación con teclado (valor: 3px solid var(--amber)); separa el foco del borde del elemento (valor: 3px), para lograr ese comportamiento. |
| 41 | `.skip-link {` | La regla '.skip-link' agrupa las declaraciones que siguen. |
| 42 | `position: absolute;` | Permite fijar la cabecera y el toolbar; también sacar el skip-link fuera de pantalla (valor: absolute). |
| 43 | `left: 1rem;` | Sitúa el skip-link cerca del borde izquierdo (valor: 1rem). |
| 44 | `top: -4rem;` | Coloca el skip-link fuera de la vista hasta que reciba foco (valor: -4rem). |
| 45 | `z-index: 50;` | Asegura que cabecera, menú y toolbar queden por encima del contenido (valor: 50). |
| 46 | `padding: 0.6rem 1rem;` | Crea espacio interior para que el contenido no toque el borde (valor: 0.6rem 1rem). |
| 47 | `border-radius: 0.6rem;` | Redondea las esquinas; refuerza la identidad visual Lumina (valor: 0.6rem). |
| 48 | `background: var(--dark);` | Aplica un fondo de la paleta Lumina (valor: var(--dark)). |
| 49 | `color: #fff;` | Aplica un color de texto con contraste suficiente (valor: #fff). |
| 50 | `}` | Cierra la regla o bloque anterior devolviendo el estilo al ámbito superior. |
| 52 | `.skip-link:focus { top: 0.5rem; }` | La regla '.skip-link:focus' aplica coloca el skip-link fuera de la vista hasta que reciba foco (valor: 0.5rem), para lograr ese comportamiento. |
| 54 | `.wrap { width: min(100% - 2rem, 1120px); margin-inline: auto; }` | La regla '.wrap' aplica fija el ancho; usar min(100% - 2rem, 1120px) deja siempre margen lateral (valor: min(100% - 2rem, 1120px)); centra el contenedor con márgenes laterales automáticos (valor: auto), para lograr ese comportamiento. |
| 55 | `.muted { color: var(--muted); }` | La regla '.muted' aplica aplica un color de texto con contraste suficiente (valor: var(--muted)), para lograr ese comportamiento. |
| 57 | `/* Cabecera y navegación */` | Comentario: explica el propósito del bloque para quien revise el código. |
| 58 | `.site-header { position: sticky; top: 0; z-index: 20; background: var(--surface); border-bottom: 1px solid var(--line); }` | La regla '.site-header' aplica permite fijar la cabecera y el toolbar; también sacar el skip-link fuera de pantalla (valor: sticky); coloca el skip-link fuera de la vista hasta que reciba foco (valor: 0); asegura que cabecera, menú y toolbar queden por encima del contenido (valor: 20); aplica un fondo de la paleta Lumina (valor: var(--surface)); separa la miniatura del texto de la tarjeta (valor: 1px solid var(--line)), para lograr ese comportamiento. |
| 59 | `.header-inner { display: flex; align-items: center; justify-content: space-between; gap: 1rem; flex-wrap: wrap; min-height: 4rem; }` | La regla '.header-inner' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: flex); alinea los ejes transversales del contenedor flexible (valor: center); distribuye el espacio principal del contenedor flexible (valor: space-between); separa los elementos de flex/grid sin márgenes individuales (valor: 1rem); permite que los botones y filtros bajen de línea en móvil (valor: wrap); garantiza altura mínima para que el pie quede abajo y el lienzo sea usable (valor: 4rem), para lograr ese comportamiento. |
| 60 | `.brand { display: inline-flex; align-items: center; gap: 0.65rem; color: var(--dark); font-size: 1.15rem; font-weight: 800; letter-spacing: -0.02em; text-decoration: none; }` | La regla '.brand' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: inline-flex); alinea los ejes transversales del contenedor flexible (valor: center); separa los elementos de flex/grid sin márgenes individuales (valor: 0.65rem); aplica un color de texto con contraste suficiente (valor: var(--dark)); escala el texto; clamp() lo adapta entre móvil y escritorio (valor: 1.15rem); aumenta el peso de la letra para jerarquizar la información (valor: 800); ajusta el espaciado para dar ritmo a los titulares (valor: -0.02em); quita el subrayado por defecto de los enlaces botón (valor: none), para lograr ese comportamiento. |
| 61 | `.brand-mark { width: 2rem; height: 2rem; flex: none; }` | La regla '.brand-mark' aplica fija el ancho; usar min(100% - 2rem, 1120px) deja siempre margen lateral (valor: 2rem); fija la altura; min() impide que el lienzo crezca sin control (valor: 2rem); hace que el elemento crezca y ocupe el espacio disponible (valor: none), para lograr ese comportamiento. |
| 62 | `.menu-toggle { display: none; min-height: 44px; padding: 0.5rem 0.9rem; border: 1px solid var(--line); border-radius: 0.75rem; background: var(--bg); color: var(--ink); font: inherit; font-weight: 650; cursor: pointer; }` | La regla '.menu-toggle' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: none); garantiza altura mínima para que el pie quede abajo y el lienzo sea usable (valor: 44px); crea espacio interior para que el contenido no toque el borde (valor: 0.5rem 0.9rem); añade un borde suave que delimita las tarjetas (valor: 1px solid var(--line)); redondea las esquinas; refuerza la identidad visual Lumina (valor: 0.75rem); aplica un fondo de la paleta Lumina (valor: var(--bg)); aplica un color de texto con contraste suficiente (valor: var(--ink)); font: inherit; aumenta el peso de la letra para jerarquizar la información (valor: 650); cambia el cursor para indicar que el elemento es interactivo (valor: pointer), para lograr ese comportamiento. |
| 63 | `.site-nav { display: flex; align-items: center; gap: 0.35rem; }` | La regla '.site-nav' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: flex); alinea los ejes transversales del contenedor flexible (valor: center); separa los elementos de flex/grid sin márgenes individuales (valor: 0.35rem), para lograr ese comportamiento. |
| 64 | `.site-nav a { padding: 0.5rem 0.75rem; border-radius: 0.7rem; color: var(--muted); font-weight: 600; text-decoration: none; }` | La regla '.site-nav a' aplica crea espacio interior para que el contenido no toque el borde (valor: 0.5rem 0.75rem); redondea las esquinas; refuerza la identidad visual Lumina (valor: 0.7rem); aplica un color de texto con contraste suficiente (valor: var(--muted)); aumenta el peso de la letra para jerarquizar la información (valor: 600); quita el subrayado por defecto de los enlaces botón (valor: none), para lograr ese comportamiento. |
| 65 | `.site-nav a:hover { background: var(--bg); color: var(--ink); }` | La regla '.site-nav a:hover' aplica aplica un fondo de la paleta Lumina (valor: var(--bg)); aplica un color de texto con contraste suficiente (valor: var(--ink)), para lograr ese comportamiento. |
| 66 | `.site-nav a[aria-current="page"] { background: rgba(91, 75, 255, 0.12); color: var(--violet); }` | La regla '.site-nav a[aria-current="page"]' aplica aplica un fondo de la paleta Lumina (valor: rgba(91, 75, 255, 0.12)); aplica un color de texto con contraste suficiente (valor: var(--violet)), para lograr ese comportamiento. |
| 68 | `/* Botones reutilizables */` | Comentario: explica el propósito del bloque para quien revise el código. |
| 69 | `.button { display: inline-flex; align-items: center; justify-content: center; gap: 0.5rem; min-height: 44px; padding: 0.65rem 1.1rem; border: 1px solid var(--line); border-radius: 0.85rem; background: var(--surface); color: var(--ink); font: inherit; font-weight: 700; text-decoration: none; cursor: pointer; }` | La regla '.button' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: inline-flex); alinea los ejes transversales del contenedor flexible (valor: center); distribuye el espacio principal del contenedor flexible (valor: center); separa los elementos de flex/grid sin márgenes individuales (valor: 0.5rem); garantiza altura mínima para que el pie quede abajo y el lienzo sea usable (valor: 44px); crea espacio interior para que el contenido no toque el borde (valor: 0.65rem 1.1rem); añade un borde suave que delimita las tarjetas (valor: 1px solid var(--line)); redondea las esquinas; refuerza la identidad visual Lumina (valor: 0.85rem); aplica un fondo de la paleta Lumina (valor: var(--surface)); aplica un color de texto con contraste suficiente (valor: var(--ink)); font: inherit; aumenta el peso de la letra para jerarquizar la información (valor: 700); quita el subrayado por defecto de los enlaces botón (valor: none); cambia el cursor para indicar que el elemento es interactivo (valor: pointer), para lograr ese comportamiento. |
| 70 | `.button:hover { border-color: var(--violet); }` | La regla '.button:hover' aplica border-color: var(--violet), para lograr ese comportamiento. |
| 71 | `.button-primary { background: var(--violet); border-color: var(--violet); color: #fff; }` | La regla '.button-primary' aplica aplica un fondo de la paleta Lumina (valor: var(--violet)); border-color: var(--violet); aplica un color de texto con contraste suficiente (valor: #fff), para lograr ese comportamiento. |
| 72 | `.button-primary:hover { background: var(--violet-dark); border-color: var(--violet-dark); }` | La regla '.button-primary:hover' aplica aplica un fondo de la paleta Lumina (valor: var(--violet-dark)); border-color: var(--violet-dark), para lograr ese comportamiento. |
| 73 | `.button-amber { background: var(--amber); border-color: var(--amber); color: var(--dark); }` | La regla '.button-amber' aplica aplica un fondo de la paleta Lumina (valor: var(--amber)); border-color: var(--amber); aplica un color de texto con contraste suficiente (valor: var(--dark)), para lograr ese comportamiento. |
| 74 | `.button:disabled { opacity: 0.45; cursor: not-allowed; }` | La regla '.button:disabled' aplica atenúa los botones deshabilitados para indicar que no se pueden usar (valor: 0.45); cambia el cursor para indicar que el elemento es interactivo (valor: not-allowed), para lograr ese comportamiento. |
| 76 | `/* Inicio */` | Comentario: explica el propósito del bloque para quien revise el código. |
| 77 | `.hero { display: grid; gap: 2rem; padding: clamp(2.5rem, 6vw, 5rem) 0 1.5rem; align-items: center; }` | La regla '.hero' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: grid); separa los elementos de flex/grid sin márgenes individuales (valor: 2rem); crea espacio interior para que el contenido no toque el borde (valor: clamp(2.5rem, 6vw, 5rem) 0 1.5rem); alinea los ejes transversales del contenedor flexible (valor: center), para lograr ese comportamiento. |
| 78 | `.hero h1 { max-width: 16ch; margin: 0.4rem 0 1rem; font-size: clamp(2.1rem, 6vw, 3.6rem); }` | La regla '.hero h1' aplica limita el ancho para no perder legibilidad en pantallas grandes (valor: 16ch); ajusta el margen para controlar el espacio exterior (valor: 0.4rem 0 1rem); escala el texto; clamp() lo adapta entre móvil y escritorio (valor: clamp(2.1rem, 6vw, 3.6rem)), para lograr ese comportamiento. |
| 79 | `.eyebrow { margin: 0; color: var(--violet); font-size: 0.78rem; font-weight: 800; letter-spacing: 0.14em; text-transform: uppercase; }` | La regla '.eyebrow' aplica ajusta el margen para controlar el espacio exterior (valor: 0); aplica un color de texto con contraste suficiente (valor: var(--violet)); escala el texto; clamp() lo adapta entre móvil y escritorio (valor: 0.78rem); aumenta el peso de la letra para jerarquizar la información (valor: 800); ajusta el espaciado para dar ritmo a los titulares (valor: 0.14em); convierte la etiqueta a mayúsculas para distinguirla visualmente (valor: uppercase), para lograr ese comportamiento. |
| 80 | `.lead { max-width: 52ch; margin: 0 0 1.5rem; color: var(--muted); font-size: 1.05rem; }` | La regla '.lead' aplica limita el ancho para no perder legibilidad en pantallas grandes (valor: 52ch); ajusta el margen para controlar el espacio exterior (valor: 0 0 1.5rem); aplica un color de texto con contraste suficiente (valor: var(--muted)); escala el texto; clamp() lo adapta entre móvil y escritorio (valor: 1.05rem), para lograr ese comportamiento. |
| 81 | `.hero-actions { display: flex; flex-wrap: wrap; gap: 0.75rem; }` | La regla '.hero-actions' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: flex); permite que los botones y filtros bajen de línea en móvil (valor: wrap); separa los elementos de flex/grid sin márgenes individuales (valor: 0.75rem), para lograr ese comportamiento. |
| 82 | `.hero-art { padding: 0.75rem; border-radius: 1.6rem; background: var(--dark); box-shadow: var(--shadow); }` | La regla '.hero-art' aplica crea espacio interior para que el contenido no toque el borde (valor: 0.75rem); redondea las esquinas; refuerza la identidad visual Lumina (valor: 1.6rem); aplica un fondo de la paleta Lumina (valor: var(--dark)); añade profundidad sin imágenes (valor: var(--shadow)), para lograr ese comportamiento. |
| 83 | `.hero-art canvas { display: block; width: 100%; height: auto; border-radius: 1rem; }` | La regla '.hero-art canvas' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: block); fija el ancho; usar min(100% - 2rem, 1120px) deja siempre margen lateral (valor: 100%); fija la altura; min() impide que el lienzo crezca sin control (valor: auto); redondea las esquinas; refuerza la identidad visual Lumina (valor: 1rem), para lograr ese comportamiento. |
| 85 | `/* Secciones y tarjetas */` | Comentario: explica el propósito del bloque para quien revise el código. |
| 86 | `.section { padding: 2rem 0; }` | La regla '.section' aplica crea espacio interior para que el contenido no toque el borde (valor: 2rem 0), para lograr ese comportamiento. |
| 87 | `.section-heading { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: 1rem; margin-bottom: 1rem; }` | La regla '.section-heading' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: flex); permite que los botones y filtros bajen de línea en móvil (valor: wrap); alinea los ejes transversales del contenedor flexible (valor: baseline); distribuye el espacio principal del contenedor flexible (valor: space-between); separa los elementos de flex/grid sin márgenes individuales (valor: 1rem); margin-bottom: 1rem, para lograr ese comportamiento. |
| 88 | `.section-heading h2 { margin: 0; font-size: clamp(1.4rem, 3vw, 1.9rem); }` | La regla '.section-heading h2' aplica ajusta el margen para controlar el espacio exterior (valor: 0); escala el texto; clamp() lo adapta entre móvil y escritorio (valor: clamp(1.4rem, 3vw, 1.9rem)), para lograr ese comportamiento. |
| 89 | `.feature-grid, .board-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 250px), 1fr)); gap: 1rem; margin: 0; padding: 0; list-style: none; }` | La regla '.feature-grid, .board-grid' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: grid); define columnas adaptables: repeat(auto-fit, minmax(...)) crea tarjetas sin media queries (valor: repeat(auto-fit, minmax(min(100%, 250px), 1fr))); separa los elementos de flex/grid sin márgenes individuales (valor: 1rem); ajusta el margen para controlar el espacio exterior (valor: 0); crea espacio interior para que el contenido no toque el borde (valor: 0); quita las viñetas por defecto porque las tarjetas van en rejilla (valor: none), para lograr ese comportamiento. |
| 90 | `.card { padding: 1.25rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }` | La regla '.card' aplica crea espacio interior para que el contenido no toque el borde (valor: 1.25rem); añade un borde suave que delimita las tarjetas (valor: 1px solid var(--line)); redondea las esquinas; refuerza la identidad visual Lumina (valor: var(--radius)); aplica un fondo de la paleta Lumina (valor: var(--surface)), para lograr ese comportamiento. |
| 91 | `.card h3 { margin: 0.75rem 0 0.5rem; }` | La regla '.card h3' aplica ajusta el margen para controlar el espacio exterior (valor: 0.75rem 0 0.5rem), para lograr ese comportamiento. |
| 92 | `.card p { margin: 0; color: var(--muted); }` | La regla '.card p' aplica ajusta el margen para controlar el espacio exterior (valor: 0); aplica un color de texto con contraste suficiente (valor: var(--muted)), para lograr ese comportamiento. |
| 93 | `.feature-index { display: inline-grid; place-items: center; width: 2.25rem; height: 2.25rem; border-radius: 0.7rem; background: rgba(91, 75, 255, 0.12); color: var(--violet); font-weight: 800; }` | La regla '.feature-index' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: inline-grid); centra la numeración de cada tarjeta de función (valor: center); fija el ancho; usar min(100% - 2rem, 1120px) deja siempre margen lateral (valor: 2.25rem); fija la altura; min() impide que el lienzo crezca sin control (valor: 2.25rem); redondea las esquinas; refuerza la identidad visual Lumina (valor: 0.7rem); aplica un fondo de la paleta Lumina (valor: rgba(91, 75, 255, 0.12)); aplica un color de texto con contraste suficiente (valor: var(--violet)); aumenta el peso de la letra para jerarquizar la información (valor: 800), para lograr ese comportamiento. |
| 95 | `/* Tarjetas de pizarras con miniatura */` | Comentario: explica el propósito del bloque para quien revise el código. |
| 96 | `.board-card { display: block; overflow: hidden; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); color: inherit; text-decoration: none; transition: transform 0.15s ease, box-shadow 0.15s ease; }` | La regla '.board-card' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: block); overflow: hidden; añade un borde suave que delimita las tarjetas (valor: 1px solid var(--line)); redondea las esquinas; refuerza la identidad visual Lumina (valor: var(--radius)); aplica un fondo de la paleta Lumina (valor: var(--surface)); aplica un color de texto con contraste suficiente (valor: inherit); quita el subrayado por defecto de los enlaces botón (valor: none); suaviza hover; solo anima transform y sombra por rendimiento (valor: transform 0.15s ease, box-shadow 0.15s ease), para lograr ese comportamiento. |
| 97 | `.board-card:hover { transform: translateY(-3px); box-shadow: var(--shadow); }` | La regla '.board-card:hover' aplica levanta la tarjeta al pasar el mouse como反馈 visual (valor: translateY(-3px)); añade profundidad sin imágenes (valor: var(--shadow)), para lograr ese comportamiento. |
| 98 | `.board-thumb { display: block; width: 100%; height: auto; aspect-ratio: 16 / 10; border-bottom: 1px solid var(--line); background: #fff; }` | La regla '.board-thumb' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: block); fija el ancho; usar min(100% - 2rem, 1120px) deja siempre margen lateral (valor: 100%); fija la altura; min() impide que el lienzo crezca sin control (valor: auto); mantiene la proporción 16:10 de las miniaturas sin calcular píxeles a mano (valor: 16 / 10); separa la miniatura del texto de la tarjeta (valor: 1px solid var(--line)); aplica un fondo de la paleta Lumina (valor: #fff), para lograr ese comportamiento. |
| 99 | `.board-meta { padding: 1rem; }` | La regla '.board-meta' aplica crea espacio interior para que el contenido no toque el borde (valor: 1rem), para lograr ese comportamiento. |
| 100 | `.board-meta h3 { margin: 0 0 0.3rem; font-size: 1.05rem; overflow-wrap: anywhere; }` | La regla '.board-meta h3' aplica ajusta el margen para controlar el espacio exterior (valor: 0 0 0.3rem); escala el texto; clamp() lo adapta entre móvil y escritorio (valor: 1.05rem); permite romper títulos largos escritos por el usuario sin desbordar (valor: anywhere), para lograr ese comportamiento. |
| 101 | `.board-meta p { margin: 0; color: var(--muted); font-size: 0.875rem; }` | La regla '.board-meta p' aplica ajusta el margen para controlar el espacio exterior (valor: 0); aplica un color de texto con contraste suficiente (valor: var(--muted)); escala el texto; clamp() lo adapta entre móvil y escritorio (valor: 0.875rem), para lograr ese comportamiento. |
| 103 | `/* Listado de pizarras */` | Comentario: explica el propósito del bloque para quien revise el código. |
| 104 | `.page { padding: 2rem 0 3rem; }` | La regla '.page' aplica crea espacio interior para que el contenido no toque el borde (valor: 2rem 0 3rem), para lograr ese comportamiento. |
| 105 | `.page-heading { display: flex; flex-wrap: wrap; align-items: end; justify-content: space-between; gap: 1rem; margin-bottom: 1.5rem; }` | La regla '.page-heading' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: flex); permite que los botones y filtros bajen de línea en móvil (valor: wrap); alinea los ejes transversales del contenedor flexible (valor: end); distribuye el espacio principal del contenedor flexible (valor: space-between); separa los elementos de flex/grid sin márgenes individuales (valor: 1rem); margin-bottom: 1.5rem, para lograr ese comportamiento. |
| 106 | `.page-heading h1 { margin: 0.3rem 0; font-size: clamp(1.9rem, 5vw, 2.7rem); }` | La regla '.page-heading h1' aplica ajusta el margen para controlar el espacio exterior (valor: 0.3rem 0); escala el texto; clamp() lo adapta entre móvil y escritorio (valor: clamp(1.9rem, 5vw, 2.7rem)), para lograr ese comportamiento. |
| 107 | `.page-heading p { margin: 0; }` | La regla '.page-heading p' aplica ajusta el margen para controlar el espacio exterior (valor: 0), para lograr ese comportamiento. |
| 108 | `.filter-bar { display: flex; flex-wrap: wrap; gap: 1rem; padding: 1rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }` | La regla '.filter-bar' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: flex); permite que los botones y filtros bajen de línea en móvil (valor: wrap); separa los elementos de flex/grid sin márgenes individuales (valor: 1rem); crea espacio interior para que el contenido no toque el borde (valor: 1rem); añade un borde suave que delimita las tarjetas (valor: 1px solid var(--line)); redondea las esquinas; refuerza la identidad visual Lumina (valor: var(--radius)); aplica un fondo de la paleta Lumina (valor: var(--surface)), para lograr ese comportamiento. |
| 109 | `.field { display: grid; gap: 0.35rem; flex: 1 1 220px; }` | La regla '.field' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: grid); separa los elementos de flex/grid sin márgenes individuales (valor: 0.35rem); hace que el elemento crezca y ocupe el espacio disponible (valor: 1 1 220px), para lograr ese comportamiento. |
| 110 | `.field label, .tool-title { color: var(--muted); font-size: 0.85rem; font-weight: 700; }` | La regla '.field label, .tool-title' aplica aplica un color de texto con contraste suficiente (valor: var(--muted)); escala el texto; clamp() lo adapta entre móvil y escritorio (valor: 0.85rem); aumenta el peso de la letra para jerarquizar la información (valor: 700), para lograr ese comportamiento. |
| 111 | `.field input, .field select, .title-field input { width: 100%; min-height: 44px; padding: 0.6rem 0.8rem; border: 1px solid var(--line); border-radius: 0.75rem; background: var(--bg); color: var(--ink); font: inherit; }` | La regla '.field input, .field select, .title-field input' aplica fija el ancho; usar min(100% - 2rem, 1120px) deja siempre margen lateral (valor: 100%); garantiza altura mínima para que el pie quede abajo y el lienzo sea usable (valor: 44px); crea espacio interior para que el contenido no toque el borde (valor: 0.6rem 0.8rem); añade un borde suave que delimita las tarjetas (valor: 1px solid var(--line)); redondea las esquinas; refuerza la identidad visual Lumina (valor: 0.75rem); aplica un fondo de la paleta Lumina (valor: var(--bg)); aplica un color de texto con contraste suficiente (valor: var(--ink)); font: inherit, para lograr ese comportamiento. |
| 112 | `.result-count { margin: 0.9rem 0; font-size: 0.9rem; }` | La regla '.result-count' aplica ajusta el margen para controlar el espacio exterior (valor: 0.9rem 0); escala el texto; clamp() lo adapta entre móvil y escritorio (valor: 0.9rem), para lograr ese comportamiento. |
| 113 | `.empty-state { padding: 3rem 1.25rem; border: 1px dashed var(--line); border-radius: var(--radius); background: var(--surface); text-align: center; }` | La regla '.empty-state' aplica crea espacio interior para que el contenido no toque el borde (valor: 3rem 1.25rem); añade un borde suave que delimita las tarjetas (valor: 1px dashed var(--line)); redondea las esquinas; refuerza la identidad visual Lumina (valor: var(--radius)); aplica un fondo de la paleta Lumina (valor: var(--surface)); centra el contenido del estado vacío (valor: center), para lograr ese comportamiento. |
| 114 | `.empty-state[hidden] { display: none; }` | La regla '.empty-state[hidden]' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: none), para lograr ese comportamiento. |
| 115 | `.empty-mark { margin: 0; color: var(--amber); font-size: 2.5rem; }` | La regla '.empty-mark' aplica ajusta el margen para controlar el espacio exterior (valor: 0); aplica un color de texto con contraste suficiente (valor: var(--amber)); escala el texto; clamp() lo adapta entre móvil y escritorio (valor: 2.5rem), para lograr ese comportamiento. |
| 116 | `.empty-state h2 { margin: 0.25rem 0; }` | La regla '.empty-state h2' aplica ajusta el margen para controlar el espacio exterior (valor: 0.25rem 0), para lograr ese comportamiento. |
| 117 | `.empty-state .button { margin-top: 1rem; }` | La regla '.empty-state .button' aplica margin-top: 1rem, para lograr ese comportamiento. |
| 119 | `/* Editor */` | Comentario: explica el propósito del bloque para quien revise el código. |
| 120 | `.editor-top { display: flex; flex-wrap: wrap; align-items: end; justify-content: space-between; gap: 1rem; margin: 1.5rem 0 1rem; }` | La regla '.editor-top' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: flex); permite que los botones y filtros bajen de línea en móvil (valor: wrap); alinea los ejes transversales del contenedor flexible (valor: end); distribuye el espacio principal del contenedor flexible (valor: space-between); separa los elementos de flex/grid sin márgenes individuales (valor: 1rem); ajusta el margen para controlar el espacio exterior (valor: 1.5rem 0 1rem), para lograr ese comportamiento. |
| 121 | `.title-field { flex: 1 1 280px; max-width: 32rem; }` | La regla '.title-field' aplica hace que el elemento crezca y ocupe el espacio disponible (valor: 1 1 280px); limita el ancho para no perder legibilidad en pantallas grandes (valor: 32rem), para lograr ese comportamiento. |
| 122 | `.save-group { display: flex; flex-wrap: wrap; align-items: center; gap: 0.75rem; }` | La regla '.save-group' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: flex); permite que los botones y filtros bajen de línea en móvil (valor: wrap); alinea los ejes transversales del contenedor flexible (valor: center); separa los elementos de flex/grid sin márgenes individuales (valor: 0.75rem), para lograr ese comportamiento. |
| 123 | `.save-status { margin: 0; color: #167A5B; font-size: 0.875rem; font-weight: 650; }` | La regla '.save-status' aplica ajusta el margen para controlar el espacio exterior (valor: 0); aplica un color de texto con contraste suficiente (valor: #167A5B); escala el texto; clamp() lo adapta entre móvil y escritorio (valor: 0.875rem); aumenta el peso de la letra para jerarquizar la información (valor: 650), para lograr ese comportamiento. |
| 124 | `.save-status.is-error { color: #B4233D; }` | La regla '.save-status.is-error' aplica aplica un color de texto con contraste suficiente (valor: #B4233D), para lograr ese comportamiento. |
| 125 | `.editor-layout { display: grid; grid-template-columns: 220px minmax(0, 1fr); grid-template-areas: "tools canvas"; gap: 1rem; align-items: start; }` | La regla '.editor-layout' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: grid); define columnas adaptables: repeat(auto-fit, minmax(...)) crea tarjetas sin media queries (valor: 220px minmax(0, 1fr)); nombra las zonas del editor para mover el toolbar con una sola regla (valor: "tools canvas"); separa los elementos de flex/grid sin márgenes individuales (valor: 1rem); alinea los ejes transversales del contenedor flexible (valor: start), para lograr ese comportamiento. |
| 126 | `.toolbar { grid-area: tools; display: grid; gap: 1rem; padding: 1rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); }` | La regla '.toolbar' aplica asigna el elemento a la zona 'tools' o 'canvas' del editor (valor: tools); define el modelo de maquetación (flex/grid) para organizar los hijos (valor: grid); separa los elementos de flex/grid sin márgenes individuales (valor: 1rem); crea espacio interior para que el contenido no toque el borde (valor: 1rem); añade un borde suave que delimita las tarjetas (valor: 1px solid var(--line)); redondea las esquinas; refuerza la identidad visual Lumina (valor: var(--radius)); aplica un fondo de la paleta Lumina (valor: var(--surface)), para lograr ese comportamiento. |
| 127 | `.tool-group { display: grid; gap: 0.55rem; }` | La regla '.tool-group' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: grid); separa los elementos de flex/grid sin márgenes individuales (valor: 0.55rem), para lograr ese comportamiento. |
| 128 | `.tool-title { margin: 0; }` | La regla '.tool-title' aplica ajusta el margen para controlar el espacio exterior (valor: 0), para lograr ese comportamiento. |
| 129 | `.tool-list { display: grid; gap: 0.4rem; }` | La regla '.tool-list' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: grid); separa los elementos de flex/grid sin márgenes individuales (valor: 0.4rem), para lograr ese comportamiento. |
| 130 | `.tool-button { display: flex; align-items: center; gap: 0.6rem; width: 100%; min-height: 44px; padding: 0.5rem 0.7rem; border: 1px solid var(--line); border-radius: 0.75rem; background: var(--bg); color: var(--ink); font: inherit; font-weight: 650; text-align: left; cursor: pointer; }` | La regla '.tool-button' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: flex); alinea los ejes transversales del contenedor flexible (valor: center); separa los elementos de flex/grid sin márgenes individuales (valor: 0.6rem); fija el ancho; usar min(100% - 2rem, 1120px) deja siempre margen lateral (valor: 100%); garantiza altura mínima para que el pie quede abajo y el lienzo sea usable (valor: 44px); crea espacio interior para que el contenido no toque el borde (valor: 0.5rem 0.7rem); añade un borde suave que delimita las tarjetas (valor: 1px solid var(--line)); redondea las esquinas; refuerza la identidad visual Lumina (valor: 0.75rem); aplica un fondo de la paleta Lumina (valor: var(--bg)); aplica un color de texto con contraste suficiente (valor: var(--ink)); font: inherit; aumenta el peso de la letra para jerarquizar la información (valor: 650); centra el contenido del estado vacío (valor: left); cambia el cursor para indicar que el elemento es interactivo (valor: pointer), para lograr ese comportamiento. |
| 131 | `.tool-button span { width: 1.5rem; text-align: center; font-size: 1.15rem; }` | La regla '.tool-button span' aplica fija el ancho; usar min(100% - 2rem, 1120px) deja siempre margen lateral (valor: 1.5rem); centra el contenido del estado vacío (valor: center); escala el texto; clamp() lo adapta entre móvil y escritorio (valor: 1.15rem), para lograr ese comportamiento. |
| 132 | `.tool-button.is-active { border-color: var(--violet); background: var(--violet); color: #fff; }` | La regla '.tool-button.is-active' aplica border-color: var(--violet); aplica un fondo de la paleta Lumina (valor: var(--violet)); aplica un color de texto con contraste suficiente (valor: #fff), para lograr ese comportamiento. |
| 133 | `.color-row { display: flex; flex-wrap: wrap; gap: 0.5rem; }` | La regla '.color-row' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: flex); permite que los botones y filtros bajen de línea en móvil (valor: wrap); separa los elementos de flex/grid sin márgenes individuales (valor: 0.5rem), para lograr ese comportamiento. |
| 134 | `.color-swatch { width: 36px; height: 36px; border: 3px solid transparent; border-radius: 50%; background: var(--swatch); box-shadow: 0 0 0 1px var(--line); cursor: pointer; }` | La regla '.color-swatch' aplica fija el ancho; usar min(100% - 2rem, 1120px) deja siempre margen lateral (valor: 36px); fija la altura; min() impide que el lienzo crezca sin control (valor: 36px); añade un borde suave que delimita las tarjetas (valor: 3px solid transparent); redondea las esquinas; refuerza la identidad visual Lumina (valor: 50%); aplica un fondo de la paleta Lumina (valor: var(--swatch)); añade profundidad sin imágenes (valor: 0 0 0 1px var(--line)); cambia el cursor para indicar que el elemento es interactivo (valor: pointer), para lograr ese comportamiento. |
| 135 | `.color-swatch.is-active { border-color: var(--amber); box-shadow: 0 0 0 2px var(--dark); }` | La regla '.color-swatch.is-active' aplica border-color: var(--amber); añade profundidad sin imágenes (valor: 0 0 0 2px var(--dark)), para lograr ese comportamiento. |
| 136 | `.actions-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; }` | La regla '.actions-grid' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: grid); define columnas adaptables: repeat(auto-fit, minmax(...)) crea tarjetas sin media queries (valor: 1fr 1fr); separa los elementos de flex/grid sin márgenes individuales (valor: 0.5rem), para lograr ese comportamiento. |
| 137 | `.actions-grid .button { padding: 0.5rem 0.4rem; font-size: 0.875rem; }` | La regla '.actions-grid .button' aplica crea espacio interior para que el contenido no toque el borde (valor: 0.5rem 0.4rem); escala el texto; clamp() lo adapta entre móvil y escritorio (valor: 0.875rem), para lograr ese comportamiento. |
| 138 | `.canvas-area { grid-area: canvas; min-width: 0; }` | La regla '.canvas-area' aplica asigna el elemento a la zona 'tools' o 'canvas' del editor (valor: canvas); evita que un elemento se encoja hasta cero dentro de una cuadrícula (valor: 0), para lograr ese comportamiento. |
| 139 | `.canvas-frame { padding: 0.65rem; border: 1px solid var(--line); border-radius: var(--radius); background: var(--surface); box-shadow: var(--shadow); }` | La regla '.canvas-frame' aplica crea espacio interior para que el contenido no toque el borde (valor: 0.65rem); añade un borde suave que delimita las tarjetas (valor: 1px solid var(--line)); redondea las esquinas; refuerza la identidad visual Lumina (valor: var(--radius)); aplica un fondo de la paleta Lumina (valor: var(--surface)); añade profundidad sin imágenes (valor: var(--shadow)), para lograr ese comportamiento. |
| 140 | `#drawing-canvas { display: block; width: 100%; height: min(62vh, 620px); min-height: 320px; border-radius: 0.85rem; background: #fff; cursor: crosshair; touch-action: none; }` | La regla '#drawing-canvas' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: block); fija el ancho; usar min(100% - 2rem, 1120px) deja siempre margen lateral (valor: 100%); fija la altura; min() impide que el lienzo crezca sin control (valor: min(62vh, 620px)); garantiza altura mínima para que el pie quede abajo y el lienzo sea usable (valor: 320px); redondea las esquinas; refuerza la identidad visual Lumina (valor: 0.85rem); aplica un fondo de la paleta Lumina (valor: #fff); cambia el cursor para indicar que el elemento es interactivo (valor: crosshair); touch-action: none evita que el dedo desplace la página mientras se dibuja (valor: none), para lograr ese comportamiento. |
| 141 | `.canvas-hint { margin: 0.65rem 0 0; font-size: 0.85rem; }` | La regla '.canvas-hint' aplica ajusta el margen para controlar el espacio exterior (valor: 0.65rem 0 0); escala el texto; clamp() lo adapta entre móvil y escritorio (valor: 0.85rem), para lograr ese comportamiento. |
| 143 | `/* Pie */` | Comentario: explica el propósito del bloque para quien revise el código. |
| 144 | `.site-footer { margin-top: auto; padding: 1.5rem 0; border-top: 1px solid var(--line); background: var(--surface); color: var(--muted); font-size: 0.85rem; }` | La regla '.site-footer' aplica margin-top: auto; crea espacio interior para que el contenido no toque el borde (valor: 1.5rem 0); border-top: 1px solid var(--line); aplica un fondo de la paleta Lumina (valor: var(--surface)); aplica un color de texto con contraste suficiente (valor: var(--muted)); escala el texto; clamp() lo adapta entre móvil y escritorio (valor: 0.85rem), para lograr ese comportamiento. |
| 145 | `.site-footer p { margin: 0.2rem 0; }` | La regla '.site-footer p' aplica ajusta el margen para controlar el espacio exterior (valor: 0.2rem 0), para lograr ese comportamiento. |
| 147 | `/* Tablet y móvil: el toolbar pasa debajo del lienzo y queda fijo al pie. */` | Comentario: explica el propósito del bloque para quien revise el código. |
| 148 | `@media (max-width: 760px) {` | Abre una media query: a 760 px o menos se aplican las reglas de dentro, para adaptar móvil/tablet sin cambiar el HTML. |
| 149 | `.editor-layout { grid-template-columns: minmax(0, 1fr); grid-template-areas: "canvas" "tools"; }` | La regla '.editor-layout' aplica define columnas adaptables: repeat(auto-fit, minmax(...)) crea tarjetas sin media queries (valor: minmax(0, 1fr)); nombra las zonas del editor para mover el toolbar con una sola regla (valor: "canvas" "tools"), para lograr ese comportamiento. |
| 150 | `.toolbar { position: sticky; bottom: 0; z-index: 10; grid-template-columns: repeat(2, minmax(0, 1fr)); }` | La regla '.toolbar' aplica permite fijar la cabecera y el toolbar; también sacar el skip-link fuera de pantalla (valor: sticky); pega el toolbar al borde inferior en móvil (valor: 0); asegura que cabecera, menú y toolbar queden por encima del contenido (valor: 10); define columnas adaptables: repeat(auto-fit, minmax(...)) crea tarjetas sin media queries (valor: repeat(2, minmax(0, 1fr))), para lograr ese comportamiento. |
| 151 | `.tool-group:first-child { grid-column: 1 / -1; }` | La regla '.tool-group:first-child' aplica grid-column: 1 / -1, para lograr ese comportamiento. |
| 152 | `.tool-list { grid-template-columns: repeat(2, minmax(0, 1fr)); }` | La regla '.tool-list' aplica define columnas adaptables: repeat(auto-fit, minmax(...)) crea tarjetas sin media queries (valor: repeat(2, minmax(0, 1fr))), para lograr ese comportamiento. |
| 153 | `#drawing-canvas { height: 52vh; min-height: 280px; }` | La regla '#drawing-canvas' aplica fija la altura; min() impide que el lienzo crezca sin control (valor: 52vh); garantiza altura mínima para que el pie quede abajo y el lienzo sea usable (valor: 280px), para lograr ese comportamiento. |
| 154 | `}` | Cierra la regla o bloque anterior devolviendo el estilo al ámbito superior. |
| 156 | `@media (max-width: 640px) {` | Abre una media query: a 640 px o menos se aplican las reglas de dentro, para adaptar móvil/tablet sin cambiar el HTML. |
| 157 | `.menu-toggle { display: inline-flex; align-items: center; }` | La regla '.menu-toggle' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: inline-flex); alinea los ejes transversales del contenedor flexible (valor: center), para lograr ese comportamiento. |
| 158 | `.site-nav { display: none; width: 100%; flex-direction: column; align-items: stretch; padding-bottom: 0.75rem; }` | La regla '.site-nav' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: none); fija el ancho; usar min(100% - 2rem, 1120px) deja siempre margen lateral (valor: 100%); apila los elementos en columna para empujar el pie al final (valor: column); alinea los ejes transversales del contenedor flexible (valor: stretch); padding-bottom: 0.75rem, para lograr ese comportamiento. |
| 159 | `.site-nav.is-open { display: flex; }` | La regla '.site-nav.is-open' aplica define el modelo de maquetación (flex/grid) para organizar los hijos (valor: flex), para lograr ese comportamiento. |
| 160 | `.header-inner { min-height: 3.5rem; }` | La regla '.header-inner' aplica garantiza altura mínima para que el pie quede abajo y el lienzo sea usable (valor: 3.5rem), para lograr ese comportamiento. |
| 161 | `.wrap { width: min(100% - 1.5rem, 1120px); }` | La regla '.wrap' aplica fija el ancho; usar min(100% - 2rem, 1120px) deja siempre margen lateral (valor: min(100% - 1.5rem, 1120px)), para lograr ese comportamiento. |
| 162 | `}` | Cierra la regla o bloque anterior devolviendo el estilo al ámbito superior. |
| 164 | `@media (max-width: 420px) {` | Abre una media query: a 420 px o menos se aplican las reglas de dentro, para adaptar móvil/tablet sin cambiar el HTML. |
| 165 | `.toolbar { grid-template-columns: minmax(0, 1fr); }` | La regla '.toolbar' aplica define columnas adaptables: repeat(auto-fit, minmax(...)) crea tarjetas sin media queries (valor: minmax(0, 1fr)), para lograr ese comportamiento. |
| 166 | `.tool-group:first-child { grid-column: auto; }` | La regla '.tool-group:first-child' aplica grid-column: auto, para lograr ese comportamiento. |
| 167 | `.actions-grid { grid-template-columns: 1fr 1fr; }` | La regla '.actions-grid' aplica define columnas adaptables: repeat(auto-fit, minmax(...)) crea tarjetas sin media queries (valor: 1fr 1fr), para lograr ese comportamiento. |
| 168 | `.hero-actions .button { flex: 1 1 100%; }` | La regla '.hero-actions .button' aplica hace que el elemento crezca y ocupe el espacio disponible (valor: 1 1 100%), para lograr ese comportamiento. |
| 169 | `}` | Cierra la regla o bloque anterior devolviendo el estilo al ámbito superior. |

_149 líneas significantes documentadas._

## `clon/main.js`

| Línea | Código | ¿Qué hace? |
| --- | --- | --- |
| 1 | `/* Lumina · JavaScript puro, sin dependencias. */` | Comentario: identifica el archivo y recuerda que no hay dependencias externas. |
| 2 | `(() => {` | Abre una función flecha anónima que se ejecutará al final (IIFE) para no contaminar el ámbito global. |
| 3 | `"use strict";` | Activa el modo estricto: prohíbe variables no declaradas y hace los errores más visibles durante el desarrollo. |
| 5 | `const STORAGE_KEY = "lumina.boards.v1";` | Define la clave propia 'lumina.boards.v1' para no mezclar estos datos con otras apps del mismo navegador. |
| 6 | `const WEEK_MS = 7 * 24 * 60 * 60 * 1000;` | Calcula siete días en milisegundos para el filtro 'Recientes'. |
| 7 | `const page = document.body.dataset.page \|\| "";` | Detecta la pantalla con document.body.dataset.page; con un solo JS se deciden las funciones a ejecutar. |
| 9 | `function emptyStore() {` | Define la función emptyStore, que crea la estructura inicial del almacén: array de pizarras vacío y ninguna activa. |
| 10 | `return { boards: [], activeId: null };` | Devuelve un almacén mínimo válido para seguir funcionando aunque no haya datos guardados. |
| 11 | `}` | Cierra la función emptyStore y devuelve el control al ámbito donde fue llamada. |
| 13 | `function loadStore() {` | Define la función loadStore, que lee el JSON guardado y, si está corrupto o localStorage no está disponible, devuelve un almacén vacío sin lanzar errores. |
| 14 | `try {` | Abre un bloque try/catch: si esta operación falla, se ejecuta catch en lugar de romper la página. |
| 15 | `const raw = window.localStorage.getItem(STORAGE_KEY);` | Lee el texto JSON de localStorage; si no existe, se usa el almacén vacío. |
| 16 | `if (!raw) return emptyStore();` | Evita parsear una cadena vacía y devuelve directamente el almacén inicial. |
| 17 | `const parsed = JSON.parse(raw);` | Convierte el texto guardado en objeto de JavaScript para poder filtrar y ordenar. |
| 18 | `if (!parsed \|\| !Array.isArray(parsed.boards)) return emptyStore();` | Valida la forma del JSON: si 'boards' no es array, los datos no son fiables. |
| 19 | `return {` | Inicia el objeto que se devuelve; sus propiedades se enumeran en las líneas siguientes. |
| 20 | `boards: parsed.boards.filter((board) => board && typeof board.id === "string"),` | Descarta entradas malformadas sin id de cadena, para que las tarjetas no se rompan. |
| 21 | `activeId: typeof parsed.activeId === "string" ? parsed.activeId : null,` | Acepta activeId solo si es cadena; lo demás se normaliza a null. |
| 22 | `};` | Cierra el bloque abierto antes (activeId: typeof parsed.activeId === "string"), manteniendo el alcance de variables y condicionales. |
| 23 | `} catch (_error) {` | Captura cualquier fallo (JSON inválido o almacenamiento bloqueado) y sigue con valores seguros, sin errores en consola. |
| 24 | `return emptyStore();` | Devuelve emptyStore() al llamador, para reutilizar el resultado. |
| 25 | `}` | Cierra el bloque abierto antes (return emptyStore();), manteniendo el alcance de variables y condicionales. |
| 26 | `}` | Cierra la función loadStore y devuelve el control al ámbito donde fue llamada. |
| 28 | `function persist(store) {` | Define la función persist, que serializa y guarda el almacén; devuelve true/false para que la interfaz muestre si el guardado funcionó. |
| 29 | `try {` | Abre un bloque try/catch: si esta operación falla, se ejecuta catch en lugar de romper la página. |
| 30 | `window.localStorage.setItem(STORAGE_KEY, JSON.stringify(store));` | Guarda todo el almacén como JSON; así persiste entre recargas y pestañas. |
| 31 | `return true;` | Informa de que el guardado terminó bien para poder mostrar el estado en verde. |
| 32 | `} catch (_error) {` | Captura cualquier fallo (JSON inválido o almacenamiento bloqueado) y sigue con valores seguros, sin errores en consola. |
| 33 | `return false;` | Informa de que no se pudo guardar para mostrar un mensaje de error en la interfaz. |
| 34 | `}` | Cierra el bloque abierto antes (return false;), manteniendo el alcance de variables y condicionales. |
| 35 | `}` | Cierra la función persist y devuelve el control al ámbito donde fue llamada. |
| 37 | `function clone(value) {` | Define la función clone, que copia un valor mediante JSON para que el historial no comparta referencias con los trazos vivos. |
| 38 | `return JSON.parse(JSON.stringify(value));` | Hace una copia profunda sencilla; es clave porque los arrays se pasan por referencia. |
| 39 | `}` | Cierra la función clone y devuelve el control al ámbito donde fue llamada. |
| 41 | `function makeId() {` | Define la función makeId, que genera un identificador único con la fecha en base 36 y una parte aleatoria. |
| 42 | `return "b-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);` | Usa la hora actual en base 36 como parte del id, corta y sin caracteres especiales. |
| 43 | `}` | Cierra la función makeId y devuelve el control al ámbito donde fue llamada. |
| 45 | `function makeBoard(id) {` | Define la función makeBoard, que crea una pizarra con título por defecto, fecha ISO actual y array de trazos vacío. |
| 46 | `return {` | Inicia el objeto que se devuelve; sus propiedades se enumeran en las líneas siguientes. |
| 47 | `id: id \|\| makeId(),` | Reutiliza el id de la URL si viene; si no, genera uno nuevo. |
| 48 | `title: "Pizarra sin título",` | Asigna el título por defecto de la pizarra nueva; el usuario podrá cambiarlo después en el editor. |
| 49 | `updatedAt: new Date().toISOString(),` | Guarda la fecha en formato ISO, fácil de comparar y de convertir con Date. |
| 50 | `strokes: [],` | Inicializa la pizarra sin trazos; el array crece con cada dibujo. |
| 51 | `};` | Cierra el bloque abierto antes (strokes: [],), manteniendo el alcance de variables y condicionales. |
| 52 | `}` | Cierra la función makeBoard y devuelve el control al ámbito donde fue llamada. |
| 54 | `function createBoard() {` | Define la función createBoard, que añade una pizarra nueva al almacén, la marca como activa y la guarda antes de navegar. |
| 55 | `const store = loadStore();` | Carga el estado guardado en una variable local para poder modificarlo antes de volver a persistir. |
| 56 | `const board = makeBoard();` | Crea el objeto de la pizarra nueva con id, título, fecha y array de trazos iniciales. |
| 57 | `store.boards.unshift(board);` | Coloca la pizarra nueva al principio para que aparezca primero en listados y recientes. |
| 58 | `store.activeId = board.id;` | Registra qué pizarra se está editando, útil al volver a abrir el editor. |
| 59 | `persist(store);` | Escribe el almacén en localStorage justo después de crear o actualizar la pizarra. |
| 60 | `return board;` | Devuelve board al llamador, para reutilizar el resultado. |
| 61 | `}` | Cierra la función createBoard y devuelve el control al ámbito donde fue llamada. |
| 63 | `function openBoard(id) {` | Define la función openBoard, que carga el editor pasando el id en la query string, codificado con encodeURIComponent. |
| 64 | `window.location.href = "./detalle.html?id=" + encodeURIComponent(id);` | Cambia de página; es la navegación real después de crear la pizarra. |
| 65 | `}` | Cierra la función openBoard y devuelve el control al ámbito donde fue llamada. |
| 67 | `function formatDate(value) {` | Define la función formatDate, que convierte una fecha ISO a texto corto en español para las tarjetas y el estado guardado. |
| 68 | `const date = new Date(value);` | Convierte la fecha guardada en objeto Date para poder formatearla. |
| 69 | `if (Number.isNaN(date.getTime())) return "sin fecha";` | Detecta fechas inválidas antes de formatear y evita mostrar 'Invalid Date'. |
| 70 | `return new Intl.DateTimeFormat("es", {` | Formatea la fecha en español con día, mes, hora y minuto, sin librerías externas. |
| 71 | `day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",` | Instrucción que continúa la lógica del bloque iniciado arriba: day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit",. |
| 72 | `}).format(date);` | Instrucción que continúa la lógica del bloque iniciado arriba: }).format(date). |
| 73 | `}` | Cierra la función formatDate y devuelve el control al ámbito donde fue llamada. |
| 75 | `function pointAt(normalized, width, height) {` | Define la función pointAt, que transforma una coordenada normalizada entre 0 y 1 en píxeles del lienzo destino. |
| 76 | `return { x: normalized.x * width, y: normalized.y * height };` | Escala el punto normalizado al tamaño real del lienzo destino, para que el dibujo sea responsive. |
| 77 | `}` | Cierra la función pointAt y devuelve el control al ámbito donde fue llamada. |
| 79 | `function drawStrokes(ctx, strokes, width, height) {` | Define la función drawStrokes, que pinta todos los trazos en un contexto 2D; se reutiliza en lienzo, miniaturas, portada y exportación. |
| 80 | `ctx.save();` | Guarda el estado del contexto 2D antes de cambiar estilos y应避免 afectar otros dibujos. |
| 81 | `ctx.fillStyle = "#FFFFFF";` | Fija fondo blanco: el borrador pinta blanco y la exportación PNG no sale transparente. |
| 82 | `ctx.fillRect(0, 0, width, height);` | Rellena todo el lienzo de blanco antes de repintar los trazos. |
| 83 | `ctx.lineCap = "round";` | Redondea los extremos de las líneas para que los trazos se vean suaves. |
| 84 | `ctx.lineJoin = "round";` | Redondea las uniones entre segmentos del lápiz. |
| 85 | `strokes.forEach((stroke) => {` | Recorre cada trazo guardado para reconstruir la imagen completa. |
| 86 | `if (!stroke \|\| !Array.isArray(stroke.points) \|\| stroke.points.length === 0) return;` | Descarta trazos corruptos y evita un error al leer points. |
| 87 | `const first = pointAt(stroke.points[0], width, height);` | Calcula el primer punto del trazo en píxeles. |
| 88 | `const last = pointAt(stroke.points[stroke.points.length - 1], width, height);` | Calcula el último punto; en rectángulos y líneas es la esquina o el final. |
| 89 | `ctx.strokeStyle = stroke.color \|\| "#101426";` | Aplica el color guardado en cada trazo, con un valor por defecto si falta. |
| 90 | `ctx.lineWidth = stroke.size \|\| 4;` | Aplica el grosor guardado, con 4 px como respaldo. |
| 91 | `if (stroke.tool === "rect") {` | Detecta el rectángulo para dibujarlo con strokeRect en lugar de unir puntos. |
| 92 | `ctx.strokeRect(` | Dibuja el rectángulo usando mínimos y valores absolutos, así funciona arrastrar en cualquier dirección. |
| 93 | `Math.min(first.x, last.x), Math.min(first.y, last.y),` | Instrucción que continúa la lógica del bloque iniciado arriba: Math.min(first.x, last.x), Math.min(first.y, last.y),. |
| 94 | `Math.abs(last.x - first.x), Math.abs(last.y - first.y)` | Instrucción que continúa la lógica del bloque iniciado arriba: Math.abs(last.x - first.x), Math.abs(last.y - first.y). |
| 95 | `);` | Instrucción que continúa la lógica del bloque iniciado arriba: ). |
| 96 | `return;` | Instrucción que continúa la lógica del bloque iniciado arriba: return. |
| 97 | `}` | Cierra el bloque abierto antes (return;), manteniendo el alcance de variables y condicionales. |
| 98 | `ctx.beginPath();` | Inicia un nuevo camino; sin esto los trazos se unirían unos con otros. |
| 99 | `ctx.moveTo(first.x, first.y);` | Coloca el lápiz en el primer punto del trazo. |
| 100 | `if (stroke.tool === "line") {` | Para la herramienta línea solo une primero y último punto. |
| 101 | `ctx.lineTo(last.x, last.y);` | Traza la línea hasta el punto final. |
| 102 | `} else {` | Instrucción que continúa la lógica del bloque iniciado arriba: } else {. |
| 103 | `stroke.points.slice(1).forEach((item) => {` | Recorre el resto de puntos del lápiz/borrador para dibujar la curva poligonal. |
| 104 | `const next = pointAt(item, width, height);` | Declara una constante/variable local con un nombre descriptivo para no recurrir a globales. |
| 105 | `ctx.lineTo(next.x, next.y);` | Añade cada punto al camino; entre puntos el navegador interpola segmentos. |
| 106 | `});` | Cierra el bloque abierto antes (ctx.lineTo(next.x, next.y);), manteniendo el alcance de variables y condicionales. |
| 107 | `if (stroke.points.length === 1) ctx.lineTo(first.x + 0.01, first.y);` | Con un solo punto añade un microsegmento para que el clic simple se vea como punto. |
| 108 | `}` | Cierra el bloque abierto antes (if (stroke.points.length === 1) ctx.lineTo(fi), manteniendo el alcance de variables y condicionales. |
| 109 | `ctx.stroke();` | Pinta el camino con el color y grosor configurados. |
| 110 | `});` | Cierra el bloque abierto antes (ctx.stroke();), manteniendo el alcance de variables y condicionales. |
| 111 | `ctx.restore();` | Restaura el estado previo del contexto para no afectar dibujos posteriores. |
| 112 | `}` | Cierra la función drawStrokes y devuelve el control al ámbito donde fue llamada. |
| 114 | `function makeBoardCard(board) {` | Define la función makeBoardCard, que construye una tarjeta con createElement y textContent, nunca con innerHTML, para evitar inyección de HTML del usuario. |
| 115 | `const item = document.createElement("li");` | Crea el elemento de lista con DOM, sin concatenar HTML. |
| 116 | `const link = document.createElement("a");` | Crea el enlace que abre el editor de esa pizarra. |
| 117 | `const thumb = document.createElement("canvas");` | Crea la miniatura como un lienzo real, no como una imagen descargada. |
| 118 | `const meta = document.createElement("div");` | Crea el contenedor de metadatos de la tarjeta. |
| 119 | `const title = document.createElement("h3");` | Crea el título de la tarjeta como elemento semántico. |
| 120 | `const info = document.createElement("p");` | Crea el párrafo con fecha y número de trazos. |
| 121 | `const ctx = thumb.getContext("2d");` | Obtiene el contexto 2D de la miniatura para poder pintarla. |
| 123 | `link.className = "board-card";` | Aplica la clase que da estilo y efecto hover a toda la tarjeta. |
| 124 | `link.href = "./detalle.html?id=" + encodeURIComponent(board.id);` | Codifica el id en la URL para que el editor abra exactamente esta pizarra. |
| 125 | `thumb.className = "board-thumb";` | Aplica la clase que fija la proporción 16:10 de la miniatura. |
| 126 | `thumb.width = 320;` | Fija la resolución interna de la miniatura; CSS la escala al ancho disponible. |
| 127 | `thumb.height = 200;` | Completa el tamaño 320x200, que mantiene la proporción 16:10. |
| 128 | `thumb.setAttribute("aria-hidden", "true");` | La miniatura es decorativa porque el título ya describe la tarjeta. |
| 129 | `meta.className = "board-meta";` | Agrupa título y fecha dentro del bloque con padding. |
| 130 | `title.textContent = board.title \|\| "Pizarra sin título";` | Escribe el título como texto plano: si el usuario escribió '<script>', no se ejecuta. |
| 131 | `info.textContent = formatDate(board.updatedAt) + " · " + (board.strokes ? board.strokes.length : 0) + " trazos";` | Compone fecha y número de trazos con textContent, de nuevo sin innerHTML. |
| 132 | `if (ctx) drawStrokes(ctx, board.strokes \|\| [], thumb.width, thumb.height);` | Pinta la miniatura solo si el navegador entregó un contexto 2D. |
| 133 | `meta.append(title, info);` | Inserta título y fecha en el contenedor de metadatos. |
| 134 | `link.append(thumb, meta);` | Inserta miniatura y metadatos dentro del enlace. |
| 135 | `item.append(link);` | Inserta la tarjeta terminada en su elemento de lista. |
| 136 | `return item;` | Devuelve la tarjeta ya construida para que el listado la añada. |
| 137 | `}` | Cierra la función makeBoardCard y devuelve el control al ámbito donde fue llamada. |
| 139 | `function setupMenu() {` | Define la función setupMenu, que conecta el botón Menú con la navegación y mantiene aria-expanded sincronizado. |
| 140 | `const button = document.querySelector(".menu-toggle");` | Busca el botón del menú colapsable de la cabecera. |
| 141 | `const nav = document.getElementById("site-nav");` | Busca la lista de navegación que el botón mostrará u ocultará. |
| 142 | `if (!button \|\| !nav) return;` | Salida temprana: si falta algún elemento, se evita un error en otra pantalla. |
| 143 | `button.addEventListener("click", () => {` | Registra la respuesta al pulsar el botón: ejecuta el bloque siguiente cuando ocurra el clic. |
| 144 | `const open = button.getAttribute("aria-expanded") === "true";` | Lee el estado accesible actual del menú antes de cambiarlo. |
| 145 | `button.setAttribute("aria-expanded", String(!open));` | Anuncia al lector de pantalla si el menú queda abierto o cerrado. |
| 146 | `nav.classList.toggle("is-open", !open);` | Alterna la clase que la media query usa para mostrar el menú en móvil. |
| 147 | `});` | Cierra el bloque abierto antes (nav.classList.toggle("is-open", !open);), manteniendo el alcance de variables y condicionales. |
| 148 | `}` | Cierra la función setupMenu y devuelve el control al ámbito donde fue llamada. |
| 150 | `function setupNewBoardButtons() {` | Define la función setupNewBoardButtons, que conecta todos los controles data-new-board para crear una pizarra y abrirla. |
| 151 | `document.querySelectorAll("[data-new-board]").forEach((element) => {` | Selecciona todos los controles que crean pizarras (hero, botón y estado vacío). |
| 152 | `element.addEventListener("click", (event) => {` | Instrucción que continúa la lógica del bloque iniciado arriba: element.addEventListener("click", (event) => {. |
| 153 | `event.preventDefault();` | Evita la navegación por defecto del enlace para crear primero la pizarra con JavaScript. |
| 154 | `const board = createBoard();` | Crea y persiste la pizarra antes de abandonar la página. |
| 155 | `openBoard(board.id);` | Instrucción que continúa la lógica del bloque iniciado arriba: openBoard(board.id). |
| 156 | `});` | Cierra el bloque abierto antes (openBoard(board.id);), manteniendo el alcance de variables y condicionales. |
| 157 | `});` | Cierra el bloque abierto antes (});), manteniendo el alcance de variables y condicionales. |
| 158 | `}` | Cierra la función setupNewBoardButtons y devuelve el control al ámbito donde fue llamada. |
| 160 | `function byRecent(a, b) {` | Define la función byRecent, que ordena por fecha de modificación descendente restando timestamps. |
| 161 | `return Date.parse(b.updatedAt) - Date.parse(a.updatedAt);` | Comparador descendente: b - a coloca lo más reciente primero. |
| 162 | `}` | Cierra la función byRecent y devuelve el control al ámbito donde fue llamada. |
| 164 | `function initHome() {` | Define la función initHome, que inicializa la portada: dibuja el ejemplo y muestra las tres pizarras más recientes leídas de localStorage. |
| 165 | `const list = document.getElementById("recent-list");` | Obtiene la lista donde se volcarán las pizarras recientes de la portada. |
| 166 | `const hero = document.getElementById("hero-canvas");` | Obtiene el lienzo decorativo de la portada. |
| 167 | `const heroCtx = hero && hero.getContext("2d");` | Comprueba que el lienzo existe y soporta 2D antes de dibujar. |
| 168 | `if (heroCtx) {` | Evalúa la condición (heroCtx) para decidir si se ejecuta el bloque siguiente. |
| 169 | `drawStrokes(heroCtx, [` | Dibuja un ejemplo con los tres estilos de trazo para mostrar la idea del producto. |
| 170 | `{ tool: "line", color: "#5B4BFF", size: 8, points: [{ x: 0.08, y: 0.75 }, { x: 0.42, y: 0.25 }] },` | Trazo de ejemplo de línea en violeta Lumina. |
| 171 | `{ tool: "rect", color: "#FFB020", size: 8, points: [{ x: 0.46, y: 0.3 }, { x: 0.9, y: 0.78 }] },` | Trazo de ejemplo de rectángulo en ámbar Lumina. |
| 172 | `{ tool: "pencil", color: "#101426", size: 6, points: [{ x: 0.1, y: 0.88 }, { x: 0.3, y: 0.68 }, { x: 0.55, y: 0.9 }, { x: 0.9, y: 0.62 }] },` | Trazo de ejemplo de lápiz en oscuro. |
| 173 | `], hero.width, hero.height);` | Instrucción que continúa la lógica del bloque iniciado arriba: ], hero.width, hero.height). |
| 174 | `}` | Cierra el bloque abierto antes (], hero.width, hero.height);), manteniendo el alcance de variables y condicionales. |
| 175 | `if (!list) return;` | Si no está la lista, termina sin lanzar errores. |
| 176 | `const boards = loadStore().boards.slice().sort(byRecent).slice(0, 3);` | Copia el array, ordena por fecha y se queda con las tres más recientes; slice evita mutar el original. |
| 177 | `list.replaceChildren();` | Limpia la lista de forma segura antes de renderizar; más simple que innerHTML = ''. |
| 178 | `if (boards.length === 0) {` | Detecta el caso sin pizarras para mostrar un mensaje útil en lugar de una lista vacía. |
| 179 | `const empty = document.createElement("li");` | Crea el elemento de lista con DOM, sin concatenar HTML. |
| 180 | `empty.className = "card muted";` | Reutiliza el estilo de tarjeta y el color secundario para el mensaje de estado vacío. |
| 181 | `empty.textContent = "Todavía no hay pizarras. Pulsa «Abrir lienzo» para crear la primera.";` | Escribe el mensaje como texto plano, accesible y sin riesgo de inyección. |
| 182 | `list.append(empty);` | Muestra el mensaje dentro de la lista. |
| 183 | `return;` | Instrucción que continúa la lógica del bloque iniciado arriba: return. |
| 184 | `}` | Cierra el bloque abierto antes (return;), manteniendo el alcance de variables y condicionales. |
| 185 | `boards.forEach((board) => list.append(makeBoardCard(board)));` | Añade una tarjeta por pizarra reciente, construida con DOM seguro. |
| 186 | `}` | Cierra la función initHome y devuelve el control al ámbito donde fue llamada. |
| 188 | `function initList() {` | Define la función initList, que inicializa buscador, filtro, contador y estado vacío del listado. |
| 189 | `const search = document.getElementById("board-search");` | Obtiene el campo de búsqueda por título. |
| 190 | `const filter = document.getElementById("board-filter");` | Obtiene el desplegable de filtros. |
| 191 | `const grid = document.getElementById("board-grid");` | Obtiene la cuadrícula donde se pintarán las tarjetas. |
| 192 | `const empty = document.getElementById("empty-state");` | Obtiene el bloque que se muestra solo cuando no hay resultados. |
| 193 | `const count = document.getElementById("result-count");` | Obtiene el contador accessibility-friendly con aria-live. |
| 194 | `if (!search \|\| !filter \|\| !grid \|\| !empty \|\| !count) return;` | Protección: si algún control falta, la función termina sin excepciones. |
| 196 | `function render() {` | Define la función render, que recalcula y vuelve a pintar el listado cada vez que cambia búsqueda o filtro. |
| 197 | `const query = search.value.trim().toLocaleLowerCase("es");` | Limpia espacios y normaliza mayúsculas/tildes para buscar sin sorpresas. |
| 198 | `const mode = filter.value;` | Lee el filtro elegido: all, recent o empty. |
| 199 | `const boards = loadStore().boards.filter((board) => {` | Declara una constante/variable local con un nombre descriptivo para no recurrir a globales. |
| 200 | `const matchesTitle = (board.title \|\| "").toLocaleLowerCase("es").includes(query);` | Usa cadena vacía si el título no existe, para que includes no falle. |
| 201 | `const isRecent = Date.now() - Date.parse(board.updatedAt) < WEEK_MS;` | Comprueba si la pizarra fue modificada en los últimos siete días. |
| 202 | `const isEmpty = !board.strokes \|\| board.strokes.length === 0;` | Detecta pizarras sin dibujo para el filtro 'Sin dibujo'. |
| 203 | `const matchesFilter = mode === "all" \|\| (mode === "recent" && isRecent) \|\| (mode === "empty" && isEmpty);` | Declara una constante/variable local con un nombre descriptivo para no recurrir a globales. |
| 204 | `return matchesTitle && matchesFilter;` | Exige que coincidan a la vez búsqueda y filtro; luego se ordena por fecha. |
| 205 | `}).sort(byRecent);` | Instrucción que continúa la lógica del bloque iniciado arriba: }).sort(byRecent). |
| 207 | `grid.replaceChildren();` | Limpia la rejilla antes de añadir los resultados actualizados. |
| 208 | `boards.forEach((board) => grid.append(makeBoardCard(board)));` | Instrucción que continúa la lógica del bloque iniciado arriba: boards.forEach((board) => grid.append(makeBoardCard(board))). |
| 209 | `empty.hidden = boards.length > 0;` | Muestra el estado vacío solo cuando la lista quedó sin resultados. |
| 210 | `count.textContent = boards.length === 1 ? "1 pizarra encontrada" : boards.length + " pizarras encontradas";` | Escribe el contador con singular/plural correcto en español. |
| 211 | `}` | Cierra la función render y devuelve el control al ámbito donde fue llamada. |
| 213 | `search.addEventListener("input", render);` | Renderiza en cada pulsación: la búsqueda responde al instante. |
| 214 | `filter.addEventListener("change", render);` | Renderiza al cambiar el desplegable de filtro. |
| 215 | `render();` | Pinta la lista inicial nada más cargar la página. |
| 216 | `}` | Cierra la función initList y devuelve el control al ámbito donde fue llamada. |
| 218 | `function exportPng(title, strokes) {` | Define la función exportPng, que dibuja en un lienzo fuera de pantalla y descarga el resultado como PNG con un nombre de archivo seguro. |
| 219 | `const width = 1280;` | Fija el ancho de exportación: suficiente para compartir una pizarra con buena calidad. |
| 220 | `const height = 800;` | Fija el alto de exportación con proporción 16:10. |
| 221 | `const output = document.createElement("canvas");` | Crea la miniatura como un lienzo real, no como una imagen descargada. |
| 222 | `output.width = width;` | Instrucción que continúa la lógica del bloque iniciado arriba: output.width = width. |
| 223 | `output.height = height;` | Instrucción que continúa la lógica del bloque iniciado arriba: output.height = height. |
| 224 | `const ctx = output.getContext("2d");` | Declara una constante/variable local con un nombre descriptivo para no recurrir a globales. |
| 225 | `if (!ctx) return;` | Si no hay contexto 2D, se aborta la exportación sin lanzar error. |
| 226 | `drawStrokes(ctx, strokes, width, height);` | Instrucción que continúa la lógica del bloque iniciado arriba: drawStrokes(ctx, strokes, width, height). |
| 227 | `const link = document.createElement("a");` | Crea el enlace que abre el editor de esa pizarra. |
| 228 | `const name = (title \|\| "lumina-pizarra").toLocaleLowerCase("es")` | Normaliza el título antes de convertirlo en nombre de archivo. |
| 229 | `.replace(/[^a-z0-9]+/g, "-").replace(/^-\|-$/g, "") \|\| "lumina-pizarra";` | Sustituye caracteres no alfanuméricos por guiones: nombre de archivo portable. |
| 230 | `link.download = name + ".png";` | Asigna el nombre del archivo PNG descargado. |
| 231 | `link.href = output.toDataURL("image/png");` | Convierte el lienzo a data URI PNG, sin subir nada a ningún servidor. |
| 232 | `document.body.append(link);` | Añade el enlace al DOM; algunos navegadores exigen que esté insertado para pulsarlo. |
| 233 | `link.click();` | Dispara la descarga del PNG. |
| 234 | `link.remove();` | Limpia el enlace temporal para no dejar elementos basura en el DOM. |
| 235 | `}` | Cierra la función exportPng y devuelve el control al ámbito donde fue llamada. |
| 237 | `function initEditor() {` | Define la función initEditor, que configura el editor completo: canvas, historial, herramientas, colores, grosor, guardado y exportación. |
| 238 | `const canvas = document.getElementById("drawing-canvas");` | Obtiene el lienzo principal del editor. |
| 239 | `const titleInput = document.getElementById("board-title");` | Obtiene el campo donde se edita el título. |
| 240 | `const status = document.getElementById("save-status");` | Obtiene el estado guardado visible para el usuario. |
| 241 | `const sizeInput = document.getElementById("brush-size");` | Obtiene el deslizador de grosor. |
| 242 | `const sizeOutput = document.getElementById("size-output");` | Obtiene la etiqueta que muestra el grosor en px. |
| 243 | `const undoButton = document.querySelector('[data-action="undo"]');` | Obtiene el botón Deshacer para desactivarlo cuando no haya nada que deshacer. |
| 244 | `const redoButton = document.querySelector('[data-action="redo"]');` | Obtiene el botón Rehacer para desactivarlo cuando no haya nada que rehacer. |
| 245 | `if (!canvas \|\| !titleInput \|\| !status \|\| !sizeInput \|\| !sizeOutput) return;` | Verifica que existan todos los controles antes de seguir configurando el editor. |
| 246 | `const ctx = canvas.getContext("2d");` | Pide el contexto 2D, que es la API para dibujar con Canvas. |
| 247 | `if (!ctx) {` | Evalúa la condición (!ctx) para decidir si se ejecuta el bloque siguiente. |
| 248 | `status.textContent = "Tu navegador no admite canvas.";` | Informa con claridad si el navegador no soporta Canvas en vez de fallar en silencio. |
| 249 | `return;` | Instrucción que continúa la lógica del bloque iniciado arriba: return. |
| 250 | `}` | Cierra la función render y devuelve el control al ámbito donde fue llamada. |
| 252 | `const params = new URLSearchParams(window.location.search);` | Lee los parámetros de la URL para obtener ?id=... de la pizarra elegida. |
| 253 | `const store = loadStore();` | Carga el estado guardado en una variable local para poder modificarlo antes de volver a persistir. |
| 254 | `let board = store.boards.find((item) => item.id === params.get("id")) \|\| store.boards[0];` | Busca la pizarra pedida; si no existe, cae a la primera como plan B. |
| 255 | `if (!board) {` | Crea una pizarra nueva cuando se abre el editor sin pizarras guardadas. |
| 256 | `board = makeBoard(params.get("id") \|\| "");` | Instrucción que continúa la lógica del bloque iniciado arriba: board = makeBoard(params.get("id") || ""). |
| 257 | `store.boards.unshift(board);` | Coloca la pizarra nueva al principio para que aparezca primero en listados y recientes. |
| 258 | `}` | Cierra la función render y devuelve el control al ámbito donde fue llamada. |
| 259 | `store.activeId = board.id;` | Registra qué pizarra se está editando, útil al volver a abrir el editor. |
| 260 | `persist(store);` | Escribe el almacén en localStorage justo después de crear o actualizar la pizarra. |
| 262 | `let strokes = clone(board.strokes \|\| []);` | Carga una copia de los trazos guardados para poder editar sin alterar el original. |
| 263 | `let history = [clone(strokes)];` | El historial empieza con el estado inicial: snapshot para deshacer. |
| 264 | `let historyIndex = 0;` | Apunta al estado actual dentro del historial. |
| 265 | `let current = null;` | Guarda el trazo que se está dibujando; null cuando no hay ninguno. |
| 266 | `let tool = "pencil";` | Herramienta inicial: lápiz. |
| 267 | `let color = "#101426";` | Color inicial oscuro, con buen contraste sobre fondo claro. |
| 268 | `let size = Number(sizeInput.value);` | Convierte el valor del deslizador de texto a número. |
| 269 | `titleInput.value = board.title \|\| "";` | Usa cadena vacía si el título no existe, para que includes no falle. |
| 271 | `function paint() {` | Define la función paint, que repinta el lienzo completo desde los trazos guardados, sin acumular restos. |
| 272 | `const rect = canvas.getBoundingClientRect();` | Mide el tamaño CSS real del lienzo para escalar bien en cualquier pantalla. |
| 273 | `drawStrokes(ctx, strokes, rect.width, rect.height);` | Dibuja los trazos normalizados usando el ancho y alto medidos. |
| 274 | `}` | Cierra la función paint y devuelve el control al ámbito donde fue llamada. |
| 276 | `function resize() {` | Define la función resize, que ajusta la resolución interna del canvas a su tamaño CSS y a la densidad de píxeles. |
| 277 | `const rect = canvas.getBoundingClientRect();` | Mide el tamaño CSS real del lienzo para escalar bien en cualquier pantalla. |
| 278 | `const ratio = window.devicePixelRatio \|\| 1;` | Usa la densidad de píxeles para que el dibujo no se vea borroso en pantallas Retina. |
| 279 | `canvas.width = Math.max(1, Math.round(rect.width * ratio));` | Fija los píxeles internos del canvas; Math.max evita un tamaño cero. |
| 280 | `canvas.height = Math.max(1, Math.round(rect.height * ratio));` | Fija el alto interno del canvas con la misma escala. |
| 281 | `ctx.setTransform(ratio, 0, 0, ratio, 0, 0);` | Escala el contexto para seguir dibujando en coordenadas CSS aunque el canvas tenga más píxeles. |
| 282 | `paint();` | Vuelve a dibujar después de cambiar resolución, historial o trazos. |
| 283 | `}` | Cierra la función resize y devuelve el control al ámbito donde fue llamada. |
| 285 | `function refreshHistoryButtons() {` | Define la función refreshHistoryButtons, que deshabilita Deshacer o Rehacer según el estado del historial. |
| 286 | `if (undoButton) undoButton.disabled = historyIndex === 0;` | No se puede deshacer si ya estamos en el primer estado. |
| 287 | `if (redoButton) redoButton.disabled = historyIndex === history.length - 1;` | No se puede rehacer si ya estamos en el último estado. |
| 288 | `}` | Cierra la función refreshHistoryButtons y devuelve el control al ámbito donde fue llamada. |
| 290 | `function sync() {` | Define la función sync, que guarda título, trazos y fecha en localStorage y actualiza el estado visible. |
| 291 | `board.title = titleInput.value.trim() \|\| "Pizarra sin título";` | Guarda el título escrito; si está vacío, aplica uno por defecto. |
| 292 | `board.strokes = clone(strokes);` | Guarda una copia de los trazos en el objeto que se serializará. |
| 293 | `board.updatedAt = new Date().toISOString();` | Actualiza la fecha para que la pizarra suba al principio de 'Recientes'. |
| 294 | `const saved = persist(store);` | Intenta guardar y guarda el resultado para reflejarlo en la interfaz. |
| 295 | `status.classList.toggle("is-error", !saved);` | Pinta el estado en rojo cuando localStorage no está disponible. |
| 296 | `status.textContent = saved ? "Guardado · " + formatDate(board.updatedAt) : "No se pudo guardar";` | Muestra 'Guardado' con hora o un mensaje de error, siempre con texto visible. |
| 297 | `}` | Cierra la función sync y devuelve el control al ámbito donde fue llamada. |
| 299 | `function commit() {` | Define la función commit, que registra una nueva instantánea del dibujo en el historial y sincroniza el guardado. |
| 300 | `history = history.slice(0, historyIndex + 1);` | Descarta el 'futuro' si el usuario dibuja después de deshacer: empieza una nueva rama del historial. |
| 301 | `history.push(clone(strokes));` | Guarda una instantánea copiada para que deshacer funcione de forma fiable. |
| 302 | `historyIndex = history.length - 1;` | Coloca el puntero en el estado recién guardado. |
| 303 | `refreshHistoryButtons();` | Actualiza botones después de cada cambio del historial. |
| 304 | `paint();` | Vuelve a dibujar después de cambiar resolución, historial o trazos. |
| 305 | `sync();` | Guarda el estado resultante y actualiza el texto de 'Guardado' visible para el usuario. |
| 306 | `}` | Cierra la función commit y devuelve el control al ámbito donde fue llamada. |
| 308 | `function travel(step) {` | Define la función travel, que desplaza el puntero del historial para deshacer (-1) o rehacer (+1). |
| 309 | `const next = historyIndex + step;` | Calcula el índice destino antes de aplicarlo. |
| 310 | `if (next < 0 \|\| next >= history.length) return;` | Evita salirse del array, que daría undefined al deshacer/rehacer demasiado. |
| 311 | `historyIndex = next;` | Mueve el puntero del historial al índice ya validado. |
| 312 | `strokes = clone(history[historyIndex]);` | Restaura una copia del estado elegido para no compartir referencias. |
| 313 | `refreshHistoryButtons();` | Actualiza botones después de cada cambio del historial. |
| 314 | `paint();` | Vuelve a dibujar después de cambiar resolución, historial o trazos. |
| 315 | `sync();` | Guarda el estado resultante y actualiza el texto de 'Guardado' visible para el usuario. |
| 316 | `}` | Cierra la función travel y devuelve el control al ámbito donde fue llamada. |
| 318 | `function relativePoint(event) {` | Define la función relativePoint, que convierte la posición del puntero a coordenadas normalizadas entre 0 y 1. |
| 319 | `const rect = canvas.getBoundingClientRect();` | Mide el tamaño CSS real del lienzo para escalar bien en cualquier pantalla. |
| 320 | `return {` | Inicia el objeto que se devuelve; sus propiedades se enumeran en las líneas siguientes. |
| 321 | `x: Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),` | Divide por el ancho para guardar X relativa; funciona igual en móvil y escritorio. |
| 322 | `y: Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),` | Divide por el alto para guardar Y relativa. |
| 323 | `};` | Cierra el bloque abierto antes (y: Math.min(1, Math.max(0, (event.clientY - r), manteniendo el alcance de variables y condicionales. |
| 324 | `}` | Cierra la función relativePoint y devuelve el control al ámbito donde fue llamada. |
| 326 | `canvas.addEventListener("pointerdown", (event) => {` | Pointer events: empieza el trazo con mouse, lápiz o dedo usando el mismo código. |
| 327 | `if (event.pointerType === "mouse" && event.button !== 0) return;` | Ignora clics secundarios del mouse; el botón izquierdo es el que dibuja. |
| 328 | `event.preventDefault();` | Evita seleccionar texto o desplazar la página con el dedo mientras se dibuja. |
| 329 | `try {` | Protege la captura del puntero: con eventos sintéticos o punteros ya liberados puede fallar. |
| 330 | `canvas.setPointerCapture(event.pointerId);` | Captura el puntero para seguir recibiendo movimientos aunque se salga del canvas. |
| 331 | `} catch (_error) {` | Si la captura del puntero falla, se ignora y el trazo continúa; no se interrumpe el dibujo. |
| 332 | `/* El navegador puede rechazar capturar un puntero sintético. */` | Comentario: justifica por qué se ignora un fallo al capturar un puntero sintético, sin lanzar errores. |
| 333 | `}` | Cierra el bloque abierto antes (/* El navegador puede rechazar capturar un pu), manteniendo el alcance de variables y condicionales. |
| 334 | `current = {` | Inicia el objeto del trazo que se está dibujando; sus campos se enumeran abajo. |
| 335 | `tool: tool,` | Guarda qué herramienta generó el trazo para saber cómo repintarlo. |
| 336 | `color: tool === "eraser" ? "#FFFFFF" : color,` | El borrador pinta blanco sobre el fondo blanco; los demás usan el color elegido. |
| 337 | `size: tool === "eraser" ? size * 3 : size,` | El borrador es tres veces más grueso para borrar con comodidad. |
| 338 | `points: [relativePoint(event)],` | Inicia el trazo con el primer punto normalizado. |
| 339 | `};` | Cierra el bloque abierto antes (points: [relativePoint(event)],), manteniendo el alcance de variables y condicionales. |
| 340 | `strokes.push(current);` | Añade el trazo en curso a la lista de trazos. |
| 341 | `paint();` | Vuelve a dibujar después de cambiar resolución, historial o trazos. |
| 342 | `});` | Cierra el bloque abierto antes (paint();), manteniendo el alcance de variables y condicionales. |
| 344 | `canvas.addEventListener("pointermove", (event) => {` | Añade puntos mientras el puntero se desplaza; es el corazón del dibujo. |
| 345 | `if (!current) return;` | Si no hay trazo activo, ignora el movimiento y no gasta trabajo en repintar. |
| 346 | `event.preventDefault();` | Evita seleccionar texto o desplazar la página con el dedo mientras se dibuja. |
| 347 | `const point = relativePoint(event);` | Calcula el nuevo punto normalizado del dedo o mouse. |
| 348 | `if (current.tool === "rect" \|\| current.tool === "line") current.points[1] = point;` | En rectángulo y línea solo importan dos puntos: inicio y fin; se actualiza el último. |
| 349 | `else current.points.push(point);` | En lápiz y borrador se conserva toda la secuencia de puntos. |
| 350 | `paint();` | Vuelve a dibujar después de cambiar resolución, historial o trazos. |
| 351 | `});` | Cierra el bloque abierto antes (paint();), manteniendo el alcance de variables y condicionales. |
| 353 | `function endStroke(event) {` | Define la función endStroke, que termina el trazo, libera el puntero y lo registra en el historial. |
| 354 | `if (!current) return;` | Si no hay trazo activo, ignora el movimiento y no gasta trabajo en repintar. |
| 355 | `if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);` | Comprueba que el canvas tiene la captura antes de liberarla. |
| 356 | `current = null;` | Marca que ya no hay trazo en curso. |
| 357 | `commit();` | Registra el estado final del trazo en el historial y dispara el guardado. |
| 358 | `}` | Cierra la función endStroke y devuelve el control al ámbito donde fue llamada. |
| 360 | `canvas.addEventListener("pointerup", endStroke);` | Guarda el trazo cuando el usuario levanta el dedo o el botón. |
| 361 | `canvas.addEventListener("pointercancel", endStroke);` | También cierra el trazo si el sistema cancela el gesto, por ejemplo al cambiar de app. |
| 363 | `document.querySelectorAll("[data-tool]").forEach((button) => {` | Recorre los cuatro botones de herramientas para enlazarlos. |
| 364 | `button.addEventListener("click", () => {` | Registra la respuesta al pulsar el botón: ejecuta el bloque siguiente cuando ocurra el clic. |
| 365 | `tool = button.dataset.tool;` | Lee data-tool del botón pulsado y cambia la herramienta activa. |
| 366 | `document.querySelectorAll("[data-tool]").forEach((other) => {` | Recorre los cuatro botones de herramientas para enlazarlos. |
| 367 | `const active = other === button;` | Calcula si cada botón es el elegido para sincronizar clase y aria-pressed. |
| 368 | `other.classList.toggle("is-active", active);` | Resalta solo el botón activo; CSS le da el fondo violeta. |
| 369 | `other.setAttribute("aria-pressed", String(active));` | Expone el estado pulsado a lectores de pantalla. |
| 370 | `});` | Cierra el bloque abierto antes (other.setAttribute("aria-pressed", String(act), manteniendo el alcance de variables y condicionales. |
| 371 | `});` | Cierra el bloque abierto antes (});), manteniendo el alcance de variables y condicionales. |
| 372 | `});` | Cierra el bloque abierto antes (});), manteniendo el alcance de variables y condicionales. |
| 374 | `document.querySelectorAll("[data-color]").forEach((button) => {` | Recorre las muestras de color para enlazarlas. |
| 375 | `button.addEventListener("click", () => {` | Registra la respuesta al pulsar el botón: ejecuta el bloque siguiente cuando ocurra el clic. |
| 376 | `color = button.dataset.color;` | Guarda el color elegido para los próximos trazos. |
| 377 | `document.querySelectorAll("[data-color]").forEach((other) => {` | Recorre las muestras de color para enlazarlas. |
| 378 | `const active = other === button;` | Calcula si cada botón es el elegido para sincronizar clase y aria-pressed. |
| 379 | `other.classList.toggle("is-active", active);` | Resalta solo el botón activo; CSS le da el fondo violeta. |
| 380 | `other.setAttribute("aria-pressed", String(active));` | Expone el estado pulsado a lectores de pantalla. |
| 381 | `});` | Cierra el bloque abierto antes (other.setAttribute("aria-pressed", String(act), manteniendo el alcance de variables y condicionales. |
| 382 | `});` | Cierra el bloque abierto antes (});), manteniendo el alcance de variables y condicionales. |
| 383 | `});` | Cierra el bloque abierto antes (});), manteniendo el alcance de variables y condicionales. |
| 385 | `sizeInput.addEventListener("input", () => {` | Escucha el movimiento del deslizador para actualizar el grosor en tiempo real. |
| 386 | `size = Number(sizeInput.value);` | Actualiza el grosor al mover el deslizador. |
| 387 | `sizeOutput.textContent = size + " px";` | Muestra el valor al usuario con textContent, sin tocar innerHTML. |
| 388 | `});` | Cierra el bloque abierto antes (sizeOutput.textContent = size + " px";), manteniendo el alcance de variables y condicionales. |
| 390 | `document.querySelectorAll("[data-action]").forEach((button) => {` | Recorre los botones de acciones del editor. |
| 391 | `button.addEventListener("click", () => {` | Registra la respuesta al pulsar el botón: ejecuta el bloque siguiente cuando ocurra el clic. |
| 392 | `const action = button.dataset.action;` | Lee qué acción debe ejecutar el botón pulsado. |
| 393 | `if (action === "undo") travel(-1);` | Deshacer retrocede un estado del historial. |
| 394 | `if (action === "redo") travel(1);` | Rehacer avanza un estado del historial. |
| 395 | `if (action === "clear") {` | Evalúa la condición (action === "clear") para decidir si se ejecuta el bloque siguiente. |
| 396 | `strokes = [];` | Limpiar vacía los trazos, pero sigue siendo deshacible porque commit guarda el estado. |
| 397 | `commit();` | Registra el estado final del trazo en el historial y dispara el guardado. |
| 398 | `}` | Cierra el bloque abierto antes (commit();), manteniendo el alcance de variables y condicionales. |
| 399 | `if (action === "save") sync();` | El botón Guardar fuerza la persistencia y actualiza el estado visible. |
| 400 | `if (action === "export") exportPng(titleInput.value, strokes);` | Exporta los trazos actuales con el título escrito como nombre de archivo. |
| 401 | `});` | Cierra el bloque abierto antes (if (action === "export") exportPng(titleInput), manteniendo el alcance de variables y condicionales. |
| 402 | `});` | Cierra el bloque abierto antes (});), manteniendo el alcance de variables y condicionales. |
| 404 | `window.addEventListener("resize", resize);` | Mantiene el lienzo nítido y bien medido al girar el móvil o redimensionar. |
| 405 | `titleInput.addEventListener("change", sync);` | Guardar el título al perder el foco evita escribir en almacenamiento en cada tecla. |
| 406 | `refreshHistoryButtons();` | Actualiza botones después de cada cambio del historial. |
| 407 | `resize();` | Llama a resize al iniciar para fijar resolución y dibujar lo que ya estaba guardado. |
| 408 | `}` | Cierra la función initEditor y devuelve el control al ámbito donde fue llamada. |
| 410 | `setupMenu();` | Activa el menú colapsable en las tres pantallas al cargar el archivo. |
| 411 | `setupNewBoardButtons();` | Activa todos los controles de creación de pizarras al cargar el archivo. |
| 412 | `if (page === "home") initHome();` | Solo la portada ejecuta initHome, gracias al data-page del body. |
| 413 | `if (page === "list") initList();` | Solo el listado ejecuta initList, evitando código muerto en las otras pantallas. |
| 414 | `if (page === "editor") initEditor();` | Solo el editor ejecuta initEditor, donde están el canvas y las herramientas. |
| 415 | `})();` | Cierra y ejecuta de inmediato la IIFE; así ninguna variable interna queda expuesta en window. |

_372 líneas significantes documentadas._

## Conceptos clave para defender en vivo

### Canvas 2D

`canvas` es un elemento sin contenido propio: todo se pinta desde JavaScript con `getContext("2d")`. Guardamos cada trazo como puntos normalizados entre 0 y 1, no como píxeles fijos, para que el mismo trazo se vea igual en una miniatura de 320×200, en el editor de 1280 px y en el PNG exportado. La función `drawStrokes` es la única que sabe pintar, así que no hay lógica duplicada.

### Pointer events

`pointerdown`, `pointermove`, `pointerup` y `pointercancel` unifican mouse, dedo y lápiz óptico en un solo conjunto de eventos. `touch-action: none` en CSS impide que el navegador interprete el gesto como scroll. `setPointerCapture` permite seguir dibujando aunque el puntero salga un momento del lienzo; se protege con `try/catch` porque los eventos sintéticos pueden rechazar la captura.

### localStorage

La clave propia es `lumina.boards.v1` y el valor es un JSON con `boards` y `activeId`. Toda lectura/escritura va envuelta en `try/catch`: si el almacenamiento está bloqueado, la app sigue funcionando y avisa en el estado guardado. Los títulos se insertan con `textContent`, nunca con `innerHTML`: así un título con etiquetas HTML no puede ejecutarse.

### Media queries

El diseño es móvil primero. A 760 px el editor pasa a una columna y el toolbar queda `sticky` abajo; a 640 px aparece el botón Menú y la navegación se colapsa; a 420 px el toolbar se apila. Se usan además `grid` con `minmax(min(100%, 250px), 1fr)` y `clamp()` para que no haya desbordamiento horizontal a 375 px ni a 1280 px.

### Data URI

El favicon es un SVG codificado dentro del atributo `href` como `data:image/svg+xml,...`. El navegador no hace ninguna petición extra: cumple el requisito de cero recursos externos y usa la paleta propia (violeta `#5B4BFF` y ámbar `#FFB020`).

### Prueba rápida

Sirve la carpeta con `python -m http.server 8765 --directory clon` y abre `http://127.0.0.1:8765/index.html`. Crea una pizarra, dibuja, recarga y comprueba que los trazos vuelven; exporta un PNG y revisa que no hay errores en la consola.
