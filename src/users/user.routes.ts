// Rutas HTTP de usuarios.
//   GET  /api/users       200 lista
//   GET  /api/users/:id   200 · 404
//   POST /api/users       201 · 400 · 409 si el correo ya existe
import { Router } from 'express';
import { z } from 'zod';
import { UserInput } from './user.model.ts';
import type { UserRepository } from './user.repository.ts';

const IdParam = z.coerce.number().int().positive();

export function createUserRouter(users: UserRepository): Router {
  const router = Router();

  router.get('/', async (_req, res) => {
    res.json(await users.list());
  });

  router.get('/:id', async (req, res) => {
    const user = await users.findById(IdParam.parse(req.params.id));
    if (!user) {
      res.status(404).json({ error: 'Usuario no encontrado' });
      return;
    }
    res.json(user);
  });

  router.post('/', async (req, res) => {
    const input = UserInput.parse(req.body);
    res.status(201).json(await users.create(input));
  });

  return router;
}
