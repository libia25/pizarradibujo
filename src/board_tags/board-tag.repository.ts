// Repositorio de la tabla puente board_tags (relación muchos a muchos).
// Aquí se adjuntan y separan etiquetas de una pizarra.
import type { Pool } from '../shared/db.ts';
import type { BoardTag } from './board-tag.model.ts';

type BoardTagRow = {
  board_id: number;
  tag_id: number;
  created_at: Date;
};

const COLUMNS = 'board_id, tag_id, created_at';

function toBoardTag(row: BoardTagRow): BoardTag {
  return {
    boardId: row.board_id,
    tagId: row.tag_id,
    createdAt: row.created_at.toISOString(),
  };
}

export function createBoardTagRepository(pool: Pool) {
  return {
    async listByBoard(boardId: number): Promise<BoardTag[]> {
      const { rows } = await pool.query<BoardTagRow>(
        `SELECT ${COLUMNS} FROM board_tags WHERE board_id = $1 ORDER BY created_at, tag_id`,
        [boardId],
      );
      return rows.map(toBoardTag);
    },

    async attach(boardId: number, tagId: number): Promise<boolean> {
      const { rowCount } = await pool.query(
        `INSERT INTO board_tags (board_id, tag_id)
         VALUES ($1, $2)
         ON CONFLICT (board_id, tag_id) DO NOTHING`,
        [boardId, tagId],
      );
      return (rowCount ?? 0) > 0;
    },

    async detach(boardId: number, tagId: number): Promise<boolean> {
      const { rowCount } = await pool.query(
        'DELETE FROM board_tags WHERE board_id = $1 AND tag_id = $2',
        [boardId, tagId],
      );
      return (rowCount ?? 0) > 0;
    },

    async removeByBoard(boardId: number): Promise<number> {
      const { rowCount } = await pool.query('DELETE FROM board_tags WHERE board_id = $1', [boardId]);
      return rowCount ?? 0;
    },
  };
}

export type BoardTagRepository = ReturnType<typeof createBoardTagRepository>;
