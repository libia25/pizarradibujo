// Funcionalidad "relación pizarra-etiqueta": la tabla puente muchos a muchos.
// Se separa de tags y boards porque tiene sus propias reglas (adjuntar, separar,
// consultar las pizarras de una etiqueta).
import { z } from 'zod';

export const BoardTagInput = z.object({
  boardId: z.coerce.number().int().positive(),
  tagId: z.coerce.number().int().positive(),
});

export type BoardTagInput = z.infer<typeof BoardTagInput>;

export type BoardTag = {
  boardId: number;
  tagId: number;
  createdAt: string;
};
