// Funcionalidad "usuarios": tipos y validación del dueño de las pizarras.
import { z } from 'zod';

export const UserInput = z.object({
  name: z.string().trim().min(1, 'El nombre es obligatorio').max(80, 'Máximo 80 caracteres'),
  email: z.string().trim().toLowerCase().email('El correo no es válido').max(160),
});

export type UserInput = z.infer<typeof UserInput>;

export type User = {
  id: number;
  name: string;
  email: string;
  createdAt: string;
};
