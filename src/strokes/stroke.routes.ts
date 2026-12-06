// Rutas HTTP de trazos.
//   GET    /api/strokes?boardId=1   200 trazos de una pizarra
//   POST   /api/strokes             201 · 400
//   DELETE /api/strokes/:id         204 · 404
//   DELETE /api/strokes/by-board/:boardId  204 (limpiar el lienzo)
import { Router } from 'express';
import { z } from 'zod';
import { StrokeInput } from './stroke.model.ts';
import type { StrokeRepository } from './stroke.repository.ts';

const IdParam = z.coerce.number().int().positive();
const BoardQuery = z.object({ boardId: z.coerce.number().int().positive() });

export function createStrokeRouter(strokes: StrokeRepository): Router {
  const router = Router();

  router.get('/', async (req, res) => {
    const { boardId } = BoardQuery.parse(req.query);
    res.json(await strokes.listByBoard(boardId));
  });

  router.post('/', async (req, res) => {
    const input = StrokeInput.parse(req.body);
    res.status(201).json(await strokes.create(input));
  });

  router.delete('/by-board/:boardId', async (req, res) => {
    const boardId = IdParam.parse(req.params.boardId);
    await strokes.removeByBoard(boardId);
    res.status(204).end();
  });

  router.delete('/:id', async (req, res) => {
    const removed = await strokes.remove(IdParam.parse(req.params.id));
    if (!removed) {
      res.status(404).json({ error: 'Trazo no encontrado' });
      return;
    }
    res.status(204).end();
  });

  return router;
}
