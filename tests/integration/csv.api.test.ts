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

beforeEach(async () => {
  await pool.query('TRUNCATE board_tags, strokes, tags, boards, users RESTART IDENTITY CASCADE');
  const user = await pool.query<{ id: number }>(
    `INSERT INTO users (name, email) VALUES ('Libia Berrios', 'libia@lumina.test') RETURNING id`,
  );
  ownerId = user.rows[0]!.id;
  await pool.query(`INSERT INTO tags (name, color) VALUES ('Ideas', '#5B4BFF'), ('Clases', '#FFB020')`);
});

afterAll(async () => {
  await pool.end();
});

describe('CSV boards (H5.3)', () => {
  it('exporta pizarras a CSV', async () => {
    await request(app)
      .post('/api/boards')
      .send({ title: 'Pizarra CSV', ownerId, background: '#FFF7E6', tagIds: [] })
      .expect(201);

    const res = await request(app).get('/api/boards/export.csv').expect(200);
    expect(res.headers['content-type']).toContain('text/csv');
    expect(res.text).toContain('title,ownerId,ownerEmail');
    expect(res.text).toContain('Pizarra CSV');
    expect(res.text).toContain('libia@lumina.test');
  });

  it('importa pizarras desde CSV usando ownerEmail y tags', async () => {
    const csv = [
      'title,ownerEmail,background,tags',
      'Importada 1,libia@lumina.test,#F3F0FF,Ideas',
      'Importada 2,libia@lumina.test,#FFFFFF,Clases|Ideas',
      '',
    ].join('\n');

    const res = await request(app)
      .post('/api/boards/import')
      .set('Content-Type', 'text/csv')
      .send(csv)
      .expect(201);

    expect(res.body.total).toBe(2);
    expect(res.body.imported).toBe(2);
    expect(res.body.errors).toEqual([]);

    const list = await request(app).get('/api/boards').expect(200);
    const titles = list.body.map((b: { title: string }) => b.title);
    expect(titles).toContain('Importada 1');
    expect(titles).toContain('Importada 2');
  });

  it('reporta filas invalidas pero importa las validas', async () => {
    const csv = [
      'title,ownerEmail,background,tags',
      ',libia@lumina.test,#FFFFFF,',
      'Valida,libia@lumina.test,#FFFFFF,',
      'Mala,noexiste@lumina.test,#FFFFFF,',
    ].join('\n');

    const res = await request(app)
      .post('/api/boards/import')
      .set('Content-Type', 'text/csv')
      .send(csv)
      .expect(201);

    expect(res.body.imported).toBe(1);
    expect(res.body.errors.length).toBe(2);
  });
});
