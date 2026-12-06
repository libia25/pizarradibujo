// Funcionalidad "etiquetas": tipos y validación compartidos por API y frontend.
// Una etiqueta agrupa pizarras por tema. Su relación con boards es muchos a muchos
// y vive en la tabla puente board_tags (ver src/board_tags/).
import { z } from 'zod';

export const TAG_COLOR = /^#[0-9A-Fa-f]{6}$/;

/** Datos que el cliente envía para crear o editar una etiqueta. */
export const TagInput = z.object({
  name: z.string().trim().min(1, 'El nombre es obligatorio').max(40, 'Máximo 40 caracteres'),
  color: z.string().regex(TAG_COLOR, 'El color debe tener formato #RRGGBB').default('#5B4BFF'),
});

export type TagInput = z.infer<typeof TagInput>;

/** Lo que devuelve la API. */
export type Tag = {
  id: number;
  name: string;
  color: string;
  createdAt: string;
};

/** Versión corta que se incrusta dentro de una pizarra. */
export type TagSummary = Pick<Tag, 'id' | 'name' | 'color'>;
