// Rutas HTTP de la relación pizarra-etiqueta (muchos a muchos).
//   GET    /api/board-tags?boardId=1        200 relaciones de una pizarra
//   POST   /api/board-tags                  201 adjunta (200 si ya estaba)
//   DELETE /api/board-tags/:boardId/:tagId  204 · 404
import { Router } from 'express';
import { z } from 'zod';
import { BoardTagInput } from './board-tag.model.ts';
import type { BoardTagRepository } from './board-tag.repository.ts';

const BoardQuery = z.object({ boardId: z.coerce.number().int().positive() });
const Params = z.object({
  boardId: z.coerce.number().int().positive(),
  tagId: z.coerce.number().int().positive(),
});

export function createBoardTagRouter(boardTags: BoardTagRepository): Router {
  const router = Router();

  router.get('/', async (req, res) => {
    const { boardId } = BoardQuery.parse(req.query);
    res.json(await boardTags.listByBoard(boardId));
  });

  router.post('/', async (req, res) => {
    const input = BoardTagInput.parse(req.body);
    const attached = await boardTags.attach(input.boardId, input.tagId);
    res.status(attached ? 201 : 200).json({ boardId: input.boardId, tagId: input.tagId, attached });
  });

  router.delete('/:boardId/:tagId', async (req, res) => {
    const { boardId, tagId } = Params.parse(req.params);
    const removed = await boardTags.detach(boardId, tagId);
    if (!removed) {
      res.status(404).json({ error: 'La pizarra no tiene esa etiqueta' });
      return;
    }
    res.status(204).end();
  });

  return router;
}
