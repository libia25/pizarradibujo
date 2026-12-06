// Funcionalidad "trazos": un trazo es una operación de dibujo dentro de una pizarra.
// Se guarda como datos vectoriales (JSON) para poder re-renderizar y exportar.
import { z } from 'zod';

export const STROKE_TOOLS = ['pencil', 'highlighter', 'line', 'rectangle', 'ellipse', 'eraser'] as const;

export const STROKE_COLOR = /^#[0-9A-Fa-f]{6}$/;

/** Coordenada normalizada: 0 es el borde izquierdo/superior y 1 el derecho/inferior. */
export const Point = z.object({
  x: z.number().min(0).max(1),
  y: z.number().min(0).max(1),
});

export type Point = z.infer<typeof Point>;

/** Lo que el cliente envía. La posición la calcula el servidor para no repetirla. */
export const StrokeInput = z.object({
  boardId: z.coerce.number().int().positive(),
  tool: z.enum(STROKE_TOOLS),
  points: z.array(Point).min(1, 'El trazo necesita al menos un punto').max(2_000),
  color: z.string().regex(STROKE_COLOR, 'El color debe tener formato #RRGGBB'),
  width: z.coerce.number().positive('El grosor debe ser mayor que 0').max(100),
});

export type StrokeInput = z.infer<typeof StrokeInput>;

export type Stroke = {
  id: number;
  boardId: number;
  position: number;
  tool: (typeof STROKE_TOOLS)[number];
  points: Point[];
  color: string;
  width: number;
  createdAt: string;
};
