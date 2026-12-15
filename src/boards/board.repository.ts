// Repositorio de pizarras: el ÚNICO lugar con SQL de las tablas boards y board_tags.
// Las consultas son parametrizadas ($1, $2…) y las transacciones garantizan que una
// pizarra y sus etiquetas se guarden juntas o no se guarde ninguna.
import type { Pool } from '../shared/db.ts';
import type { TagSummary } from '../tags/tag.model.ts';
import type { Board, BoardInput, BoardQuery, BoardUpdate } from './board.model.ts';

type BoardRow = {
  id: number;
  owner_id: number;
  owner_name: string;
  owner_email: string;
  title: string;
  background: string;
  created_at: Date;
  updated_at: Date;
  stroke_count: number;
  tags: TagSummary[] | null;
};

// Columnas + nombre del dueño + número de trazos + etiquetas en una sola consulta.
// Las subconsultas evitan N+1: una pizarra no dispara una consulta por etiqueta.
const SELECT_BOARD = `
  SELECT b.id,
         b.owner_id,
         u.name AS owner_name,
         u.email AS owner_email,
         b.title,
         b.background,
         b.created_at,
         b.updated_at,
         (SELECT count(*)::int FROM strokes s WHERE s.board_id = b.id) AS stroke_count,
         COALESCE((
           SELECT json_agg(json_build_object('id', t.id, 'name', t.name, 'color', t.color) ORDER BY t.name)
           FROM board_tags bt
           JOIN tags t ON t.id = bt.tag_id
           WHERE bt.board_id = b.id
         ), '[]'::json) AS tags
  FROM boards b
  JOIN users u ON u.id = b.owner_id
`;

function toBoard(row: BoardRow): Board {
  return {
    id: row.id,
    ownerId: row.owner_id,
    ownerName: row.owner_name,
    ownerEmail: row.owner_email,
    title: row.title,
    background: row.background,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
    strokeCount: row.stroke_count,
    tags: row.tags ?? [],
  };
}

export function createBoardRepository(pool: Pool) {
  async function findById(id: number): Promise<Board | null> {
    const { rows } = await pool.query<BoardRow>(`${SELECT_BOARD} WHERE b.id = $1`, [id]);
    return rows[0] ? toBoard(rows[0]) : null;
  }

  return {
    async list(query: BoardQuery): Promise<Board[]> {
      const { rows } = await pool.query<BoardRow>(
        `${SELECT_BOARD}
         WHERE ($1::text IS NULL OR b.title ILIKE '%' || $1 || '%')
           AND ($2::int IS NULL OR b.owner_id = $2)
         ORDER BY b.updated_at DESC, b.id DESC
         LIMIT $3`,
        [query.search?.trim() || null, query.ownerId ?? null, query.limit],
      );
      return rows.map(toBoard);
    },

    findById,

    async create(input: BoardInput): Promise<Board> {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const { rows } = await client.query<{ id: number }>(
          `INSERT INTO boards (owner_id, title, background)
           VALUES ($1, $2, $3)
           RETURNING id`,
          [input.ownerId, input.title, input.background],
        );
        const id = rows[0]!.id;

        if (input.tagIds.length > 0) {
          await client.query(
            `INSERT INTO board_tags (board_id, tag_id)
             SELECT $1, tag_id FROM unnest($2::int[]) AS tag_id
             ON CONFLICT DO NOTHING`,
            [id, input.tagIds],
          );
        }

        await client.query('COMMIT');
        const board = await findById(id);
        if (!board) throw new Error('La pizarra se creó pero no se pudo leer');
        return board;
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    },

    async update(id: number, input: BoardUpdate): Promise<Board | null> {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const { rowCount } = await client.query(
          `UPDATE boards
           SET title = COALESCE($2, title),
               background = COALESCE($3, background),
               updated_at = now()
           WHERE id = $1`,
          [id, input.title ?? null, input.background ?? null],
        );

        if (!rowCount) {
          await client.query('ROLLBACK');
          return null;
        }

        // Si el cliente envió tagIds, la lista reemplaza a la anterior.
        if (input.tagIds !== undefined) {
          await client.query('DELETE FROM board_tags WHERE board_id = $1', [id]);
          if (input.tagIds.length > 0) {
            await client.query(
              `INSERT INTO board_tags (board_id, tag_id)
               SELECT $1, tag_id FROM unnest($2::int[]) AS tag_id`,
              [id, input.tagIds],
            );
          }
        }

        await client.query('COMMIT');
        return await findById(id);
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      } finally {
        client.release();
      }
    },

    async remove(id: number): Promise<boolean> {
      const { rowCount } = await pool.query('DELETE FROM boards WHERE id = $1', [id]);
      return (rowCount ?? 0) > 0;
    },
  };
}

export type BoardRepository = ReturnType<typeof createBoardRepository>;


