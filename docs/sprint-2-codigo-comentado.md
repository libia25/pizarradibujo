# Código comentado · Sprint 2 (Lumina)

Este documento explica el código que se agregó en el Sprint 2: la base de datos PostgreSQL, la API
REST de pizarras y la pantalla que la consume. Complementa a
[`docs/codigo-comentado.md`](codigo-comentado.md), que describe la plantilla base (`src/tasks`).

> **Cómo leerlo:** cada bloque muestra el código real y debajo explica **qué hace y por qué**. Los
> nombres de archivos y variables están en inglés (convención del repositorio); las explicaciones van
> en español para que puedas defenderlas en la revisión.
>
> **Regla de la materia:** `src/shared/structures/` y `src/shared/algorithms/` no se tocan en este
> documento ni en el Sprint 2. Son las estructuras y algoritmos que escribes tú.

---

## 1. Recorrido de una petición

```mermaid
flowchart LR
  A[Navegador<br/>board.view.ts] -->|boardApi| B[fetch /api/boards]
  B --> C[create-app.ts]
  C --> D[board.routes.ts<br/>valida con Zod]
  D --> E[board.repository.ts<br/>SQL parametrizado]
  E --> F[(PostgreSQL)]
  F --> E --> D --> C --> B --> A
```

La misma ruta se repite para `users`, `tags`, `strokes` y `board-tags`. La diferencia entre
funcionalidades es solo el modelo, el SQL y los códigos HTTP; el patrón es idéntico.

---

## 2. `db/migrations/002_lumina_model.sql`

**Propósito:** crear el modelo de datos de Lumina sin editar la migración `001`. Cada cambio a la base
entra como una migración nueva y numerada.

### 2.1 Tabla `users`

```sql
CREATE TABLE users (
  id         integer     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name       text        NOT NULL CHECK (char_length(name) BETWEEN 1 AND 80),
  email      text        NOT NULL UNIQUE CHECK (email ~ '^[^@ ]+@[^@ ]+\.[^@ ]+$'),
  created_at timestamptz NOT NULL DEFAULT now()
);
```

- `GENERATED ALWAYS AS IDENTITY` deja que PostgreSQL asigne el `id`; nadie puede inventarlo ni
  reutilizarlo.
- `PRIMARY KEY` obliga a que el identificador exista y sea único.
- `NOT NULL` impide nombres o correos vacíos.
- `UNIQUE` en `email` evita dos cuentas con el mismo correo; la API traduce esa violación a **409**.
- `CHECK` es una regla del motor: rechaza nombres de 0 u 81 caracteres y correos sin forma de correo.
  Aunque la API ya valida con Zod, la base también se protege si alguien escribe directamente en SQL.

### 2.2 Tabla `boards` y la relación con `users`

```sql
CREATE TABLE boards (
  id         integer     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  owner_id   integer     NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  title      text        NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),
  background text        NOT NULL DEFAULT '#FFFFFF' CHECK (background ~ '^#[0-9A-Fa-f]{6}$'),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
```

- `REFERENCES users (id)` es la **clave foránea**: una pizarra no puede tener un dueño inexistente.
- `ON DELETE CASCADE` define qué pasa al borrar al dueño: sus pizarras también se borran. Sin esta
  cláusula, PostgreSQL impediría borrar al usuario.
- `DEFAULT '#FFFFFF'` permite crear una pizarra sin enviar color.
- El `CHECK` con expresión regular exige el formato `#RRGGBB`, el mismo que valida Zod en el modelo.

### 2.3 Tabla `strokes`

```sql
CREATE TABLE strokes (
  id         integer      GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  board_id   integer      NOT NULL REFERENCES boards (id) ON DELETE CASCADE,
  position   integer      NOT NULL CHECK (position >= 0),
  tool       text         NOT NULL CHECK (tool IN ('pencil', 'highlighter', 'line', 'rectangle', 'ellipse', 'eraser')),
  points     jsonb        NOT NULL CHECK (jsonb_typeof(points) = 'array' AND points <> '[]'::jsonb),
  color      text         NOT NULL CHECK (color ~ '^#[0-9A-Fa-f]{6}$'),
  width      numeric(5,2) NOT NULL CHECK (width > 0 AND width <= 100),
  created_at timestamptz  NOT NULL DEFAULT now(),
  UNIQUE (board_id, position)
);
```

- `points` es `jsonb` porque un trazo tiene una cantidad variable de coordenadas; guardar una fila por
  punto sería más lento y no aporta nada aquí.
- `CHECK (jsonb_typeof(points) = 'array' ...)` exige un arreglo no vacío.
- `tool IN (...)` limita las herramientas a las que el editor sabe dibujar.
- `UNIQUE (board_id, position)` impide dos trazos en la misma posición de la misma pizarra. Esa
  restricción es la que hace segura la subconsulta que calcula la posición al insertar.
- `width numeric(5,2)` acepta decimales (por ejemplo `4.50`) y el repositorio lo convierte a `number`.

### 2.4 Tablas `tags` y `board_tags` (muchos a muchos)

```sql
CREATE TABLE tags (
  id         integer     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  name       text        NOT NULL UNIQUE CHECK (char_length(name) BETWEEN 1 AND 40),
  color      text        NOT NULL DEFAULT '#5B4BFF' CHECK (color ~ '^#[0-9A-Fa-f]{6}$'),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE board_tags (
  board_id   integer     NOT NULL REFERENCES boards (id) ON DELETE CASCADE,
  tag_id     integer     NOT NULL REFERENCES tags (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (board_id, tag_id)
);
```

- `tags.name` es `UNIQUE`: dos etiquetas no pueden llamarse igual.
- `board_tags` es la **tabla puente**. Una pizarra puede tener muchas etiquetas y una etiqueta puede
  estar en muchas pizarras.
- La `PRIMARY KEY (board_id, tag_id)` es **compuesta**: la pareja es única. Eso impide adjuntar dos
  veces la misma etiqueta a la misma pizarra.
- Los dos `ON DELETE CASCADE` limpian la tabla puente cuando se borra una pizarra o una etiqueta. No
  quedan relaciones huérfanas.

### 2.5 Índices

```sql
CREATE INDEX boards_owner_updated_idx ON boards (owner_id, updated_at DESC);
CREATE INDEX boards_title_idx ON boards (lower(title));
CREATE INDEX strokes_board_position_idx ON strokes (board_id, position);
CREATE INDEX board_tags_tag_idx ON board_tags (tag_id, board_id);
```

Cada índice responde a una consulta real de la aplicación:

| Índice | Consulta que acelera |
| --- | --- |
| `boards_owner_updated_idx` | Listar las pizarras de un usuario, las más recientes primero. |
| `boards_title_idx` | Buscar por título sin distinguir mayúsculas (`ILIKE`/`lower`). |
| `strokes_board_position_idx` | Cargar los trazos de una pizarra en orden. |
| `board_tags_tag_idx` | Encontrar las pizarras que comparten una etiqueta. |

### 2.6 Retirar la tabla de la plantilla

```sql
DROP TABLE IF EXISTS tasks;
```

La plantilla traía una tabla `tasks` de ejemplo. Se elimina **con una migración nueva**, nunca
editando `001_init.sql`. `IF EXISTS` hace que la migración se pueda aplicar aunque la tabla ya no
exista. Los archivos de `src/tasks` se conservan como referencia, pero el producto ya no los usa.

---

## 3. `db/seed.ts` · 10.000 registros reproducibles (H10.3)

**Propósito:** llenar la base con datos de prueba sin escribir 10.000 `INSERT` a mano. Usa
`generate_series` de PostgreSQL para que el trabajo ocurra dentro del motor y no en Node.js.

### 3.1 Empezar siempre desde cero

```ts
await client.query('TRUNCATE board_tags, strokes, tags, boards, users RESTART IDENTITY CASCADE');
```

- `TRUNCATE` vacía las tablas mucho más rápido que `DELETE`.
- El orden respeta las claves foráneas: primero las tablas hijas y al final las padres.
- `RESTART IDENTITY` reinicia los contadores, así los ids vuelven a empezar en 1.
- `CASCADE` permite truncar una tabla aunque otras dependan de ella.

### 3.2 Fórmulas en vez de `random()`

```ts
INSERT INTO boards (owner_id, title, background, created_at, updated_at)
SELECT ((n - 1) % $1::int) + 1,
       'Pizarra ' || lpad(n::text, 5, '0') || ' · ' ||
         (ARRAY['Ideas', 'Apuntes', 'Diagramas', 'Clases', 'Proyectos', 'Bosquejos'])[1 + (n % 6)],
       ...
FROM generate_series(1, $2::int) AS n
```

- `generate_series(1, 10000) AS n` produce las filas numeradas del 1 al 10.000.
- `((n - 1) % 25) + 1` reparte las pizarras entre los 25 usuarios sin salirse del rango.
- `lpad(n::text, 5, '0')` convierte `7` en `00007`, para que los títulos queden ordenados.
- Los arreglos eligen un valor según `n % cantidad`; no hay aleatoriedad.
- **Por qué importa:** dos personas que ejecuten `npm run seed` obtienen exactamente los mismos
  datos. Eso hace que las pruebas y las capturas sean repetibles.

### 3.3 Trazos y relación muchos a muchos

```ts
INSERT INTO strokes (board_id, position, tool, points, color, width)
SELECT b.id,
       s.position,
       (ARRAY['pencil', 'line', 'rectangle', 'ellipse'])[1 + ((b.id + s.position) % 4)],
       jsonb_build_array(
         jsonb_build_object('x', ..., 'y', ...),
         jsonb_build_object('x', ..., 'y', ...)
       ),
       ...
FROM boards b
CROSS JOIN generate_series(1, 2) AS s(position)
```

- `CROSS JOIN` combina cada pizarra con dos posiciones (`1` y `2`): 10.000 × 2 = 20.000 trazos.
- `jsonb_build_array` y `jsonb_build_object` construyen el JSON directamente en SQL, sin pasar los
  puntos por Node.js.
- Las coordenadas se dividen entre 100 para quedar entre `0` y `1`, el mismo rango que usa el editor.

```ts
INSERT INTO board_tags (board_id, tag_id)
SELECT b.id, ((b.id + g) % 8) + 1
FROM boards b
CROSS JOIN generate_series(0, 2) AS g
ON CONFLICT (board_id, tag_id) DO NOTHING
```

- Cada pizarra recibe tres etiquetas: 10.000 × 3 = 30.000 relaciones.
- `ON CONFLICT ... DO NOTHING` evita que una pareja repetida rompa la carga.

### 3.4 Confirmar o deshacer todo

```ts
await client.query('BEGIN');
// ... inserts ...
await client.query('COMMIT');
```

Todo el seed va en una transacción. Si un `INSERT` falla, `ROLLBACK` deja la base como estaba: no
quedan datos a medias.

---

## 4. `src/boards/board.model.ts` · el contrato de la entidad principal

**Propósito:** una sola fuente de verdad para lo que el cliente envía y lo que la API devuelve. Zod
valida en tiempo de ejecución; TypeScript valida en tiempo de compilación.

```ts
export const BoardInput = z.object({
  title: z.string().trim().min(1, 'El título es obligatorio').max(120, 'Máximo 120 caracteres'),
  ownerId: z.coerce.number().int().positive('Selecciona un usuario'),
  background: z.string().regex(BOARD_BACKGROUND, 'El fondo debe tener formato #RRGGBB').default('#FFFFFF'),
  tagIds: z
    .array(z.coerce.number().int().positive())
    .max(8, 'Máximo 8 etiquetas por pizarra')
    .refine((ids) => new Set(ids).size === ids.length, 'No repitas etiquetas')
    .default([]),
});

export type BoardInput = z.infer<typeof BoardInput>;
```

- `z.string().trim()` quita espacios antes de medir, así `"   "` no pasa como título válido.
- `z.coerce.number()` convierte el texto de un formulario o de la URL a número.
- `.default('#FFFFFF')` y `.default([])` completan los campos opcionales; el resto del código puede
  asumir que siempre existen.
- `.refine(...)` compara el tamaño del arreglo con el de un `Set`: si son distintos, hay repetidos.

```ts
export const BoardUpdate = BoardInput.omit({ ownerId: true }).partial();
```

- `omit` quita `ownerId`: cambiar de dueño no es una edición normal.
- `partial` vuelve opcionales todos los campos: es la base de `PATCH`.
- `PUT` y `PATCH` comparten este esquema; el repositorio conserva lo que no llega.

```ts
export const BoardQuery = z.object({
  search: z.string().trim().max(120).optional(),
  ownerId: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});
```

- Los parámetros de la URL siempre llegan como texto; `z.coerce` los convierte.
- `limit` tiene techo de 100 para que nadie pida toda la tabla en una sola respuesta.

El tipo `Board` describe la respuesta: incluye `ownerName`, `strokeCount` y `tags`, que no están en la
tabla `boards` pero la pantalla necesita. Se calculan en el repositorio.

---

## 5. `src/boards/board.repository.ts` · todo el SQL en un solo lugar

**Propósito:** ninguna ruta escribe SQL. El repositorio recibe el `pool`, ejecuta consultas
parametrizadas y traduce filas de PostgreSQL (`snake_case`) al formato de la API (`camelCase`).

### 5.1 Una consulta que trae todo lo que la pantalla necesita

```ts
const SELECT_BOARD = `
  SELECT b.id,
         b.owner_id,
         u.name AS owner_name,
         b.title,
         b.background,
         b.created_at,
         b.updated_at,
         (SELECT count(*)::int FROM strokes s WHERE s.board_id = b.id) AS stroke_count,
         COALESCE((
           SELECT json_agg(json_build_object('id', t.id, 'name', t.name, 'color', t.color) ORDER BY t.name)
           FROM board_tags bt
           JOIN tags t ON t.id = bt.tag_id
           WHERE bt.board_id = b.id
         ), '[]'::json) AS tags
  FROM boards b
  JOIN users u ON u.id = b.owner_id
`;
```

- `JOIN users` obtiene el nombre del dueño sin una segunda consulta.
- La subconsulta de `strokes` cuenta los trazos de esa pizarra.
- La subconsulta de `board_tags` + `tags` arma un arreglo JSON con las etiquetas.
- `COALESCE(..., '[]'::json)` devuelve un arreglo vacío cuando la pizarra no tiene etiquetas; así el
  frontend nunca recibe `null`.
- **Por qué una sola consulta:** evita el problema **N+1** (una consulta por pizarra y otra por cada
  etiqueta). Con 100 pizarras, este diseño sigue haciendo una sola llamada a la base.

### 5.2 Filtros sin concatenar texto

```ts
const { rows } = await pool.query<BoardRow>(
  `${SELECT_BOARD}
   WHERE ($1::text IS NULL OR b.title ILIKE '%' || $1 || '%')
     AND ($2::int IS NULL OR b.owner_id = $2)
   ORDER BY b.updated_at DESC, b.id DESC
   LIMIT $3`,
  [query.search?.trim() || null, query.ownerId ?? null, query.limit],
);
```

- `$1`, `$2` y `$3` son **parámetros**. PostgreSQL los trata como datos, nunca como código SQL; por
  eso un título con `'); DROP TABLE boards; --` se guarda como texto.
- `($1::text IS NULL OR ...)` permite que el mismo SQL sirva con y sin búsqueda. Si no hay búsqueda,
  se envía `null` y la condición se cumple.
- `ILIKE` busca sin distinguir mayúsculas.
- `ORDER BY updated_at DESC` muestra primero lo último que se editó.
- `LIMIT $3` también es un parámetro; no se interpola el número en el texto.

### 5.3 Transacción al crear

```ts
const client = await pool.connect();
try {
  await client.query('BEGIN');
  const { rows } = await client.query<{ id: number }>(
    `INSERT INTO boards (owner_id, title, background)
     VALUES ($1, $2, $3)
     RETURNING id`,
    [input.ownerId, input.title, input.background],
  );
  const id = rows[0]!.id;

  if (input.tagIds.length > 0) {
    await client.query(
      `INSERT INTO board_tags (board_id, tag_id)
       SELECT $1, tag_id FROM unnest($2::int[]) AS tag_id
       ON CONFLICT DO NOTHING`,
      [id, input.tagIds],
    );
  }

  await client.query('COMMIT');
  const board = await findById(id);
  ...
} catch (error) {
  await client.query('ROLLBACK');
  throw error;
} finally {
  client.release();
}
```

- Se pide un `client` al pool porque una transacción debe usar **la misma conexión** en todos sus
  pasos.
- `BEGIN` abre la transacción; `COMMIT` la confirma; `ROLLBACK` deshace todo si algo falla.
- `RETURNING id` devuelve el id generado sin una consulta extra.
- `unnest($2::int[])` convierte el arreglo de ids en filas y permite insertar todas las etiquetas en
  una sola consulta.
- `ON CONFLICT DO NOTHING` evita duplicados si llega la misma etiqueta dos veces.
- `finally { client.release(); }` devuelve la conexión al pool **siempre**, incluso si hubo error.
  Sin esto, el pool se queda sin conexiones.
- Después del `COMMIT` se llama a `findById` para devolver la pizarra completa (dueño, etiquetas y
  conteo), no solo lo que se insertó.

### 5.4 Actualización parcial

```ts
UPDATE boards
SET title = COALESCE($2, title),
    background = COALESCE($3, background),
    updated_at = now()
WHERE id = $1
```

- `COALESCE($2, title)` significa: si el cliente envió un título, úsalo; si envió `null`, conserva el
  anterior. Así `PATCH` puede cambiar solo un campo.
- `updated_at = now()` registra la edición y alimenta el orden de la lista.
- Si `rowCount` es 0, la pizarra no existe y la ruta responde **404**.
- Si llega `tagIds`, primero se borran las relaciones anteriores y luego se insertan las nuevas,
  dentro de la misma transacción.

### 5.5 Borrado

```ts
const { rowCount } = await pool.query('DELETE FROM boards WHERE id = $1', [id]);
return (rowCount ?? 0) > 0;
```

- Un solo `DELETE` parametrizado.
- Los trazos y las relaciones se borran solos por `ON DELETE CASCADE`.
- `rowCount` distingue entre “se borró” (204) y “no existía” (404).

---

## 6. `src/boards/board.routes.ts` · HTTP, validación y códigos

**Propósito:** cada ruta valida la entrada, llama al repositorio y responde con el código correcto.
No contiene SQL.

```ts
const IdParam = z.coerce.number().int().positive();

export function createBoardRouter(boards: BoardRepository, users: UserRepository, tags: TagRepository): Router {
```

- `IdParam` convierte `":id"` de texto a entero positivo. Un id inválido lanza `ZodError` y el
  manejador central responde **400**.
- El router recibe repositorios ya creados: eso es **inyección de dependencias**. En las pruebas se
  puede pasar otra base sin tocar el router.

```ts
router.get('/', async (req, res) => {
  const query = BoardQuery.parse(req.query);
  res.json(await boards.list(query));
});
```

- `BoardQuery.parse` valida `search`, `ownerId` y `limit`.
- Responde **200** con el arreglo de pizarras.

```ts
router.post('/', async (req, res) => {
  const input = BoardInput.parse(req.body);

  if (!(await users.findById(input.ownerId))) {
    res.status(400).json({ error: 'El usuario indicado no existe' });
    return;
  }
  if (!(await tagsExist(tags, input.tagIds))) {
    res.status(400).json({ error: 'Alguna etiqueta indicada no existe' });
    return;
  }

  res.status(201).json(await boards.create(input));
});
```

- Antes de tocar la tabla puente se comprueba que el dueño y las etiquetas existan. Así el error es
  un mensaje claro (**400**) en vez de una violación de clave foránea.
- Si todo está bien, **201 Created** con la pizarra completa.

```ts
const update = async (req: Request, res: Response): Promise<void> => {
  const id = IdParam.parse(req.params.id);
  const input = BoardUpdate.parse(req.body);
  ...
  const board = await boards.update(id, input);
  if (!board) {
    res.status(404).json({ error: 'Pizarra no encontrada' });
    return;
  }
  res.json(board);
};

router.put('/:id', update);
router.patch('/:id', update);
```

- `PUT` y `PATCH` comparten el mismo manejador porque el repositorio ya hace actualización parcial.
- Si el id no existe, **404**.

```ts
router.delete('/:id', async (req, res) => {
  const removed = await boards.remove(IdParam.parse(req.params.id));
  if (!removed) {
    res.status(404).json({ error: 'Pizarra no encontrada' });
    return;
  }
  res.status(204).end();
});
```

- **204 No Content** cuando se borra: no hay cuerpo que devolver.
- **404** cuando el id no existía.

| Método | Ruta | Éxito | Errores |
| --- | --- | --- | --- |
| GET | `/api/boards` | 200 | 400 si los filtros son inválidos |
| GET | `/api/boards/:id` | 200 | 400 id inválido · 404 no existe |
| POST | `/api/boards` | 201 | 400 datos, dueño o etiqueta inválidos |
| PUT / PATCH | `/api/boards/:id` | 200 | 400 · 404 |
| DELETE | `/api/boards/:id` | 204 | 400 · 404 |

---

## 7. `src/boards/board.api.ts` · el cliente del navegador

**Propósito:** centralizar las llamadas `fetch` de pizarras. La vista no arma URLs ni cabeceras.

```ts
list: (query: Partial<BoardQuery> = {}) => {
  const params = new URLSearchParams();
  if (query.search) params.set('search', query.search);
  if (query.ownerId) params.set('ownerId', String(query.ownerId));
  if (query.limit) params.set('limit', String(query.limit));
  const suffix = params.size > 0 ? `?${params.toString()}` : '';
  return request<Board[]>(`/boards${suffix}`);
},
```

- `URLSearchParams` codifica los valores (espacios, tildes, `&`), así la URL siempre es válida.
- Solo agrega los filtros que existen; no envía `undefined`.

```ts
create: (input: BoardInput) =>
  request<Board>('/boards', { method: 'POST', body: JSON.stringify(input) }),

update: (id: number, input: BoardUpdate) =>
  request<Board>(`/boards/${id}`, { method: 'PATCH', body: JSON.stringify(input) }),

remove: (id: number) => request<void>(`/boards/${id}`, { method: 'DELETE' }),
```

- `request` (de `src/shared/http-client.ts`) antepone `/api`, envía JSON y convierte una respuesta
  no exitosa en un `Error` con el mensaje de Zod o de la API.
- `remove` usa `void` porque un **204** no trae cuerpo.

---

## 8. `src/boards/board.view.ts` · la pantalla principal

**Propósito:** listar, buscar, filtrar, crear, abrir, guardar y borrar pizarras. Compone las demás
funcionalidades: usuarios (selector de dueño), etiquetas (selector), trazos (lienzo) y `board_tags`
(relación).

```ts
const editor: StrokeEditor = createStrokeEditor({
  canvas,
  boardId: 0,
  background: '#FFFFFF',
  onError: (message) => setSaveStatus(message, true),
  onCountChange: () => updateEditorMeta(),
});
```

- La vista no dibuja directamente: delega en `createStrokeEditor`.
- `onError` y `onCountChange` son **callbacks**: el editor avisa cuando algo falla o cambia el número
  de trazos, y la pantalla actualiza el estado.

```ts
searchInput.addEventListener('input', () => {
  window.clearTimeout(searchTimer);
  searchTimer = window.setTimeout(() => void loadBoards(), 250);
});
```

- **Debounce:** espera 250 ms desde la última tecla antes de consultar la API. Evita una petición por
  cada letra.
- `void` indica que no se espera la promesa en el listener; los errores se manejan dentro de
  `loadBoards`.

```ts
form.addEventListener('submit', (event) => {
  event.preventDefault();
  void (async () => {
    showFormError('');
    const title = newTitle.value.trim();
    const ownerId = Number(newOwner.value);
    if (!title) { showFormError('El título es obligatorio'); return; }
    ...
    const created = await boardApi.create({ title, ownerId, background: newBackground.value, tagIds: readSelectedTagIds(newTags) });
    ...
  })();
});
```

- `preventDefault` evita que el navegador recargue la página.
- La validación en el cliente da un mensaje inmediato; la validación real la hace Zod en la API.
- Después de crear, se recarga la lista y se abre el editor de la pizarra nueva.

```ts
async function saveBoard(): Promise<void> {
  ...
  await boardApi.update(activeBoard.id, { title, background: boardBackground.value });
  await syncBoardTags(activeBoard.id, readSelectedTagIds(editorTags));
  const updated = await boardApi.find(activeBoard.id);
  ...
}
```

- Primero se actualizan título y fondo; luego se sincronizan las etiquetas; al final se vuelve a leer
  la pizarra para mostrar los datos ya guardados.
- `syncBoardTags` compara lo que había con lo elegido y solo adjunta o separa lo que cambió.

```ts
document.querySelectorAll<HTMLButtonElement>('[data-tool]').forEach((button) => {
  button.addEventListener('click', () => {
    const tool = button.dataset.tool;
    if (!tool) return;
    editor.setTool(tool as Parameters<StrokeEditor['setTool']>[0]);
    ...
  });
});
```

- Los botones usan `data-tool`; un solo listener sirve para las 6 herramientas.
- `Parameters<StrokeEditor['setTool']>[0]` obtiene el tipo exacto que acepta `setTool` sin repetirlo.

---

## 9. `src/strokes/` · guardar y volver a dibujar

### 9.1 `stroke.model.ts`

```ts
export const STROKE_TOOLS = ['pencil', 'highlighter', 'line', 'rectangle', 'ellipse', 'eraser'] as const;

export const Point = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
});

export const StrokeInput = z.object({
  boardId: z.coerce.number().int().positive(),
  tool: z.enum(STROKE_TOOLS),
  points: z.array(Point).min(1, 'El trazo necesita al menos un punto').max(2_000),
  color: z.string().regex(STROKE_COLOR, 'El color debe tener formato #RRGGBB'),
  width: z.coerce.number().positive('El grosor debe ser mayor que 0').max(100),
});
```

- Las coordenadas se guardan **normalizadas** entre 0 y 1. Así el dibujo se adapta a cualquier tamaño
  de pantalla y el PNG se puede exportar a otra resolución.
- `z.enum(STROKE_TOOLS)` usa la misma lista que el editor y la base.
- `max(2_000)` evita que un trazo con millones de puntos sature la API.

### 9.2 `stroke.repository.ts` · la posición la calcula el servidor

```ts
INSERT INTO strokes (board_id, position, tool, points, color, width)
VALUES (
  $1,
  (SELECT COALESCE(MAX(position) + 1, 0) FROM strokes WHERE board_id = $1),
  $2,
  $3::jsonb,
  $4,
  $5
)
RETURNING ${COLUMNS}
```

- El cliente no envía `position`: si lo hiciera, dos personas dibujando a la vez podrían repetirla.
- La subconsulta toma el máximo actual y suma 1; si no hay trazos, empieza en 0.
- `$3::jsonb` le dice a PostgreSQL que el texto JSON es un documento JSONB.
- El `UNIQUE (board_id, position)` de la tabla es la red de seguridad final.
- `width` llega como `string` desde `pg` porque es `numeric`; `Number(row.width)` lo convierte.

### 9.3 `stroke.routes.ts`

- `GET /api/strokes?boardId=1` valida `boardId` y devuelve los trazos ordenados.
- `POST /api/strokes` valida el cuerpo y responde **201**.
- `DELETE /api/strokes/by-board/:boardId` limpia el lienzo; responde **204** aunque no hubiera trazos.
- `DELETE /api/strokes/:id` responde **204** o **404**.

> `by-board` se declara antes de `/:id` para que Express no interprete la palabra `by-board` como un
> id. Es un detalle de orden de rutas que conviene poder explicar.

### 9.4 `stroke.view.ts` · canvas 2D

```ts
function drawStroke(ctx, stroke, width, height, background): void {
  ...
  ctx.strokeStyle = stroke.tool === 'eraser' ? background : stroke.color;
  ctx.lineWidth = stroke.tool === 'highlighter' ? stroke.width * 3 : stroke.width;
  if (stroke.tool === 'highlighter') ctx.globalAlpha = 0.35;
  ...
}
```

- El **borrador** no borra píxeles: dibuja con el color del fondo. Así funciona igual si el fondo es
  blanco, crema u oscuro.
- El **resaltador** es más grueso y semitransparente.
- Rectángulo y elipse usan la primera y la última coordenada; lápiz y resaltador unen todos los puntos.

```ts
const rect = canvas.getBoundingClientRect();
const ratio = window.devicePixelRatio || 1;
canvas.width = Math.round(cssWidth * ratio);
canvas.height = Math.round(cssHeight * ratio);
ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
```

- El canvas tiene dos tamaños: el CSS (lo que se ve) y el de píxeles reales.
- `devicePixelRatio` evita que el dibujo se vea borroso en pantallas retina.
- `setTransform` hace que el resto del código trabaje en coordenadas CSS.

```ts
async function endStroke(event: PointerEvent): Promise<void> {
  if (!current) return;
  if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
  const draft = current;
  current = null;
  await saveDraft(draft);
}
```

- `pointerdown` empieza el trazo, `pointermove` agrega puntos y `pointerup` lo guarda.
- `setPointerCapture` permite seguir dibujando aunque el puntero salga del canvas.
- Solo se envía a la API cuando el trazo termina: no se hace una petición por cada punto.

```ts
async undo() {
  const last = strokes[strokes.length - 1];
  if (!last) return;
  await strokeApi.remove(last.id);
  strokes.pop();
  redoStack.push({ ...last });
  ...
}
```

- **Deshacer** borra el último trazo en la base y lo guarda en una pila de rehacer.
- **Rehacer** vuelve a crearlo con `POST`.
- **Limpiar** borra todos los trazos de la pizarra con `removeByBoard`.
- `exportPng` dibuja los trazos en un canvas de 1600 × 1000 y descarga el resultado; no se sube nada
  al servidor.

---

## 10. `src/users/`, `src/tags/` y `src/board_tags/`

### 10.1 Usuarios

```ts
export const UserInput = z.object({
  name: z.string().trim().min(1, 'El nombre es obligatorio').max(80, 'Máximo 80 caracteres'),
  email: z.string().trim().toLowerCase().email('El correo no es válido').max(160),
});
```

- `toLowerCase()` normaliza el correo antes de guardarlo: `ANA@...` y `ana@...` son la misma persona.
- El `UNIQUE` de la tabla y el código **409** del manejador central completan la protección.
- `GET /api/users`, `GET /api/users/:id` y `POST /api/users`.

### 10.2 Etiquetas

- `TagInput` exige nombre de 1 a 40 caracteres y color `#RRGGBB` (violeta por defecto).
- `findManyByIds` usa `WHERE id = ANY($1::int[])` para validar varias etiquetas en una sola consulta.
- `GET /api/tags`, `POST /api/tags` y `DELETE /api/tags/:id`.

### 10.3 Relación muchos a muchos

```ts
async attach(boardId: number, tagId: number): Promise<boolean> {
  const { rowCount } = await pool.query(
    `INSERT INTO board_tags (board_id, tag_id)
     VALUES ($1, $2)
     ON CONFLICT (board_id, tag_id) DO NOTHING`,
    [boardId, tagId],
  );
  return (rowCount ?? 0) > 0;
}
```

- `ON CONFLICT` evita el error si la pareja ya existía; la ruta responde **200** en ese caso y **201**
  si de verdad se adjuntó.
- `detach` borra la pareja exacta; **204** si existía, **404** si no.
- En el frontend, `syncBoardTags` calcula la diferencia entre lo que había y lo elegido y solo llama a
  `attach`/`detach` para los cambios.

---

## 11. `src/app/create-app.ts` · ensamblar la API

**Propósito:** montar los routers, traducir errores y servir el frontend construido.

```ts
const pgCode = (error as { code?: string }).code;
if (pgCode === '23505') {
  res.status(409).json({ error: 'Ese valor ya existe (UNIQUE)' });
  return;
}
if (pgCode === '23503') {
  res.status(400).json({ error: 'La referencia indicada no existe (FOREIGN KEY)' });
  return;
}
```

- `23505` es el código de PostgreSQL para `UNIQUE`; `23503`, para `FOREIGN KEY`.
- Traducirlos evita un **500** genérico y da un mensaje entendible.
- El `ZodError` se responde como **400** con la lista de `issues`.
- Cualquier otro error se registra con `logger.error` y al cliente solo le llega un mensaje genérico.

```ts
const users = createUserRepository(pool);
const tags = createTagRepository(pool);

app.use('/api/users', createUserRouter(users));
app.use('/api/tags', createTagRouter(tags));
app.use('/api/boards', createBoardRouter(createBoardRepository(pool), users, tags));
app.use('/api/strokes', createStrokeRouter(createStrokeRepository(pool)));
app.use('/api/board-tags', createBoardTagRouter(createBoardTagRepository(pool)));
```

- Una línea por funcionalidad: si mañana se agrega `src/comments`, se agrega su router aquí.
- `boards` recibe además los repositorios de usuarios y etiquetas porque necesita validar referencias.
- El `pool` se crea una vez en `server.ts` y se comparte; no se abre una conexión por petición.

```ts
if (existsSync(webDist)) {
  app.use(express.static(webDist));
  app.get(/^\/(?!api\/).*/, (_req, res) => {
    res.sendFile(path.join(webDist, 'index.html'));
  });
}
```

- En desarrollo, Vite sirve el frontend y hace proxy de `/api`.
- En producción, el mismo Express sirve `dist/web`. La expresión regular excluye `/api/` para que una
  ruta desconocida de la API siga dando **404 JSON** y no el HTML.

## 12. `src/app/web/main.ts`

```ts
import { startBoardView } from '../../boards/board.view.ts';

startBoardView();
```

- El punto de entrada del frontend solo arranca la pantalla. No contiene lógica de negocio.
- Si mañana hay más pantallas, se arrancan aquí según la ruta.

---

## 13. Pruebas del Sprint 2

### 13.1 Unitarias · `tests/unit/models.test.ts`

```ts
it('acepta una pizarra válida y aplica los valores por defecto', () => {
  const result = BoardInput.safeParse({ title: '  Mis ideas  ', ownerId: '3' });
  expect(result.success).toBe(true);
  if (!result.success) return;
  expect(result.data).toEqual({
    title: 'Mis ideas',
    ownerId: 3,
    background: '#FFFFFF',
    tagIds: [],
  });
});
```

- `safeParse` no lanza: devuelve `{ success, data }` o `{ success, error }`, ideal para probar.
- La prueba comprueba el recorte de espacios, la conversión de `'3'` a `3` y los valores por defecto.
- No necesita base de datos: son pruebas rápidas de la capa de contrato.

También se prueba que se rechacen títulos vacíos, etiquetas repetidas, colores mal escritos,
herramientas desconocidas y coordenadas fuera de `0..1`.

### 13.2 Integración · `tests/integration/boards.api.test.ts`

- Usa **Supertest** contra la app real y un PostgreSQL real (`TEST_DATABASE_URL`).
- `beforeEach` trunca las tablas y crea un usuario y dos etiquetas: cada prueba empieza limpia.
- Cubre listar, ver, crear, filtrar por búsqueda y dueño, editar, borrar, datos inválidos, trazos y la
  tabla puente.

```ts
it('no permite inyección SQL en el título: se guarda como texto', async () => {
  const malicious = "x'); DROP TABLE boards; --";
  const res = await request(app).post('/api/boards').send({ title: malicious, ownerId });
  expect(res.status).toBe(201);
  expect(res.body.title).toBe(malicious);
  expect((await request(app).get('/api/boards')).body).toHaveLength(1);
});
```

- La prueba no solo espera que no falle: comprueba que el texto malicioso se guardó **como texto** y
  que la tabla sigue existiendo.
- Es la evidencia directa de que el SQL parametrizado funciona.

### 13.3 E2E · `tests/e2e/boards.spec.ts`

- Playwright abre un navegador real.
- La primera prueba crea un usuario por API, entra a `/`, crea una pizarra, comprueba que el editor se
  abre y la borra.
- La segunda comprueba que un título vacío muestra “El título es obligatorio”.

---

## 14. Preguntas que te pueden hacer en la defensa

**¿Por qué no usas un ORM?**
Porque la materia exige SQL escrito a mano. Además, así se ve exactamente qué consulta se ejecuta y
cómo se parametriza, que es lo que se evalúa en seguridad.

**¿Cómo evitas la inyección SQL?**
Nunca se concatena texto del usuario dentro de la consulta. Todo valor viaja como parámetro (`$1`,
`$2`…) y PostgreSQL lo trata como dato. La prueba con `DROP TABLE` lo demuestra.

**¿Por qué `board_tags` es una tabla aparte?**
Porque la relación es muchos a muchos. Si las etiquetas fueran una columna de `boards`, no se podría
reutilizar una etiqueta en varias pizarras ni consultar “todas las pizarras con esta etiqueta”.

**¿Qué pasa si se borra un usuario?**
`ON DELETE CASCADE` borra sus pizarras; al borrar una pizarra se borran sus trazos y sus relaciones
con etiquetas. La base no deja registros huérfanos.

**¿Por qué las coordenadas están entre 0 y 1?**
Para que un trazo guardado se vea igual en un móvil, en un portátil y en el PNG exportado. La posición
se multiplica por el tamaño real del lienzo al dibujar.

**¿Por qué el seed es reproducible?**
Porque usa `generate_series` y fórmulas basadas en el número de fila, no `random()`. Dos ejecuciones
producen los mismos datos.

**¿Qué diferencia hay entre PUT y PATCH aquí?**
Ambos comparten el mismo manejador y el repositorio usa `COALESCE`: los campos que no llegan conservan
su valor. `PATCH` es el que usa el frontend porque envía solo lo que cambió.

**¿Dónde se valida la entrada?**
En dos capas: Zod en la API (mensaje claro y **400**) y `CHECK`/`UNIQUE`/`FOREIGN KEY` en PostgreSQL
(protección final aunque alguien escriba directo en la base).

---

## 15. Cómo ejecutar y verificar

```bash
docker compose up -d      # PostgreSQL en el puerto 5433
npm run db:reset          # aplica 001 + 002 desde cero
npm run seed              # 10.000 pizarras y datos relacionados
npm run dev               # API + frontend en desarrollo
npm run check             # lint + tipos + pruebas unitarias
npm run test:integration  # API contra PostgreSQL real
npm run test:e2e          # navegador real con Playwright
npm run build             # frontend de producción en dist/web
```

Resultados esperados:

- `npm run check`: 27 pruebas unitarias en verde (16 `todo` de las estructuras que escribe el
  estudiante).
- `npm run test:integration`: 10 pruebas en verde.
- `npm run test:e2e`: 2 pruebas en verde.
- `npm run build`: `dist/web/index.html`, un CSS y un JS con hash.

> Las pruebas de `src/tasks` se conservan como referencia de la plantilla, pero están excluidas de la
> ejecución automática en `vitest.config.ts` y `playwright.config.ts` porque la tabla `tasks` y la
> pantalla de tareas ya no forman parte de Lumina.
