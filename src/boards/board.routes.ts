// Rutas HTTP de la entidad principal: pizarras (H5.1).
//
//   GET    /api/boards        200 lista (filtros: ?search=&ownerId=&limit=)
//   GET    /api/boards/:id    200 · 404
//   POST   /api/boards        201 · 400
//   PUT    /api/boards/:id    200 · 400 · 404
//   PATCH  /api/boards/:id    200 · 400 · 404
//   DELETE /api/boards/:id    204 · 404
//
// Cada ruta valida la entrada con Zod y delega el SQL al repositorio.
import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import type { TagRepository } from '../tags/tag.repository.ts';
import type { UserRepository } from '../users/user.repository.ts';
import { BoardInput, BoardQuery, BoardUpdate } from './board.model.ts';
import type { BoardRepository } from './board.repository.ts';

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
): Router {
  const router = Router();

  router.get('/', async (req, res) => {
    const query = BoardQuery.parse(req.query);
    res.json(await boards.list(query));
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

    res.status(201).json(await boards.create(input));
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
    res.json(board);
  };

  router.put('/:id', update);
  router.patch('/:id', update);

  router.delete('/:id', async (req, res) => {
    const removed = await boards.remove(IdParam.parse(req.params.id));
    if (!removed) {
      res.status(404).json({ error: 'Pizarra no encontrada' });
      return;
    }
    res.status(204).end();
  });

  return router;
}
