// Llamadas del frontend a la API de la relación pizarra-etiqueta.
import { request } from '../shared/http-client.ts';
import type { BoardTag, BoardTagInput } from './board-tag.model.ts';

export const boardTagApi = {
  listByBoard: (boardId: number) => request<BoardTag[]>(`/board-tags?boardId=${boardId}`),
  attach: (input: BoardTagInput) =>
    request<{ attached: boolean }>('/board-tags', { method: 'POST', body: JSON.stringify(input) }),
  detach: (boardId: number, tagId: number) =>
    request<void>(`/board-tags/${boardId}/${tagId}`, { method: 'DELETE' }),
};
