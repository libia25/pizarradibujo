// Llamadas del frontend a la API de etiquetas.
import { request } from '../shared/http-client.ts';
import type { Tag, TagInput } from './tag.model.ts';

export const tagApi = {
  list: () => request<Tag[]>('/tags'),
  create: (input: TagInput) => request<Tag>('/tags', { method: 'POST', body: JSON.stringify(input) }),
  remove: (id: number) => request<void>(`/tags/${id}`, { method: 'DELETE' }),
};
