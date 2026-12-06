// Repositorio de etiquetas: el único lugar con SQL de la tabla tags.
// Toda consulta es parametrizada ($1, $2…): nunca se concatena texto del usuario.
import type { Pool } from '../shared/db.ts';
import type { Tag, TagInput, TagSummary } from './tag.model.ts';

type TagRow = {
  id: number;
  name: string;
  color: string;
  created_at: Date;
};

const COLUMNS = 'id, name, color, created_at';

function toTag(row: TagRow): Tag {
  return {
    id: row.id,
    name: row.name,
    color: row.color,
    createdAt: row.created_at.toISOString(),
  };
}

export function createTagRepository(pool: Pool) {
  return {
    async list(): Promise<Tag[]> {
      const { rows } = await pool.query<TagRow>(`SELECT ${COLUMNS} FROM tags ORDER BY name`);
      return rows.map(toTag);
    },

    async findById(id: number): Promise<Tag | null> {
      const { rows } = await pool.query<TagRow>(`SELECT ${COLUMNS} FROM tags WHERE id = $1`, [id]);
      return rows[0] ? toTag(rows[0]) : null;
    },

    /** Devuelve las etiquetas que existen entre los ids recibidos (para validar la entrada). */
    async findManyByIds(ids: number[]): Promise<TagSummary[]> {
      if (ids.length === 0) return [];
      const { rows } = await pool.query<Pick<TagRow, 'id' | 'name' | 'color'>>(
        'SELECT id, name, color FROM tags WHERE id = ANY($1::int[]) ORDER BY name',
        [ids],
      );
      return rows;
    },

    async create(input: TagInput): Promise<Tag> {
      const { rows } = await pool.query<TagRow>(
        `INSERT INTO tags (name, color) VALUES ($1, $2) RETURNING ${COLUMNS}`,
        [input.name, input.color],
      );
      return toTag(rows[0]!);
    },

    async remove(id: number): Promise<boolean> {
      const { rowCount } = await pool.query('DELETE FROM tags WHERE id = $1', [id]);
      return (rowCount ?? 0) > 0;
    },
  };
}

export type TagRepository = ReturnType<typeof createTagRepository>;
