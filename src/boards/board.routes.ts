// Rutas HTTP de la entidad principal: pizarras (H5.1).
//
//   GET    /api/boards        200 lista (filtros: ?search=&ownerId=&limit=)
//   GET    /api/boards/:id    200 · 404
//   POST   /api/boards        201 · 400
//   PUT    /api/boards/:id    200 · 400 · 404
//   PATCH  /api/boards/:id    200 · 400 · 404
//   DELETE /api/boards/:id    204 · 404
//   GET    /api/boards/export.csv  200 CSV (H5.3)
//   POST   /api/boards/import      201 importa CSV (H5.3)
//
// Cada ruta valida la entrada con Zod y delega el SQL al repositorio.
import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import type { TagRepository } from '../tags/tag.repository.ts';
import type { UserRepository } from '../users/user.repository.ts';
import { BoardInput, BoardQuery, BoardUpdate } from './board.model.ts';
import type { BoardRepository } from './board.repository.ts';
import type { OperationLog } from '../shared/operation-log.ts';
import { parseCsv, toCsv } from '../shared/csv.ts';
import { HashTable } from '../shared/structures/hash-table.ts';
import { Queue } from '../shared/structures/queue.ts';

const IdParam = z.coerce.number().int().positive();

/** Comprueba que todos los ids de etiquetas existan antes de tocar la tabla puente. */
async function tagsExist(tags: TagRepository, tagIds: number[]): Promise<boolean> {
  if (tagIds.length === 0) return true;
  const found = await tags.findManyByIds(tagIds);
  return found.length === tagIds.length;
}

export function createBoardRouter(
  boards: BoardRepository,
  users: UserRepository,
  tags: TagRepository,
  operationLog?: OperationLog,
): Router {
  const router = Router();

  router.get('/', async (req, res) => {
    const query = BoardQuery.parse(req.query);
    res.json(await boards.list(query));
  });

  // H5.3: exporta pizarras a CSV para reporte/carga masiva.
  router.get('/export.csv', async (req, res) => {
    const query = BoardQuery.parse({ ...req.query, limit: req.query.limit ?? 100 });
    const rows = await boards.list(query);
    const csv = toCsv(
      rows.map((b) => ({
        id: String(b.id),
        title: b.title,
        ownerEmail: b.ownerEmail,
        ownerId: String(b.ownerId),
        background: b.background,
        tags: b.tags.map((t) => t.name).join('|'),
        strokeCount: String(b.strokeCount),
        updatedAt: b.updatedAt,
      })),
      ['id', 'title', 'ownerId', 'ownerEmail', 'background', 'tags', 'strokeCount', 'updatedAt'],
    );
    await operationLog?.write({ action: 'export', entity: 'boards', detail: `${rows.length} rows` });
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="lumina-boards.csv"');
    res.send(csv);
  });

  // H5.3: importa pizarras desde CSV.
  // Usa HashTable para resolver ownerEmail->id y nombre de etiqueta->id en O(1) promedio,
  // y una Queue para procesar las filas en orden FIFO.
  router.post('/import', async (req, res) => {
    const raw = typeof req.body === 'string' ? req.body : '';
    const rows = parseCsv(raw);
    if (rows.length === 0) {
      res.status(400).json({ error: 'El CSV está vacío o no tiene filas' });
      return;
    }

    // Índices por clave para búsqueda rápida (H3.4).
    const userByEmail = new HashTable<number>();
    for (const u of await users.list()) userByEmail.set(u.email.toLowerCase(), u.id);

    const tagByName = new HashTable<number>();
    for (const t of await tags.list()) tagByName.set(t.name.toLowerCase(), t.id);

    // Cola FIFO: procesamos filas en el mismo orden en que llegaron (H3.3).
    const queue = new Queue<{ title: string; ownerId: number; background: string; tagIds: number[] }>();
    const errors: string[] = [];

    rows.forEach((row, index) => {
      const title = (row.title ?? '').trim();
      const ownerEmail = (row.ownerEmail ?? row.email ?? '').trim().toLowerCase();
      const ownerIdRaw = (row.ownerId ?? '').trim();
      const background = (row.background ?? '#FFFFFF').trim() || '#FFFFFF';
      const tagNames = (row.tags ?? '')
        .split('|')
        .map((s) => s.trim())
        .filter(Boolean);

      if (!title) {
        errors.push(`Fila ${index + 2}: falta el título`);
        return;
      }

      // Resolvemos dueño por email (hash) o por id directo.
      let ownerId = ownerIdRaw ? Number(ownerIdRaw) : undefined;
      if ((!ownerId || !Number.isFinite(ownerId)) && ownerEmail) {
        ownerId = userByEmail.get(ownerEmail);
      }
      if (!ownerId || !Number.isFinite(ownerId)) {
        errors.push(`Fila ${index + 2}: no se encontró el usuario (${ownerEmail || ownerIdRaw || 'vacío'})`);
        return;
      }

      const tagIds: number[] = [];
      let tagsOk = true;
      for (const name of tagNames) {
        const id = tagByName.get(name.toLowerCase());
        if (id === undefined) {
          errors.push(`Fila ${index + 2}: no existe la etiqueta "${name}"`);
          tagsOk = false;
          break;
        }
        if (!tagIds.includes(id)) tagIds.push(id);
      }
      if (!tagsOk) return;

      // Validamos con el mismo esquema de la app.
      const parsed = BoardInput.safeParse({ title, ownerId, background, tagIds });
      if (!parsed.success) {
        errors.push(`Fila ${index + 2}: ${parsed.error.issues[0]?.message ?? 'datos inválidos'}`);
        return;
      }
      queue.enqueue(parsed.data);
    });

    const created: Array<{ id: number; title: string }> = [];
    // Desencolamos en orden FIFO hasta vaciar la cola.
    while (queue.size > 0) {
      const item = queue.dequeue();
      if (!item) break;
      const board = await boards.create(item);
      created.push({ id: board.id, title: board.title });
      await operationLog?.write({ action: 'import', entity: 'board', id: board.id });
    }

    res.status(201).json({ imported: created.length, created, errors, total: rows.length });
  });

  router.get('/:id', async (req, res) => {
    const board = await boards.findById(IdParam.parse(req.params.id));
    if (!board) {
      res.status(404).json({ error: 'Pizarra no encontrada' });
      return;
    }
    res.json(board);
  });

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

    const created = await boards.create(input);
    await operationLog?.write({ action: 'create', entity: 'board', id: created.id });
    res.status(201).json(created);
  });

  // PUT y PATCH comparten la misma actualización parcial: el repositorio usa
  // COALESCE, así los campos que no llegan conservan su valor anterior.
  const update = async (req: Request, res: Response): Promise<void> => {
    const id = IdParam.parse(req.params.id);
    const input = BoardUpdate.parse(req.body);

    if (input.tagIds !== undefined && !(await tagsExist(tags, input.tagIds))) {
      res.status(400).json({ error: 'Alguna etiqueta indicada no existe' });
      return;
    }

    const board = await boards.update(id, input);
    if (!board) {
      res.status(404).json({ error: 'Pizarra no encontrada' });
      return;
    }
    await operationLog?.write({ action: 'update', entity: 'board', id: board.id });
    res.json(board);
  };

  router.put('/:id', update);
  router.patch('/:id', update);

  router.delete('/:id', async (req, res) => {
    const id = IdParam.parse(req.params.id);
    const removed = await boards.remove(id);
    if (!removed) {
      res.status(404).json({ error: 'Pizarra no encontrada' });
      return;
    }
    await operationLog?.write({ action: 'delete', entity: 'board', id });
    res.status(204).end();
  });

  return router;
}




