import { describe, expect, it } from 'vitest';
import { parseCsv, toCsv } from '../../src/shared/csv.ts';

describe('csv (H5.3)', () => {
  it('convierte objetos a CSV y los vuelve a leer', () => {
    const csv = toCsv(
      [
        { id: '1', title: 'Hola', tags: 'a|b' },
        { id: '2', title: 'Con, coma', tags: '' },
      ],
      ['id', 'title', 'tags'],
    );

    const rows = parseCsv(csv);
    expect(rows).toEqual([
      { id: '1', title: 'Hola', tags: 'a|b' },
      { id: '2', title: 'Con, coma', tags: '' },
    ]);
  });

  it('soporta comillas, comas y saltos de linea dentro de un campo', () => {
    const csv = toCsv([{ title: 'Linea 1\nLinea 2', note: 'Dijo "hola", ok' }], ['title', 'note']);
    const rows = parseCsv(csv);
    expect(rows[0]?.title).toBe('Linea 1\nLinea 2');
    expect(rows[0]?.note).toBe('Dijo "hola", ok');
  });

  it('devuelve [] para texto vacio', () => {
    expect(parseCsv('')).toEqual([]);
  });
});
