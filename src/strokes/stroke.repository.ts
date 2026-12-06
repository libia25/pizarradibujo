// Repositorio de trazos: SQL parametrizado de la tabla strokes.
// `points` viaja como JSONB; el driver `pg` lo devuelve ya convertido a objetos.
import type { Pool } from '../shared/db.ts';
import type { Point, Stroke, StrokeInput } from './stroke.model.ts';

type StrokeRow = {
  id: number;
  board_id: number;
  position: number;
  tool: Stroke['tool'];
  points: Point[];
  color: string;
  width: string;
  created_at: Date;
};

const COLUMNS = 'id, board_id, position, tool, points, color, width, created_at';

function toStroke(row: StrokeRow): Stroke {
  return {
    id: row.id,
    boardId: row.board_id,
    position: row.position,
    tool: row.tool,
    points: row.points,
    color: row.color,
    width: Number(row.width),
    createdAt: row.created_at.toISOString(),
  };
}

export function createStrokeRepository(pool: Pool) {
  return {
    async listByBoard(boardId: number): Promise<Stroke[]> {
      const { rows } = await pool.query<StrokeRow>(
        `SELECT ${COLUMNS} FROM strokes WHERE board_id = $1 ORDER BY position, id`,
        [boardId],
      );
      return rows.map(toStroke);
    },

    async create(input: StrokeInput): Promise<Stroke> {
      // La posición se calcula dentro del INSERT para que la pareja
      // (board_id, position) sea única aunque el cliente no la envíe.
      const { rows } = await pool.query<StrokeRow>(
        `INSERT INTO strokes (board_id, position, tool, points, color, width)
         VALUES (
           $1,
           (SELECT COALESCE(MAX(position) + 1, 0) FROM strokes WHERE board_id = $1),
           $2,
           $3::jsonb,
           $4,
           $5
         )
         RETURNING ${COLUMNS}`,
        [input.boardId, input.tool, JSON.stringify(input.points), input.color, input.width],
      );
      return toStroke(rows[0]!);
    },

    async remove(id: number): Promise<boolean> {
      const { rowCount } = await pool.query('DELETE FROM strokes WHERE id = $1', [id]);
      return (rowCount ?? 0) > 0;
    },

    async removeByBoard(boardId: number): Promise<number> {
      const { rowCount } = await pool.query('DELETE FROM strokes WHERE board_id = $1', [boardId]);
      return rowCount ?? 0;
    },
  };
}

export type StrokeRepository = ReturnType<typeof createStrokeRepository>;
