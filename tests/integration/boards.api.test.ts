// Prueba de integración: la API completa contra un PostgreSQL REAL (base app_test).
// Requisito: la base debe estar corriendo →  docker compose up -d
// Cubre H5.1: listar, ver, crear, editar y borrar pizarras, más los trazos y la
// relación muchos a muchos que forman parte del producto.
import request from 'supertest';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app/create-app.ts';
import { createPool } from '../../src/shared/db.ts';

try {
  process.loadEnvFile('.env');
} catch {
  // En CI no hay .env.
}

const pool = createPool(process.env.TEST_DATABASE_URL!);
const app = createApp({ pool });

let ownerId = 0;
let tagIds: number[] = [];

beforeEach(async () => {
  await pool.query('TRUNCATE board_tags, strokes, tags, boards, users RESTART IDENTITY CASCADE');
  const user = await pool.query<{ id: number }>(
    `INSERT INTO users (name, email) VALUES ('Libia Berríos', 'libia@lumina.test') RETURNING id`,
  );
  ownerId = user.rows[0]!.id;

  const tags = await pool.query<{ id: number }>(
    `INSERT INTO tags (name, color) VALUES ('Ideas', '#5B4BFF'), ('Clases', '#FFB020') RETURNING id`,
  );
  tagIds = tags.rows.map((row) => row.id);
});

afterAll(async () => {
  await pool.end();
});

describe('API /api/boards (H5.1)', () => {
  it('GET /api/health responde ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ status: 'ok' });
  });

  it('empieza con la lista vacía', async () => {
    const res = await request(app).get('/api/boards');
    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('crea una pizarra con etiquetas y la devuelve en la lista', async () => {
    const created = await request(app).post('/api/boards').send({
      title: 'Mi primera pizarra',
      ownerId,
      background: '#FFF7E6',
      tagIds: [tagIds[0]],
    });

    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      id: 1,
      ownerId,
      ownerName: 'Libia Berríos',
      title: 'Mi primera pizarra',
      background: '#FFF7E6',
      strokeCount: 0,
    });
    expect(created.body.tags).toHaveLength(1);
    expect(created.body.tags[0].name).toBe('Ideas');

    const list = await request(app).get('/api/boards');
    expect(list.status).toBe(200);
    expect(list.body).toHaveLength(1);

    const detail = await request(app).get('/api/boards/1');
    expect(detail.status).toBe(200);
    expect(detail.body.title).toBe('Mi primera pizarra');
  });

  it('filtra por búsqueda y por dueño', async () => {
    await request(app).post('/api/boards').send({ title: 'Diagramas de clases', ownerId });
    await request(app).post('/api/boards').send({ title: 'Apuntes de SQL', ownerId });

    const search = await request(app).get('/api/boards').query({ search: 'sql' });
    expect(search.status).toBe(200);
    expect(search.body).toHaveLength(1);
    expect(search.body[0].title).toBe('Apuntes de SQL');

    const byOwner = await request(app).get('/api/boards').query({ ownerId });
    expect(byOwner.body).toHaveLength(2);
  });

  it('edita el título y reemplaza las etiquetas con PATCH', async () => {
    await request(app).post('/api/boards').send({ title: 'Original', ownerId, tagIds: [tagIds[0]] });

    const res = await request(app).patch('/api/boards/1').send({
      title: 'Editada',
      background: '#EAF7F2',
      tagIds: [tagIds[1]],
    });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: 'Editada', background: '#EAF7F2' });
    expect(res.body.tags).toHaveLength(1);
    expect(res.body.tags[0].name).toBe('Clases');
  });

  it('elimina una pizarra y luego responde 404', async () => {
    await request(app).post('/api/boards').send({ title: 'Temporal', ownerId });
    expect((await request(app).delete('/api/boards/1')).status).toBe(204);
    expect((await request(app).get('/api/boards/1')).status).toBe(404);
  });

  it('rechaza datos inválidos con 400', async () => {
    const emptyTitle = await request(app).post('/api/boards').send({ title: '   ', ownerId });
    expect(emptyTitle.status).toBe(400);
    expect(emptyTitle.body.error).toBe('Datos no válidos');

    const missingOwner = await request(app).post('/api/boards').send({ title: 'Sin dueño', ownerId: 999 });
    expect(missingOwner.status).toBe(400);
    expect(missingOwner.body.error).toContain('usuario');

    const missingTag = await request(app)
      .post('/api/boards')
      .send({ title: 'Etiqueta fantasma', ownerId, tagIds: [999] });
    expect(missingTag.status).toBe(400);
    expect(missingTag.body.error).toContain('etiqueta');
  });

  it('no permite inyección SQL en el título: se guarda como texto', async () => {
    const malicious = "x'); DROP TABLE boards; --";
    const res = await request(app).post('/api/boards').send({ title: malicious, ownerId });
    expect(res.status).toBe(201);
    expect(res.body.title).toBe(malicious);
    expect((await request(app).get('/api/boards')).body).toHaveLength(1);
  });
});

describe('API /api/strokes', () => {
  it('guarda los trazos de una pizarra y permite limpiarlos', async () => {
    const board = await request(app).post('/api/boards').send({ title: 'Con trazos', ownerId });
    const boardId = board.body.id as number;

    const stroke = await request(app).post('/api/strokes').send({
      boardId,
      tool: 'pencil',
      points: [
        { x: 0.1, y: 0.2 },
        { x: 0.3, y: 0.4 },
      ],
      color: '#101426',
      width: 4,
    });
    expect(stroke.status).toBe(201);
    expect(stroke.body).toMatchObject({ boardId, tool: 'pencil', width: 4 });

    const list = await request(app).get('/api/strokes').query({ boardId });
    expect(list.body).toHaveLength(1);

    const detail = await request(app).get(`/api/boards/${boardId}`);
    expect(detail.body.strokeCount).toBe(1);

    expect((await request(app).delete(`/api/strokes/by-board/${boardId}`)).status).toBe(204);
    expect((await request(app).get('/api/strokes').query({ boardId })).body).toHaveLength(0);
  });
});

describe('API /api/board-tags (muchos a muchos)', () => {
  it('adjunta, lista y separa una etiqueta', async () => {
    const board = await request(app).post('/api/boards').send({ title: 'Con etiquetas', ownerId });
    const boardId = board.body.id as number;

    const attach = await request(app).post('/api/board-tags').send({ boardId, tagId: tagIds[1] });
    expect(attach.status).toBe(201);

    const list = await request(app).get('/api/board-tags').query({ boardId });
    expect(list.body).toHaveLength(1);
    expect(list.body[0].tagId).toBe(tagIds[1]);

    expect((await request(app).delete(`/api/board-tags/${boardId}/${tagIds[1]}`)).status).toBe(204);
    expect((await request(app).get('/api/board-tags').query({ boardId })).body).toHaveLength(0);
  });
});
