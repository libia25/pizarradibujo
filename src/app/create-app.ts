// Arma la aplicación Express: conecta las rutas de cada funcionalidad del producto.
// Recibe sus dependencias (el pool de la base de datos) en lugar de crearlas: así las
// pruebas de integración pueden pasar la base de pruebas.
import { existsSync } from 'node:fs';
import path from 'node:path';
import express, { type ErrorRequestHandler } from 'express';
import { ZodError } from 'zod';
import { createBoardRepository } from '../boards/board.repository.ts';
import { createBoardRouter } from '../boards/board.routes.ts';
import { createBoardTagRepository } from '../board_tags/board-tag.repository.ts';
import { createBoardTagRouter } from '../board_tags/board-tag.routes.ts';
import type { Pool } from '../shared/db.ts';
import { logger } from '../shared/logger.ts';
import { createStrokeRepository } from '../strokes/stroke.repository.ts';
import { createStrokeRouter } from '../strokes/stroke.routes.ts';
import { createTagRepository } from '../tags/tag.repository.ts';
import { createTagRouter } from '../tags/tag.routes.ts';
import { createUserRepository } from '../users/user.repository.ts';
import { createUserRouter } from '../users/user.routes.ts';
import type { OperationLog } from '../shared/operation-log.ts';

const webDist = path.resolve(import.meta.dirname, '../../dist/web');

const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {
  if (error instanceof ZodError) {
    res.status(400).json({ error: 'Datos no válidos', issues: error.issues });
    return;
  }

  // Errores de integridad que PostgreSQL detecta. Se traducen a códigos HTTP
  // entendibles en lugar de devolver un 500 genérico.
  const pgCode = (error as { code?: string }).code;
  if (pgCode === '23505') {
    res.status(409).json({ error: 'Ese valor ya existe (UNIQUE)' });
    return;
  }
  if (pgCode === '23503') {
    res.status(400).json({ error: 'La referencia indicada no existe (FOREIGN KEY)' });
    return;
  }

  logger.error('Error no controlado', error);
  res.status(500).json({ error: 'Error interno del servidor' });
};

export function createApp({ pool, operationLog }: { pool: Pool; operationLog?: OperationLog }) {
  const app = express();
  app.disable('x-powered-by');
  // JSON para la API normal; texto plano para importar CSV (H5.3).
  app.use(express.json({ limit: '1mb' }));
  app.use(express.text({ type: ['text/csv', 'text/plain'], limit: '2mb' }));

  app.use((req, _res, next) => {
    logger.debug(`${req.method} ${req.url}`);
    next();
  });

  app.get('/api/health', async (_req, res) => {
    await pool.query('SELECT 1');
    res.json({ status: 'ok' });
  });

  // Una línea por funcionalidad. Las funcionalidades comparten repositorios
  // cuando necesitan validar una referencia (por ejemplo, el dueño de una pizarra).
  const users = createUserRepository(pool);
  const tags = createTagRepository(pool);

  app.use('/api/users', createUserRouter(users));
  app.use('/api/tags', createTagRouter(tags));
  app.use('/api/boards', createBoardRouter(createBoardRepository(pool), users, tags, operationLog));
  app.use('/api/strokes', createStrokeRouter(createStrokeRepository(pool), operationLog));
  app.use('/api/board-tags', createBoardTagRouter(createBoardTagRepository(pool)));

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Ruta no encontrada' });
  });

  // En producción el mismo servidor entrega el frontend ya construido (npm run build).
  if (existsSync(webDist)) {
    app.use(express.static(webDist));
    app.get(/^\/(?!api\/).*/, (_req, res) => {
      res.sendFile(path.join(webDist, 'index.html'));
    });
  }

  app.use(errorHandler);
  return app;
}
