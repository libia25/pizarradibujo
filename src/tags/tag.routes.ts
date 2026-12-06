// Rutas HTTP de etiquetas.
//   GET    /api/tags       200 lista
//   POST   /api/tags       201 · 400 · 409 si el nombre se repite
//   DELETE /api/tags/:id   204 · 404
import { Router } from 'express';
import { z } from 'zod';
import { TagInput } from './tag.model.ts';
import type { TagRepository } from './tag.repository.ts';

const IdParam = z.coerce.number().int().positive();

export function createTagRouter(tags: TagRepository): Router {
  const router = Router();

  router.get('/', async (_req, res) => {
    res.json(await tags.list());
  });

  router.post('/', async (req, res) => {
    const input = TagInput.parse(req.body);
    res.status(201).json(await tags.create(input));
  });

  router.delete('/:id', async (req, res) => {
    const removed = await tags.remove(IdParam.parse(req.params.id));
    if (!removed) {
      res.status(404).json({ error: 'Etiqueta no encontrada' });
      return;
    }
    res.status(204).end();
  });

  return router;
}
