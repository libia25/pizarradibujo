// Llamadas del frontend a la API de pizarras (entidad principal).
import { request } from '../shared/http-client.ts';
import type { Board, BoardInput, BoardQuery, BoardUpdate } from './board.model.ts';

export type CsvImportResult = {
  imported: number;
  created: Array<{ id: number; title: string }>;
  errors: string[];
  total: number;
};

export const boardApi = {
  list: (query: Partial<BoardQuery> = {}) => {
    const params = new URLSearchParams();
    if (query.search) params.set('search', query.search);
    if (query.ownerId) params.set('ownerId', String(query.ownerId));
    if (query.limit) params.set('limit', String(query.limit));
    const suffix = params.size > 0 ? `?${params.toString()}` : '';
    return request<Board[]>(`/boards${suffix}`);
  },

  find: (id: number) => request<Board>(`/boards/${id}`),

  create: (input: BoardInput) =>
    request<Board>('/boards', { method: 'POST', body: JSON.stringify(input) }),

  update: (id: number, input: BoardUpdate) =>
    request<Board>(`/boards/${id}`, { method: 'PATCH', body: JSON.stringify(input) }),

  remove: (id: number) => request<void>(`/boards/${id}`, { method: 'DELETE' }),

  /** H5.3: importa pizarras desde un CSV (texto). */
  importCsv: (csv: string) =>
    request<CsvImportResult>('/boards/import', {
      method: 'POST',
      headers: { 'Content-Type': 'text/csv' },
      body: csv,
    }),
};
