// Rutas HTTP de trazos.
//   GET    /api/strokes?boardId=1   200 trazos de una pizarra
//   POST   /api/strokes             201 · 400
//   DELETE /api/strokes/:id         204 · 404
//   DELETE /api/strokes/by-board/:boardId  204 (limpiar el lienzo)
import { Router } from 'express';
import { z } from 'zod';
import { StrokeInput } from './stroke.model.ts';
import type { StrokeRepository } from './stroke.repository.ts';
import type { OperationLog } from '../shared/operation-log.ts';

const IdParam = z.coerce.number().int().positive();
const BoardQuery = z.object({ boardId: z.coerce.number().int().positive() });

export function createStrokeRouter(strokes: StrokeRepository, operationLog?: OperationLog): Router {
  const router = Router();

  router.get('/', async (req, res) => {
    const { boardId } = BoardQuery.parse(req.query);
    res.json(await strokes.listByBoard(boardId));
  });

  router.post('/', async (req, res) => {
    const input = StrokeInput.parse(req.body);
    const created = await strokes.create(input);
    await operationLog?.write({ action: 'create', entity: 'stroke', id: created.id, detail: `board=${created.boardId}` });
    res.status(201).json(created);
  });

  router.delete('/by-board/:boardId', async (req, res) => {
    const boardId = IdParam.parse(req.params.boardId);
    await strokes.removeByBoard(boardId);
    await operationLog?.write({ action: 'clear', entity: 'strokes', detail: `board=${boardId}` });
    res.status(204).end();
  });

  router.delete('/:id', async (req, res) => {
    const id = IdParam.parse(req.params.id);
    const removed = await strokes.remove(id);
    if (!removed) {
      res.status(404).json({ error: 'Trazo no encontrado' });
      return;
    }
    await operationLog?.write({ action: 'delete', entity: 'stroke', id });
    res.status(204).end();
  });

  return router;
}
