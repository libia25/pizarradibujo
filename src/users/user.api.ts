// Llamadas del frontend a la API de usuarios.
import { request } from '../shared/http-client.ts';
import type { User, UserInput } from './user.model.ts';

export const userApi = {
  list: () => request<User[]>('/users'),
  create: (input: UserInput) => request<User>('/users', { method: 'POST', body: JSON.stringify(input) }),
};
