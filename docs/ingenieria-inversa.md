# Ingeniería inversa · Excalidraw → Lumina

> Historia H1.1 · Estudio del sitio de referencia **Excalidraw** (https://excalidraw.com) con las
> herramientas de desarrollo del navegador integrado (Chromium), el 28–29 de noviembre de 2026.
>
> Reglas cumplidas: se estudió la experiencia, **no se descargaron sus archivos** para copiarlos;
> no se reprodujeron pantallas de inicio de sesión ni de pago; la recreación usa la marca propia
> **Lumina · Pizarra de Dibujo Digital**.

Las capturas quedan en `docs/img/` y los informes de Lighthouse en `docs/lighthouse/`.

---

## 1. Estructura (pestaña Elements)

| Observación | Evidencia medida |
| --- | --- |
| La página es muy plana: `body` contiene un `<header>`, un `<div id="root">` y scripts. | Captura: [01-inicio](img/01-inicio-excalidraw.png) |
| Hay **1 `header`**, **1 `footer`**, **2 `section`**, **2 `canvas`** y **25 `button`**. | Consulta `document.querySelectorAll(...)` |
| **No hay `nav`, `main`, `article`, `aside` ni `dialog`** en el DOM inicial. La navegación se resuelve con botones y regiones ARIA. | Consulta DOM |
| El encabezado expone un único `heading` con el texto del sitio; el lienzo anuncia "Lienzo de dibujo" como texto de apoyo. | Accessibility snapshot |
| Existen regiones accesibles `Formas` y `Acciones del lienzo`, y 19 atributos `aria-label` sobre botones de herramientas. | Accessibility snapshot |
| La pantalla de bienvenida es una capa superpuesta con 4 acciones: Abrir, Ayuda, Colaboración en directo y Registrarse. | Captura [01-inicio](img/01-inicio-excalidraw.png) |
| El layout de la barra de herramientas es `display: flex` con `padding: 4px` y radio `8px`; el lienzo es `display: block` sin padding. | Computed style de `.App-toolbar` y `canvas` |
| Hay dos lienzos apilados: uno estático y otro interactivo. Coincide con las variables `--zIndex-canvas: 1` y `--zIndex-interactiveCanvas: 2`. | Consulta DOM + CSS custom properties |

**Hallazgo para Lumina:** la referencia sacrifica hitos semánticos (`main`, `nav`) a cambio de un lienzo inmersivo. Mi versión conserva la inmersión, pero añade `header`, `nav`, `main`, `footer` y un enlace "saltar al lienzo" para mejorar accesibilidad sin perder la experiencia.

---

## 2. Sistema de diseño (pestaña Elements → Computed)

| Elemento | Valor observado |
| --- | --- |
| Color del texto principal | `rgb(27, 27, 31)` (~`#1B1B1F`) |
| Fondo de la barra de herramientas | `rgb(255, 255, 255)` con sombra `rgba(0,0,0,0.17) 0 0 1px` + `rgba(0,0,0,0.08) 0 0 3px` |
| Fondo del botón de menú principal | `rgb(236, 236, 244)` (~`#ECECF4`) |
| Color de iconos de la pantalla de bienvenida | `rgb(153, 153, 153)` (~`#999999`) |
| Tipografía de interfaz | `Assistant, system-ui, BlinkMacSystemFont, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif` |
| Tipografía de los botones de bienvenida | `Arial`, 14 px |
| Tamaño base | 16 px en `body` y en el lienzo; 13,33 px en el disparador del menú |
| Espaciado típico | Barra: `padding: 4px`; botones de bienvenida: `padding: 12px`; iconos de herramienta: 36 × 36 px |
| Radio de bordes | `8px` en contenedores de barra y `6px` en botones de bienvenida |
| Fuentes descargadas | Excalifont, Nunito, Assistant (Regular/Medium/SemiBold/Bold) y ComicShanns desde CDN de DigitalOcean Spaces |
| Variables CSS | Solo se encontraron variables de capas (`--zIndex-*`) y márgenes seguros (`--sab`, `--sal`, `--sar`, `--sat`); **no hay tokens de color** |

**Interpretación:** el sistema de diseño es minimalista y neutro: blanco, gris claro, texto casi negro, una sola fuente principal y sombras muy suaves. La identidad visual se apoya en las fuentes manuscritas, no en una paleta de marca. Lumina toma la idea de "barra flotante + lienzo limpio", pero sustituye la paleta por violeta/ámbar y usa tipografía del sistema para cargar más rápido.

---

## 3. Red (pestaña Network → Fetch/XHR)

Resumen de las 19 peticiones capturadas al cargar:

| Tipo | Cantidad | Ejemplo |
| --- | ---: | --- |
| Document | 1 | `https://excalidraw.com/` (200) |
| Font | 7 | `.../oss/fonts/Assistant/Assistant-Regular.woff2` (200) |
| Script | 6 | `https://excalidraw.com/assets/index-D0skIy57.js` (200) |
| Stylesheet | 1 | `https://excalidraw.com/assets/index-BjWPCF8m.css` (200) |
| Fetch | 1 | `https://sentry.io/api/5179260/envelope/...` (200) |
| Image | 3 | 2 SVG en `data:` y `queue.simpleanalyticscdn.com/simple.gif` (202) |

No aparece una API REST propia para el dibujo: el estado del usuario no viaja al servidor al cargar. El contenido dinámico visible está en el bundle y en el módulo de idioma.

**Formato de datos (ejemplo resumido del módulo `es-ES.json-D4VINiby.js`):**

```js
const e = {
  signUp: "Registrarse",
  signIn: "Iniciar sesión",
  paste: "Pegar",
  copyAsPng: "Copiar al portapapeles como PNG",
  selectAll: "Seleccionar todo"
};
```

Es un módulo JavaScript con un objeto de claves traducidas, servido con `content-type: application/javascript` y `cache-control: public, max-age=0, must-revalidate` (Vercel, `x-vercel-cache: HIT`). El único `fetch` relevante es telemetría a Sentry en formato *envelope*; el contador de analytics es un GIF 1×1.

**Al filtrar o buscar:** en la aplicación original no hay un listado con búsqueda de servidor. Al dibujar, los cambios se guardan localmente; no se observan peticiones nuevas por trazo. En Lumina, en cambio, el buscador de "Mis pizarras" filtra en memoria y muestra el resultado sin peticiones de red.

---

## 4. Estado (pestaña Application)

| Ubicación | Contenido observado |
| --- | --- |
| URL | `https://excalidraw.com/` — sin *query string* ni *hash* al cargar |
| Cookies | Vacías (`document.cookie === ""`) |
| sessionStorage | Vacío |
| localStorage | 6 claves: `i18nextLng`, `version-files`, `version-dataState`, `excalidraw-state`, `excalidraw`, `excalidraw-theme` |

Detalle de `localStorage` (tamaños medidos):

| Clave | Tamaño | Forma / contenido |
| --- | ---: | --- |
| `i18nextLng` | 5 B | `es-ES` (idioma elegido) |
| `excalidraw-theme` | 5 B | `light` |
| `version-dataState` | 13 B | `1795913243020` (marca de versión del esquema) |
| `version-files` | 13 B | `1795913243020` |
| `excalidraw-state` | 1875 B | JSON con `showWelcomeScreen`, `theme`, `currentItemBackgroundColor`, `currentItemStrokeColor`, `currentItemFontFamily`, `currentItemFontSize`, `currentItemOpacity`, `currentItemRoughness`, etc. |
| `excalidraw` | 2 B | `[]` (lista de elementos del lienzo; vacía al no dibujar) |

**Conclusión:** Excalidraw es una aplicación *local-first*: el lienzo y las preferencias viven en `localStorage`, y el servidor solo entrega los archivos estáticos y la telemetría. Lumina hereda esa idea con la clave propia `lumina.boards.v1`, pero organiza varias pizarras en un arreglo con `id`, `title`, `updatedAt` y trazos, para poder tener listado y detalle.

---

## 5. Rendimiento y accesibilidad (pestaña Lighthouse)

Informes completos: [original.json](lighthouse/original.json) · [original.html](lighthouse/original.html)

| Métrica | Sitio original | Mi versión (Lumina) |
| --- | ---: | ---: |
| Accesibilidad | **82** | **100** |
| Buenas prácticas | **100** | **100** |
| SEO | **100** | **100** |
| Rendimiento | No calculado por la herramienta disponible | No calculado por la herramienta disponible |

Informes "después": [lumina.json](lighthouse/lumina.json) · [lumina.html](lighthouse/lumina.html) ·
[listado](lighthouse/lumina-listado.json) · [detalle](lighthouse/lumina-detalle.json).
Las tres pantallas de Lumina obtuvieron 100/100/100 y **cero fallos**.

> Nota honesta: el auditor integrado informa accesibilidad, buenas prácticas y SEO; **no calcula la categoría Rendimiento**. Por eso no invento un número de performance: uso sus hallazgos reales y el análisis de red para las tres mejoras.

Fallos detectados en el original (82 en accesibilidad):

1. `aria-dialog-name` — elementos con `role="dialog"` sin nombre accesible.
2. `button-name` — al menos un botón sin nombre accesible (coincide con la consulta DOM: 1 botón sin texto, `aria-label` ni `title`).
3. `meta-viewport` — `user-scalable=no` y `maximum-scale=1` impiden hacer zoom.

---

## 6. Hallazgos (H1.1)

| # | Hallazgo | Cómo lo comprobé | Captura |
| ---: | --- | --- | --- |
| 1 | El `<body>` tiene solo `header`, `#root` y scripts; no hay `main` ni `nav`. | `document.body.children` | [01-inicio](img/01-inicio-excalidraw.png) |
| 2 | El lienzo usa **2 elementos `<canvas>`** superpuestos (estático e interactivo). | `querySelectorAll("canvas").length === 2` | [02-editor](img/02-editor-excalidraw.png) |
| 3 | Hay 25 botones en la interfaz inicial, pero solo 19 tienen `aria-label`. | Consulta DOM + snapshot de accesibilidad | [02-editor](img/02-editor-excalidraw.png) |
| 4 | La pantalla de bienvenida avisa de que los dibujos se guardan en el navegador y pueden borrarse. | Texto visible en el overlay | [01-inicio](img/01-inicio-excalidraw.png) |
| 5 | La interfaz usa `Assistant` como fuente principal y fuentes manuscritas descargadas de un CDN externo. | `getComputedStyle` + pestaña Network | [01-inicio](img/01-inicio-excalidraw.png) |
| 6 | La barra de herramientas es una "isla" blanca con `border-radius: 8px` y sombras suaves. | Computed style de `.Island.App-toolbar` | [02-editor](img/02-editor-excalidraw.png) |
| 7 | Los iconos de herramientas son botones cuadrados de 36 × 36 px con `aria-label` y atajo de teclado en el `title`. | Consulta de geometría y atributos | [02-editor](img/02-editor-excalidraw.png) |
| 8 | No hay tokens de color en CSS; los colores están repetidos como valores literales. | Escaneo de `cssRules` buscando variables `--*color*` (0 resultados) | Tabla de estilos §2 |
| 9 | Se cargan 7 fuentes, 6 scripts y telemetría a Sentry + analytics en la carga inicial. | Network: 19 peticiones | Tabla de red §3 |
| 10 | El idioma se entrega como un módulo JS con un objeto de traducciones, no como JSON por API. | `network.get` de `es-ES.json-D4VINiby.js` | Fragmento §3 |
| 11 | El estado del dibujo y de la interfaz se guarda en 6 claves de `localStorage`; cookies y `sessionStorage` están vacíos. | Consulta de `localStorage` y `document.cookie` | Tabla de estado §4 |
| 12 | La URL no guarda parámetros: no hay enlaces profundos a una pizarra concreta. | `location.search` y `location.hash` vacíos | Tabla de estado §4 |
| 13 | El `meta viewport` bloquea el zoom (`maximum-scale=1, user-scalable=no`), fallo de accesibilidad. | Lighthouse `meta-viewport` | [original.json](lighthouse/original.json) |
| 14 | Lighthouse marca 82 en accesibilidad por botones y diálogos sin nombre accesible. | Informe Lighthouse original | [original.html](lighthouse/original.html) |

---

## 7. Tres mejoras que hice en mi versión (H1.3)

| # | Problema del original | Solución en Lumina | Métrica antes → después |
| --- | --- | --- | --- |
| 1 | Zoom bloqueado por `user-scalable=no`. | `viewport` con `width=device-width, initial-scale=1` sin límites de escala. | Fallo `meta-viewport` presente → **ausente** |
| 2 | Botones/diálogos sin nombre accesible (82 en accesibilidad). | Todo control interactivo tiene texto visible o `aria-label`; el lienzo tiene una descripción; los controles sin texto usan `title`. | Accesibilidad **82 → 100**; fallo `button-name` ausente |
| 3 | Sin hitos `nav`/`main` y sin atajo para saltar al contenido. | `header > nav`, `main`, `footer` y enlace "Saltar al contenido" oculto hasta recibir foco. | Snapshot con `banner`, `navigation`, `main`, `contentinfo`; 0 botones sin nombre |

---

## 8. Comparación antes / después

### Lado a lado (mismo ancho de viewport)

| Escenario | Referencia | Lumina |
| --- | --- | --- |
| Inicio, 1280 px | [Excalidraw](img/04-excalidraw-1280.png) | [Lumina](img/05-lumina-inicio.png) |
| Editor, 1280 px | [Excalidraw](img/02-editor-excalidraw.png) | [Lumina](img/07-lumina-detalle.png) |
| Inicio, 375 px | [Excalidraw](img/03-excalidraw-375.png) | [Lumina](img/08-lumina-inicio-375.png) |
| Listado, 375 px | No existe en la referencia | [Lumina](img/09-lumina-listado-375.png) |
| Detalle, 375 px | [Excalidraw](img/03-excalidraw-375.png) | [Lumina](img/10-lumina-detalle-375.png) |

Listado Lumina a 1280 px: [06-lumina-listado.png](img/06-lumina-listado.png).

### Verificación responsive (Playwright, 6 combinaciones)

| Ancho | Páginas | Desbordamiento horizontal | Errores de consola | `header/nav/main/footer` | Botones sin nombre |
| ---: | --- | --- | ---: | --- | ---: |
| 375 px | inicio, listado, detalle | No (`scrollWidth === innerWidth`) | 0 | 1 / 1 / 1 / 1 | 0 |
| 1280 px | inicio, listado, detalle | No (`scrollWidth === innerWidth`) | 0 | 1 / 1 / 1 / 1 | 0 |

El detalle incluye toolbar inferior en móvil, dibujo con `pointer events`, guardado en
`lumina.boards.v1`, deshacer/rehacer y exportación PNG; la lógica está explicada línea por línea en
[`docs/clon-codigo-comentado.md`](clon-codigo-comentado.md).
