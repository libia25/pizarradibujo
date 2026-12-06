// Llamadas del frontend a la API de trazos.
import { request } from '../shared/http-client.ts';
import type { Stroke, StrokeInput } from './stroke.model.ts';

export const strokeApi = {
  listByBoard: (boardId: number) => request<Stroke[]>(`/strokes?boardId=${boardId}`),
  create: (input: StrokeInput) => request<Stroke>('/strokes', { method: 'POST', body: JSON.stringify(input) }),
  remove: (id: number) => request<void>(`/strokes/${id}`, { method: 'DELETE' }),
  clearBoard: (boardId: number) => request<void>(`/strokes/by-board/${boardId}`, { method: 'DELETE' }),
};
