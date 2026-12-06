// Pruebas unitarias de los modelos (H2.4): validan la entrada sin base de datos.
// Los esquemas Zod son el contrato compartido entre la API y el frontend.
import { describe, expect, it } from 'vitest';
import { BoardInput, BoardUpdate } from '../../src/boards/board.model.ts';
import { StrokeInput } from '../../src/strokes/stroke.model.ts';
import { TagInput } from '../../src/tags/tag.model.ts';
import { UserInput } from '../../src/users/user.model.ts';

describe('BoardInput', () => {
  it('acepta una pizarra válida y aplica los valores por defecto', () => {
    const result = BoardInput.safeParse({ title: '  Mis ideas  ', ownerId: '3' });
    expect(result.success).toBe(true);
    if (!result.success) return;
    expect(result.data).toEqual({
      title: 'Mis ideas',
      ownerId: 3,
      background: '#FFFFFF',
      tagIds: [],
    });
  });

  it('rechaza un título vacío', () => {
    const result = BoardInput.safeParse({ title: '   ', ownerId: 1 });
    expect(result.success).toBe(false);
  });

  it('rechaza etiquetas repetidas y colores mal escritos', () => {
    expect(BoardInput.safeParse({ title: 'A', ownerId: 1, tagIds: [1, 1] }).success).toBe(false);
    expect(BoardInput.safeParse({ title: 'A', ownerId: 1, background: 'blanco' }).success).toBe(false);
  });

  it('BoardUpdate acepta cambios parciales', () => {
    expect(BoardUpdate.safeParse({ title: 'Nuevo título' }).success).toBe(true);
    expect(BoardUpdate.safeParse({ background: '#FFF7E6', tagIds: [2, 3] }).success).toBe(true);
  });
});

describe('StrokeInput', () => {
  const valid = {
    boardId: 1,
    tool: 'pencil',
    points: [{ x: 0.1, y: 0.2 }],
    color: '#101426',
    width: 4,
  };

  it('acepta un trazo válido', () => {
    expect(StrokeInput.safeParse(valid).success).toBe(true);
  });

  it('rechaza herramientas desconocidas y coordenadas fuera del lienzo', () => {
    expect(StrokeInput.safeParse({ ...valid, tool: 'spray' }).success).toBe(false);
    expect(StrokeInput.safeParse({ ...valid, points: [{ x: 1.5, y: 0 }] }).success).toBe(false);
    expect(StrokeInput.safeParse({ ...valid, width: 0 }).success).toBe(false);
  });
});

describe('TagInput y UserInput', () => {
  it('la etiqueta usa violeta por defecto y recorta el nombre', () => {
    const result = TagInput.safeParse({ name: '  Clases  ' });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data).toEqual({ name: 'Clases', color: '#5B4BFF' });
  });

  it('el correo se guarda en minúsculas y debe ser válido', () => {
    const result = UserInput.safeParse({ name: 'Libia', email: 'LIBIA@LUMINA.TEST' });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.email).toBe('libia@lumina.test');
    expect(UserInput.safeParse({ name: 'Libia', email: 'no-es-correo' }).success).toBe(false);
  });
});
