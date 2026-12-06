# Sprint 2 · Base de datos y API

Bitácora del trabajo, evidencia de las historias y guion para el video de 2 minutos.

## Historias y dónde se cumplen

| Historia | Criterio de aceptación | Evidencia en el repositorio |
| --- | --- | --- |
| **H2.1** Screaming architecture | `src/` por funcionalidad, sin capas técnicas; `architecture.test.ts` en verde; `tasks` fuera del producto | Carpetas `boards`, `strokes`, `users`, `tags`, `board_tags`; `src/tasks` se conserva solo como referencia de la plantilla; `docs/arquitectura.md` |
| **H10.1** Modelo entidad-relación | Mínimo 5 tablas y una relación muchos a muchos; diagrama en el PRD | `docs/PRD.md` §8: 5 tablas y `board_tags` |
| **H10.2** Migraciones SQL | PK, FK, NOT NULL, UNIQUE y CHECK; `npm run db:reset` sin errores | `db/migrations/002_lumina_model.sql` |
| **H10.3** Semillas | 10.000 registros reproducibles | `db/seed.ts`: 10.000 pizarras, 20.000 trazos, 30.000 relaciones |
| **H5.1** API REST | CRUD de la entidad principal con SQL manual y pruebas de integración | `src/boards/board.routes.ts`, `src/boards/board.repository.ts`, `tests/integration/boards.api.test.ts` |
| **H2.4** TypeScript estricto | `npm run typecheck` sin errores y ningún `any` | `tsconfig.json`, `*.model.ts`, ESLint |
| **H2.2** DEBUG solo en desarrollo | `DEBUG` no registra en producción | `src/shared/logger.ts`, `src/shared/config.ts` |
| **H2.3** Build de producción | `npm run build` en verde y explicación del empaquetador | `dist/web/`, `docs/arquitectura.md` §Build |

## Comandos de verificación

```bash
docker compose up -d
npm run db:reset        # crea la base desde cero con 001 + 002
npm run seed            # 10.000 pizarras reproducibles
npm run check           # lint + typecheck + pruebas unitarias
npm run test:integration
npm run build
```

Resultado esperado:

- `npm run check`: sin errores de ESLint ni de TypeScript; pruebas unitarias en verde.
- `npm run test:integration`: 10 pruebas en verde contra PostgreSQL real.
- `npm run build`: genera `dist/web/index.html`, un CSS y un JS con hash.

## API REST de pizarras (entidad principal)

| Método | Ruta | Código | Qué hace |
| --- | --- | --- | --- |
| GET | `/api/boards?search=&ownerId=&limit=` | 200 | Lista con filtros |
| GET | `/api/boards/:id` | 200 / 404 | Ver una pizarra con sus etiquetas y número de trazos |
| POST | `/api/boards` | 201 / 400 | Crear con título, dueño, fondo y etiquetas |
| PUT / PATCH | `/api/boards/:id` | 200 / 400 / 404 | Editar título, fondo y etiquetas |
| DELETE | `/api/boards/:id` | 204 / 404 | Borrar (los trazos y etiquetas caen por CASCADE) |

Rutas complementarias: `/api/users`, `/api/tags`, `/api/strokes`, `/api/board-tags`.

Todas las consultas usan parámetros `$1`, `$2`… y la entrada se valida con los esquemas Zod de cada
`*.model.ts`.

## Bitácora de IA

> Copia y adapta este texto en la descripción de cada Pull Request. Cambia lo que realmente hiciste
> tú (revisión, pruebas, ajustes) para que la bitácora sea honesta.

**Herramienta usada:** asistente de programación con IA dentro del editor.

**Para qué la usé:**

- H2.1: propuso la lista de funcionalidades y la estructura de carpetas; revisé que no hubiera
  carpetas por capa técnica y ejecuté `tests/unit/architecture.test.ts`.
- H10.1/H10.2: propuso el diagrama de 5 tablas y la migración `002`; revisé las claves, los `CHECK`,
  los índices y ejecuté `npm run db:reset`.
- H10.3: propuso el `seed` con `generate_series` y fórmulas deterministas; comprobé que dos
  ejecuciones dejan los mismos conteos.
- H5.1: propuso el repositorio con SQL parametrizado y las rutas; revisé los códigos HTTP y ejecuté
  las pruebas de integración, incluida la prueba de inyección SQL.
- H2.4: propuso los tipos y esquemas Zod; ejecuté `npm run typecheck` y `npm run lint`.
- H2.2/H2.3: propuso el bloqueo de `DEBUG` en producción y la sección del build; ejecuté
  `npm run build` y revisé el contenido de `dist/web`.

**Qué revisé yo:** que el SQL no concatenara datos del usuario, que las pruebas fallaran cuando
debían fallar, que la base se pudiera recrear desde cero y que la aplicación funcionara en el
navegador.

**Qué corregí después de la propuesta:** _completar con los ajustes reales (por ejemplo, nombres,
mensajes, estilos o pruebas que agregaste)._

## Guion para el video de 2 minutos

1. **0:00–0:15 · Presentación.** “Soy Libia Berríos y este es Lumina, mi pizarra de dibujo digital.
   En el Sprint 2 conecté el producto a PostgreSQL y a una API REST propia.”
2. **0:15–0:35 · Tablas.** Abre Adminer o `psql` y muestra `users`, `boards`, `strokes`, `tags` y
   `board_tags`. Señala la relación muchos a muchos y una clave foránea.
3. **0:35–0:55 · Semillas.** En la terminal muestra la salida de `npm run seed`: 10.000 pizarras,
   20.000 trazos y 30.000 relaciones. Explica que es reproducible porque usa fórmulas, no `random()`.
4. **0:55–1:20 · API.** Abre `http://localhost:3000/api/boards` o usa Thunder Client/curl:
   - `GET /api/boards`
   - `POST /api/boards` con un JSON
   - `PATCH /api/boards/1`
   - `DELETE /api/boards/1`
   Muestra los códigos 200, 201, 204 y 404.
5. **1:20–1:45 · Aplicación.** Entra a `http://localhost:5173`, crea una pizarra, dibuja un trazo,
   recarga y muestra que el trazo volvió desde la base de datos. Exporta el PNG.
6. **1:45–2:00 · Cierre.** “La estructura de `src/` tiene una carpeta por funcionalidad, el SQL es
   parametrizado y `npm run check`, las pruebas de integración y el build están en verde.”

## Entrega: ramas, commits y PRs

> **Estado al escribir esto:** todo el trabajo del Sprint 1 y del Sprint 2 está en `main` **sin
> commitear**. Los comandos de abajo lo reparten en ramas apiladas: cada rama nace de la anterior y
> cada PR muestra solo su propio diff. Se fusionan **en orden**.
>
> - No ejecutes `git add .`: cada bloque indica exactamente qué archivos entran.
> - Después de cada commit corre `npm run check` y guarda la salida para la bitácora del PR.
> - Verifica con `gh auth status` que la cuenta activa tenga acceso a `libia25/pizarradibujo`.
> - El cuerpo del PR se abre con la plantilla del repositorio; complétala en GitHub (incluida la
>   bitácora de IA) antes de pedir revisión.
> - Los bloques usan sintaxis de **Bash** (Git Bash). En PowerShell, cambia la barra invertida `\` del
>   final de línea por un acento grave `` ` `` o escribe el comando en una sola línea.

### 0. Punto de partida

```bash
git status                 # todo debe aparecer como modificado o sin seguimiento
git switch main
npm run check              # línea base en verde
```

### 1. Mejoras del clon · Closes #7, #8

```bash
git switch -c feat/clone-three-screens
git add clon/index.html clon/listado.html clon/detalle.html clon/styles.css clon/main.js clon/README.md
git add docs/clon-codigo-comentado.md
git commit -m "feat(clone): improve the three screens with tools, zoom and save"
git push -u origin feat/clone-three-screens
gh pr create --base main --head feat/clone-three-screens \
  --title "feat(clone): improve the three screens with tools, zoom and save" \
  --body-file .github/pull_request_template.md
```

### 2. Screaming architecture · Closes #9

```bash
git switch -c feat/screaming-architecture
git add src/boards/board.model.ts src/strokes/stroke.model.ts src/users/user.model.ts \
        src/tags/tag.model.ts src/board_tags/board-tag.model.ts
git add docs/arquitectura.md
git commit -m "feat(architecture): add the lumina feature folders and their models"
git push -u origin feat/screaming-architecture
gh pr create --base feat/clone-three-screens --head feat/screaming-architecture \
  --title "feat(architecture): add the lumina feature folders (H2.1)" \
  --body-file .github/pull_request_template.md
```

### 3. Modelo de datos y migración · Closes #14, #15

```bash
git switch -c feat/database-model
git add db/migrations/002_lumina_model.sql docs/PRD.md
git commit -m "feat(db): add the lumina relational model migration"
git push -u origin feat/database-model
gh pr create --base feat/screaming-architecture --head feat/database-model \
  --title "feat(db): add the lumina relational model (H10.1, H10.2)" \
  --body-file .github/pull_request_template.md
```

### 4. Semilla reproducible · Closes #16

```bash
git switch -c feat/seed-data
git add db/seed.ts
git commit -m "feat(db): seed 10000 reproducible boards and related rows"
git push -u origin feat/seed-data
gh pr create --base feat/database-model --head feat/seed-data \
  --title "feat(db): seed 10000 reproducible boards (H10.3)" \
  --body-file .github/pull_request_template.md
```

### 5. API REST de pizarras · Closes #13, #12

```bash
git switch -c feat/boards-api
git add src/boards/board.repository.ts src/boards/board.routes.ts
git add src/strokes/stroke.repository.ts src/strokes/stroke.routes.ts
git add src/users/user.repository.ts src/users/user.routes.ts
git add src/tags/tag.repository.ts src/tags/tag.routes.ts
git add src/board_tags/board-tag.repository.ts src/board_tags/board-tag.routes.ts
git add src/app/create-app.ts
git commit -m "feat(api): add the parametrized sql repositories and board routes"
git add tests/integration/boards.api.test.ts tests/unit/models.test.ts
git add vitest.config.ts playwright.config.ts
git commit -m "test(api): cover the board crud and the sql injection case"
git push -u origin feat/boards-api
gh pr create --base feat/seed-data --head feat/boards-api \
  --title "feat(api): add the board crud with parametrized sql (H5.1, H2.4)" \
  --body-file .github/pull_request_template.md
```

> El segundo commit es opcional: úsalo solo si separas las pruebas. Si prefieres un solo commit,
> borra esa línea. La idea es que el historial cuente qué hiciste.

### 6. Frontend, entorno y build · Closes #10, #11

```bash
git switch -c feat/lumina-web
git add src/boards/board.api.ts src/boards/board.view.ts
git add src/strokes/stroke.api.ts src/strokes/stroke.view.ts
git add src/users/user.api.ts src/users/user.view.ts
git add src/tags/tag.api.ts src/tags/tag.view.ts
git add src/board_tags/board-tag.api.ts src/board_tags/board-tag.view.ts
git add src/app/web/index.html src/app/web/main.ts src/app/web/styles.css
git commit -m "feat(web): connect the lumina screens to the boards api"
git add src/shared/config.ts src/shared/logger.ts
git add tests/e2e/boards.spec.ts
git add package.json package-lock.json
git commit -m "chore(config): keep DEBUG for development and bump version to 0.2.0"
git push -u origin feat/lumina-web
gh pr create --base feat/boards-api --head feat/lumina-web \
  --title "feat(web): connect lumina to the api and build for production (H2.2, H2.3)" \
  --body-file .github/pull_request_template.md
```

### 7. Documentación del Sprint 2 · Closes #38

```bash
git switch -c docs/sprint-2
git add README.md AGENTS.md
git add docs/codigo-comentado.md docs/sprint-2.md docs/sprint-2-codigo-comentado.md
git add docs/seguridad.md docs/issue-aprobacion-prd.md docs/release-v0.2.0.md
git commit -m "docs: document the sprint 2 code, security review and ai log"
git push -u origin docs/sprint-2
gh pr create --base feat/lumina-web --head docs/sprint-2 \
  --title "docs: document sprint 2 and the security review (H11.3)" \
  --body-file .github/pull_request_template.md
```

### 8. Fusionar y publicar `v0.2.0`

Fusiona los PR **en el orden en que se crearon**. Si GitHub no cambia la base sola después de cada
fusión, edita el PR siguiente y pon `main` como base.

```bash
git switch main
git pull
git tag -a v0.2.0 -m "v0.2.0 · Sprint 2 Base de datos y API"
git push origin v0.2.0
gh release create v0.2.0 \
  --title "v0.2.0 · Sprint 2 Base de datos y API" \
  --notes-file docs/release-v0.2.0.md
```

### Si prefieres un solo PR

El curso pide una rama por historia, pero si el tiempo no alcanza, esta alternativa deja todo en un
solo PR y no pierdes el trabajo:

```bash
git switch -c feat/sprint-2
git add -A
git commit -m "feat: complete sprint 2 with postgresql, api and web"
git push -u origin feat/sprint-2
gh pr create --base main --head feat/sprint-2 \
  --title "feat: sprint 2 database, api and web" \
  --body-file .github/pull_request_template.md
```

En la bitácora explica por qué se entrega junto y qué historias cubre.

## Release v0.2.0

Título sugerido: **v0.2.0 · Sprint 2 Base de datos y API**

Notas sugeridas (ya están en `docs/release-v0.2.0.md`, que usa `gh release create --notes-file`):

```text
- Modelo de 5 tablas con relación muchos a muchos.
- Migración 002_lumina_model.sql con PK, FK, NOT NULL, UNIQUE, CHECK e índices.
- Seed reproducible con 10.000 pizarras.
- CRUD /api/boards con SQL parametrizado y pruebas de integración.
- Screaming architecture: boards, strokes, users, tags y board_tags.
- TypeScript estricto, DEBUG solo en desarrollo y build de producción.
```
