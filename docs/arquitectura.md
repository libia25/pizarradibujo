# Arquitectura · Lumina (Screaming architecture)

Este proyecto usa **screaming architecture** (arquitectura que grita): al abrir `src/` se entiende
**de qué trata el producto**, no con qué tecnología está hecho. Cada carpeta de primer nivel es una
**funcionalidad del negocio** y contiene todo lo suyo: modelo, SQL, API y pantalla.

> El término viene de Robert C. Martin: así como el plano de una casa "grita" *cocina*, *dormitorio*,
> *baño*, la estructura de un sistema debe gritar *pizarras*, *trazos*, *etiquetas*, no
> *controllers*, *models*, *services*.

## Funcionalidades de Lumina (H2.1)

| Funcionalidad | Carpeta | Qué hace |
| --- | --- | --- |
| Pizarras | `src/boards/` | Entidad principal: listar, ver, crear, editar y borrar pizarras. Pantalla principal. |
| Trazos | `src/strokes/` | Guarda cada trazo del lienzo (herramienta, puntos, color, grosor) y lo vuelve a dibujar. |
| Usuarios | `src/users/` | Dueños de las pizarras; alimenta el selector de dueño. |
| Etiquetas | `src/tags/` | Agrupa pizarras por tema; alimenta el selector de etiquetas. |
| Relación pizarra-etiqueta | `src/board_tags/` | Tabla puente **muchos a muchos**: adjunta, separa y lista etiquetas de una pizarra. |

La funcionalidad de ejemplo `src/tasks/` se conserva **solo como referencia de la plantilla**
(el profesor la revisa). El producto ya no la usa: la migración `002_lumina_model.sql` borra la tabla
`tasks` con una migración nueva, sin editar `001_init.sql`, y `create-app.ts` no monta `/api/tasks`.
Sus pruebas siguen en el repositorio, pero están excluidas de la ejecución automática porque la tabla
y la pantalla de tareas ya no existen en Lumina.

## Estructura

```
src/
├── boards/                          ← FUNCIONALIDAD PRINCIPAL (CRUD /api/boards)
│   ├── board.model.ts               tipos + Zod (los usan API y frontend)
│   ├── board.repository.ts          SQL parametrizado de boards y board_tags
│   ├── board.routes.ts              GET · GET/:id · POST · PUT/PATCH · DELETE
│   ├── board.api.ts                 llamadas del navegador a /api/boards
│   └── board.view.ts                pantalla: lista, formulario y editor
├── strokes/                         ← FUNCIONALIDAD: trazos del lienzo
│   ├── stroke.model.ts
│   ├── stroke.repository.ts
│   ├── stroke.routes.ts             GET ?boardId · POST · DELETE
│   ├── stroke.api.ts
│   └── stroke.view.ts               canvas 2D, herramientas y exportar PNG
├── users/                           ← FUNCIONALIDAD: dueños
│   ├── user.model.ts  user.repository.ts  user.routes.ts
│   ├── user.api.ts    user.view.ts
├── tags/                            ← FUNCIONALIDAD: etiquetas
│   ├── tag.model.ts  tag.repository.ts  tag.routes.ts
│   ├── tag.api.ts    tag.view.ts
├── board_tags/                      ← FUNCIONALIDAD: relación muchos a muchos
│   ├── board-tag.model.ts  board-tag.repository.ts  board-tag.routes.ts
│   ├── board-tag.api.ts    board-tag.view.ts
├── shared/                          ← lo técnico y reutilizable, sin reglas de negocio
│   ├── config.ts  db.ts  logger.ts  http-client.ts  operation-log.ts
│   ├── structures/                  estructuras de datos (E3): las escribe el estudiante
│   └── algorithms/                  ordenamiento y búsqueda (E4): las escribe el estudiante
└── app/                             ← arranque: conecta las funcionalidades
    ├── server.ts                    arranca la API y maneja SIGINT/SIGTERM
    ├── create-app.ts                monta los routers de cada funcionalidad
    └── web/                         index.html, main.ts, styles.css
```

## Diagrama de capas

```mermaid
flowchart LR
  U[Navegador] -->|HTTP| W[app/web<br/>main.ts]
  W --> V[boards/board.view.ts]
  V --> S[strokes/stroke.view.ts]
  V --> US[users/user.view.ts]
  V --> TG[tags/tag.view.ts]
  V --> BT[board_tags/board-tag.view.ts]
  V -->|fetch /api| R[*.routes.ts]
  S -->|fetch /api| R
  US -->|fetch /api| R
  TG -->|fetch /api| R
  BT -->|fetch /api| R
  R --> P[*.repository.ts]
  P -->|SQL parametrizado $1, $2| D[(PostgreSQL)]
  R -. usa .-> X[shared/<br/>logger · db · config]
```

## Modelo de datos

```mermaid
erDiagram
  USERS ||--o{ BOARDS : posee
  BOARDS ||--o{ STROKES : contiene
  BOARDS ||--o{ BOARD_TAGS : tiene
  TAGS ||--o{ BOARD_TAGS : agrupa

  USERS { integer id PK
          text name
          text email UK }
  BOARDS { integer id PK
           integer owner_id FK
           text title
           text background }
  STROKES { integer id PK
            integer board_id FK
            integer position
            text tool
            jsonb points }
  TAGS { integer id PK
         text name UK
         text color }
  BOARD_TAGS { integer board_id PK,FK
               integer tag_id PK,FK }
```

El diagrama completo, las restricciones y los índices están en `docs/PRD.md` (H10.1).

## Reglas

| Regla | Por qué |
| --- | --- |
| Una carpeta por funcionalidad, con nombre del negocio en inglés y en plural | La estructura cuenta qué hace el producto |
| Cada funcionalidad tiene su `*.model.ts` | Sus tipos son el contrato entre API, base de datos y pantalla |
| Prohibidas en `src/` las carpetas por capa técnica: `controllers`, `models`, `services`, `routes`, `views`, `utils`, `lib`, `server`, `web`… | Repartirían una funcionalidad en cinco lugares |
| `shared/` no importa nada de ninguna funcionalidad | Lo compartido no puede depender del negocio |
| Las funcionalidades no importan nada de `app/` | `app/` conecta las funcionalidades, no al revés |
| Una funcionalidad puede usar otra solo a través de su `*.model.ts` o su repositorio | Así el acoplamiento se ve y se controla |
| Las migraciones viven en `db/migrations/` | PostgreSQL necesita un único orden de migraciones |

`tests/unit/architecture.test.ts` comprueba estas reglas en cada `npm test` y en la CI.

## Configuración por entorno y DEBUG (H2.2)

- Todas las variables viven en `.env` (ignorado por Git) y el ejemplo está en `.env.example`.
- `loadConfig()` lee `PORT`, `DATABASE_URL`, `DEBUG` y `NODE_ENV`.
- `logger.debug()` **solo** imprime cuando `DEBUG=true` **y** `NODE_ENV !== 'production'`.
  Es el equivalente moderno de la compilación condicional: el mismo código se comporta distinto
  según el entorno, sin cambiar una línea.
- En producción (`NODE_ENV=production`) los mensajes de depuración desaparecen aunque alguien
  deje `DEBUG=true` por error.

## Tipos estrictos (H2.4)

- `tsconfig.json` usa `"strict": true`, `noImplicitOverride`, `verbatimModuleSyntax` y
  `erasableSyntaxOnly` (Node ejecuta TypeScript borrando tipos, sin compilar).
- Ningún `any` en el código: ESLint lo prohíbe con `@typescript-eslint/no-explicit-any`.
- Cada funcionalidad define sus tipos en su `*.model.ts`; los esquemas Zod validan en tiempo de
  ejecución y `z.infer` deduce el tipo de TypeScript. Una sola fuente de verdad para API y frontend.

## Build de producción (H2.3)

`npm run build` ejecuta Vite con `src/app/web` como raíz y escribe en `dist/web/`.

Qué le hace el empaquetador al código:

1. **Parte del punto de entrada** `src/app/web/main.ts` y sigue los `import` (board.view,
   stroke.view, user.view, tag.view, board-tag.view y los modelos). Es un grafo de módulos.
2. **Resuelve TypeScript**: borra los tipos y deja JavaScript moderno. Los tipos no llegan al
   navegador; solo sirven para revisar.
3. **Agrupa (bundle)**: convierte decenas de archivos en pocos assets (en este proyecto, un JS y un
   CSS) para reducir peticiones HTTP.
4. **Elimina lo no usado (tree-shaking)** y **minifica**: acorta nombres y quita espacios.
5. **Añade hash al nombre** (`index-BF3Tkq_9.js`): si el contenido cambia, cambia el nombre y el
   navegador no usa una versión vieja de la caché.
6. **Reescribe las rutas** de los assets en `index.html`.

El backend **no se empaqueta**: Node.js ejecuta directamente los `.ts` de `src/` (borra los tipos al
cargar). En producción el mismo servidor Express sirve `dist/web` y la API en el mismo puerto.

Salida típica:

```
dist/web/index.html                 12.30 kB │ gzip: 3.24 kB
dist/web/assets/index-*.css          9.75 kB │ gzip: 2.78 kB
dist/web/assets/index-*.js          13.42 kB │ gzip: 4.85 kB
```

## Cómo agregar una funcionalidad nueva

1. Crea la carpeta con el nombre del negocio: `src/reports/`.
2. `report.model.ts`: tipos y esquema Zod.
3. Migración nueva `db/migrations/00N_reports.sql`.
4. `report.repository.ts`: el SQL parametrizado.
5. `report.routes.ts`: los endpoints. Móntalos en `src/app/create-app.ts`.
6. `report.api.ts` y `report.view.ts`: la pantalla. Arráncala en `src/app/web/main.ts`.
7. Pruebas en `tests/integration/reports.api.test.ts`.

## Comandos

| Comando | Qué hace |
| --- | --- |
| `docker compose up -d` | Levanta PostgreSQL |
| `npm run migrate` | Aplica migraciones pendientes |
| `npm run db:reset` | Borra y recrea la base (solo desarrollo) |
| `npm run seed` | Carga 10.000 pizarras reproducibles |
| `npm run dev` | API (3000) + frontend (5173) |
| `npm run check` | Lint + tipos + pruebas unitarias |
| `npm run test:integration` | API contra PostgreSQL real |
| `npm run test:e2e` | Navegador real con Playwright |
| `npm run build` | Build de producción en `dist/web` |
