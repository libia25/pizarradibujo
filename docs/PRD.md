# PRD · Lumina (Pizarra de Dibujo Digital)

> Documento de requisitos del producto (Product Requirements Document).
> Complétalo en el Sprint 0 (historia H0.3) y pide la aprobación del profesor en un Issue.
> Cada requisito funcional (RF) se convierte en un Issue con la plantilla "Historia de usuario".
> Issue de aprobación de este PRD: [#47](https://github.com/libia25/pizarradibujo/issues/47).

| Campo | Valor |
| --- | --- |
| Alumno |libia berrios .C.I:27.545.345 |
| Proyecto n.º |27 |
| Sitio de referencia |Excalidraw |
| Compañero revisor | |
| URL desplegada | (se completa en el Sprint 5) |

## 1. Problema

Falta de herramientas de dibujo colaborativas,ligeras y accesibles en la web que permiten a estudiantes y equipos de trabajo plasmar ideas visuales, esquemas y diagramas rápidamente desde cualquier dispositivo sin fricciones ni configuraciones complejas.


## 2. Usuarios

- **Usuario principal:**Estudiantes, niños, desarrolladores que necesitan realizar bocetos rápidos de arquitecturas de software, flujos o notas visuales desde laptops o PCs de escritorio ..
- **Usuario secundario:**Equipos de trabajo para lluvias de ideas visuales.


## 3. Objetivo y métrica de éxito

«Un usuario dibujó y guarda un trazo en el lienzo en menos de 15 segundos .».

## 4. Alcance del MVP

Entre 5 y 8 funcionalidades que SÍ entran este semestre.

1 . Lienzo interactivo web para trazos libres con selección de color y grosor.
2 . Guardado de pizarras y proyectos en la base de datos relacional.
3 . Herramienta de borrador y limpieza del lienzo.
4 . Exportación del dibujo a imagen (PNG/JPEG).
5 . Control de versiones con Git y Pull Requests.
6 . Autenticación básica de usuarios.

### Funcionalidades → carpetas de `src/` (screaming architecture)

Cada funcionalidad del alcance será una carpeta en `src/`. Nómbralas en inglés y en plural.

| Funcionalidad | Carpeta |
| --- | --- |
| pizarras | `src/boards` |
| trazos / dibujos | `src/strokes` |
| usuarios | `src/users` |
| etiquetas | `src/tags` |
| relación pizarra-etiqueta (muchos a muchos) | `src/board_tags` |

## 5. Fuera de alcance

Salas de chat de voz o videollamada.
- Sincronización multiusuario simultánea en tiempo - real con WebSockets complejos.

## 6. Requisitos funcionales

| identificación | Requisito | Prioridad (alta, media, baja) |
| RF-01 | Crear, editar y guardar nuevas pizarras de dibujo. | Alta |
| RF-02 | Registrar trazos fluidos con diferentes grosores. | Alta |
| RF-03 | Exportar el lienzo activo como imagen descargable. | Media |

## 7. Requisitos no funcionales

- Responsive, móvil primero (375 px y 1280 px).
- Lighthouse ≥ 90 en Accesibilidad y Buenas prácticas.
- 0 errores en la consola del navegador.
- Funciona con 10.000 registros sin congelarse.

## 8. Modelo de datos (H10.1)

Cinco tablas y una relación **muchos a muchos**: un **usuario** posee **pizarras**, cada pizarra
contiene **trazos** y puede llevar varias **etiquetas**; una etiqueta puede pertenecer a muchas
pizarras. La relación se guarda en la tabla puente `board_tags`.
Se guarda el trazo como datos vectoriales (no como PNG), para poder deshacer, rehacer y re-renderizar.

```mermaid
erDiagram
  USERS ||--o{ BOARDS : posee
  BOARDS ||--o{ STROKES : contiene
  BOARDS ||--o{ BOARD_TAGS : tiene
  TAGS ||--o{ BOARD_TAGS : agrupa

  USERS {
    integer id PK
    text name
    text email UK
    timestamptz created_at
  }

  BOARDS {
    integer id PK
    integer owner_id FK
    text title
    text background
    timestamptz created_at
    timestamptz updated_at
  }

  STROKES {
    integer id PK
    integer board_id FK
    integer position
    text tool
    jsonb points
    text color
    numeric width
    timestamptz created_at
  }

  TAGS {
    integer id PK
    text name UK
    text color
    timestamptz created_at
  }

  BOARD_TAGS {
    integer board_id PK,FK
    integer tag_id PK,FK
    timestamptz created_at
  }
```

### Tablas PostgreSQL (migración `002_lumina_model.sql`)

| Tabla | Columna | Tipo | Restricción | Para qué sirve |
| --- | --- | --- | --- | --- |
| `users` | `id` | `INTEGER IDENTITY` | `PRIMARY KEY` | Identificador del autor |
| | `name` | `TEXT` | `NOT NULL`, `CHECK` longitud 1–80 | Nombre visible |
| | `email` | `TEXT` | `NOT NULL`, `UNIQUE`, `CHECK` formato | Inicio de sesión (RF-06) |
| | `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Auditoría |
| `boards` | `id` | `INTEGER IDENTITY` | `PRIMARY KEY` | Identificador de la pizarra |
| | `owner_id` | `INTEGER` | `NOT NULL`, `FOREIGN KEY users(id) ON DELETE CASCADE` | Dueño |
| | `title` | `TEXT` | `NOT NULL`, `CHECK` longitud 1–120 | Título en el listado |
| | `background` | `TEXT` | `NOT NULL`, `CHECK` `#RRGGBB` | Color de fondo del lienzo |
| | `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Auditoría |
| | `updated_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Ordenar "recientes" |
| `strokes` | `id` | `INTEGER IDENTITY` | `PRIMARY KEY` | Identificador del trazo |
| | `board_id` | `INTEGER` | `NOT NULL`, `FOREIGN KEY boards(id) ON DELETE CASCADE` | Pizarra a la que pertenece |
| | `position` | `INTEGER` | `NOT NULL`, `CHECK >= 0`, `UNIQUE(board_id, position)` | Reconstruir el dibujo en orden |
| | `tool` | `TEXT` | `NOT NULL`, `CHECK` entre 6 herramientas | Herramienta usada |
| | `points` | `JSONB` | `NOT NULL`, `CHECK` arreglo no vacío | Coordenadas normalizadas `[{x,y},…]` |
| | `color` | `TEXT` | `NOT NULL`, `CHECK` `#RRGGBB` | Color del trazo |
| | `width` | `NUMERIC(5,2)` | `NOT NULL`, `CHECK` entre 0 y 100 | Grosor en píxeles |
| | `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Auditoría |
| `tags` | `id` | `INTEGER IDENTITY` | `PRIMARY KEY` | Identificador de la etiqueta |
| | `name` | `TEXT` | `NOT NULL`, `UNIQUE`, `CHECK` longitud 1–40 | Nombre visible |
| | `color` | `TEXT` | `NOT NULL`, `CHECK` `#RRGGBB` | Color del chip |
| | `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Auditoría |
| `board_tags` | `board_id` | `INTEGER` | `PRIMARY KEY`, `FOREIGN KEY boards(id) ON DELETE CASCADE` | Pizarra de la relación |
| | `tag_id` | `INTEGER` | `PRIMARY KEY`, `FOREIGN KEY tags(id) ON DELETE CASCADE` | Etiqueta de la relación |
| | `created_at` | `TIMESTAMPTZ` | `NOT NULL DEFAULT now()` | Cuándo se etiquetó |

**Relación muchos a muchos:** la clave primaria compuesta `(board_id, tag_id)` impide repetir la
misma pareja; `ON DELETE CASCADE` limpia la tabla puente cuando se borra una pizarra o una etiqueta.

**Índices:** `boards(owner_id, updated_at DESC)` para el listado reciente por usuario,
`boards(lower(title))` para buscar por título, `strokes(board_id, position)` para cargar una pizarra
sin ordenar en memoria y `board_tags(tag_id, board_id)` para buscar las pizarras de una etiqueta.

**Decisiones:** se usa `JSONB` para los puntos porque el número de vértices varía por trazo; la
validación de forma se hace en el esquema Zod antes de insertar (regla 4 de `AGENTS.md`). La
exportación PNG no guarda la imagen: se genera desde los trazos cuando el usuario la pide. La
migración `002_lumina_model.sql` crea estas tablas y elimina `tasks` con una migración nueva;
**no se edita** `001_init.sql` de la plantilla.

## 9. Reto técnico distintivo

El reto técnico seleccionado es la ** Pila de deshacer y rehacer (Undo-Redo) combinada con la exportación a PNG ** , implementando una estructura lineal propia de pila en ` src/shared/structures/ ` para administrar el historial de trazos en memoria de forma eficiente antes de vaciarlo al lienzo o exportarlo como imagen final.

## 10. Riesgos y preguntas abiertas

- Asegurar el rendimiento óptimo del renderizado en lienzo al acumular una gran cantidad de trazos complejos.
