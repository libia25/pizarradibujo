// Funcionalidad "pizarras": el corazón de Lumina y la entidad principal del CRUD.
// Aquí viven los tipos que comparten el servidor y el navegador.
import { z } from 'zod';
import { type TagSummary } from '../tags/tag.model.ts';

export const BOARD_BACKGROUND = /^#[0-9A-Fa-f]{6}$/;

/** Datos para crear una pizarra. */
export const BoardInput = z.object({
  title: z.string().trim().min(1, 'El título es obligatorio').max(120, 'Máximo 120 caracteres'),
  ownerId: z.coerce.number().int().positive('Selecciona un usuario'),
  background: z.string().regex(BOARD_BACKGROUND, 'El fondo debe tener formato #RRGGBB').default('#FFFFFF'),
  tagIds: z
    .array(z.coerce.number().int().positive())
    .max(8, 'Máximo 8 etiquetas por pizarra')
    .refine((ids) => new Set(ids).size === ids.length, 'No repitas etiquetas')
    .default([]),
});

export type BoardInput = z.infer<typeof BoardInput>;

/** Datos para editar: todos los campos son opcionales (PATCH). */
export const BoardUpdate = BoardInput.omit({ ownerId: true }).partial();

export type BoardUpdate = z.infer<typeof BoardUpdate>;

/** Filtros de la lista. Los parámetros de la URL llegan como texto: z.coerce los convierte. */
export const BoardQuery = z.object({
  search: z.string().trim().max(120).optional(),
  ownerId: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export type BoardQuery = z.infer<typeof BoardQuery>;

/** Lo que devuelve la API. Incluye el nombre del dueño y sus etiquetas. */
export type Board = {
  id: number;
  ownerId: number;
  ownerName: string;
  ownerEmail: string;
  title: string;
  background: string;
  createdAt: string;
  updatedAt: string;
  strokeCount: number;
  tags: TagSummary[];
};

