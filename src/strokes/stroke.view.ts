// Pantalla de la funcionalidad "trazos": el lienzo del editor.
// Dibuja con canvas 2D y guarda cada trazo en la API (PostgreSQL) al terminar.
import { strokeApi } from './stroke.api.ts';
import type { Point, Stroke, StrokeInput } from './stroke.model.ts';
import { DoublyLinkedList } from '../shared/structures/linked-list.ts';
import { Stack } from '../shared/structures/stack.ts';

export type StrokeEditorOptions = {
  canvas: HTMLCanvasElement;
  boardId: number;
  background: string;
  onError?: (message: string) => void;
  onCountChange?: (count: number) => void;
  onHistoryChange?: (canUndo: boolean, canRedo: boolean) => void;
};

export type StrokeEditor = {
  open: (boardId: number, background: string) => Promise<void>;
  load: () => Promise<void>;
  setBackground: (color: string) => void;
  setTool: (tool: Stroke['tool']) => void;
  setColor: (color: string) => void;
  setWidth: (width: number) => void;
  undo: () => Promise<void>;
  redo: () => Promise<void>;
  clear: () => Promise<void>;
  exportPng: (title: string) => void;
  strokeCount: () => number;
  canUndo: () => boolean;
  canRedo: () => boolean;
};

type DraftStroke = {
  tool: Stroke['tool'];
  color: string;
  width: number;
  points: Point[];
};

const LINE_TOOLS: Stroke['tool'][] = ['line', 'rectangle', 'ellipse'];

function clamp(value: number): number {
  return Math.min(1, Math.max(0, value));
}

function drawStroke(
  ctx: CanvasRenderingContext2D,
  stroke: Pick<Stroke, 'tool' | 'color' | 'width' | 'points'>,
  width: number,
  height: number,
  background: string,
): void {
  if (stroke.points.length === 0) return;
  const first = stroke.points[0]!;
  const last = stroke.points[stroke.points.length - 1]!;

  ctx.save();
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = stroke.tool === 'eraser' ? background : stroke.color;
  ctx.fillStyle = stroke.tool === 'eraser' ? background : stroke.color;
  ctx.lineWidth = stroke.tool === 'highlighter' ? stroke.width * 3 : stroke.width;
  if (stroke.tool === 'highlighter') ctx.globalAlpha = 0.35;

  const x1 = first.x * width;
  const y1 = first.y * height;
  const x2 = last.x * width;
  const y2 = last.y * height;

  if (stroke.tool === 'rectangle') {
    ctx.strokeRect(Math.min(x1, x2), Math.min(y1, y2), Math.abs(x2 - x1), Math.abs(y2 - y1));
  } else if (stroke.tool === 'ellipse') {
    ctx.beginPath();
    ctx.ellipse(
      (x1 + x2) / 2,
      (y1 + y2) / 2,
      Math.abs(x2 - x1) / 2 || 1,
      Math.abs(y2 - y1) / 2 || 1,
      0,
      0,
      Math.PI * 2,
    );
    ctx.stroke();
  } else {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    if (stroke.tool === 'line') {
      ctx.lineTo(x2, y2);
    } else {
      stroke.points.slice(1).forEach((point) => ctx.lineTo(point.x * width, point.y * height));
      if (stroke.points.length === 1) ctx.lineTo(x1 + 0.01, y1);
    }
    ctx.stroke();
  }
  ctx.restore();
}

function downloadPng(title: string, background: string, strokes: Stroke[]): void {
  const width = 1600;
  const height = 1000;
  const output = document.createElement('canvas');
  output.width = width;
  output.height = height;
  const ctx = output.getContext('2d');
  if (!ctx) return;

  ctx.fillStyle = background;
  ctx.fillRect(0, 0, width, height);
  strokes.forEach((stroke) => drawStroke(ctx, stroke, width, height, background));

  const slug =
    title
      .toLocaleLowerCase('es')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '') || 'lumina-pizarra';

  const link = document.createElement('a');
  link.download = `${slug}.png`;
  link.href = output.toDataURL('image/png');
  document.body.append(link);
  link.click();
  link.remove();
}

export function createStrokeEditor(options: StrokeEditorOptions): StrokeEditor {
  const { canvas, onError, onCountChange, onHistoryChange } = options;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Tu navegador no admite canvas 2D');
  const ctx: CanvasRenderingContext2D = context;

  let boardId = options.boardId;
  // H3.1: secuencia de trazos en una lista doblemente enlazada (historial/secuencia).
  const strokes = new DoublyLinkedList<Stroke>();
  // H3.2: pila para rehacer (Ctrl+Y). Deshacer sale del final de la lista y se apila aquí.
  const redoStack = new Stack<StrokeInput>();
  let current: DraftStroke | null = null;
  let tool: Stroke['tool'] = 'pencil';
  let color = '#101426';
  let width = 4;
  let background = options.background;

  function reportError(error: unknown): void {
    const message = error instanceof Error ? error.message : 'No se pudo guardar el trazo';
    onError?.(message);
  }

  function notifyCount(): void {
    onCountChange?.(strokes.size);
    onHistoryChange?.(strokes.size > 0, !redoStack.isEmpty());
  }

  function paint(): void {
    const rect = canvas.getBoundingClientRect();
    const ratio = window.devicePixelRatio || 1;
    const cssWidth = Math.max(1, rect.width);
    const cssHeight = Math.max(1, rect.height);

    if (canvas.width !== Math.round(cssWidth * ratio) || canvas.height !== Math.round(cssHeight * ratio)) {
      canvas.width = Math.round(cssWidth * ratio);
      canvas.height = Math.round(cssHeight * ratio);
    }

    ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, cssWidth, cssHeight);

    strokes.toArray().forEach((stroke) => drawStroke(ctx, stroke, cssWidth, cssHeight, background));
    if (current) drawStroke(ctx, current, cssWidth, cssHeight, background);
  }

  function pointAt(event: PointerEvent): Point {
    const rect = canvas.getBoundingClientRect();
    return {
      x: clamp((event.clientX - rect.left) / Math.max(1, rect.width)),
      y: clamp((event.clientY - rect.top) / Math.max(1, rect.height)),
    };
  }

  async function saveDraft(draft: DraftStroke): Promise<void> {
    const input: StrokeInput = {
      boardId,
      tool: draft.tool,
      points: draft.points,
      color: draft.color,
      width: draft.width,
    };
    try {
      const saved = await strokeApi.create(input);
      strokes.append(saved); // nuevo trazo al final de la secuencia
      redoStack.clear(); // una acción nueva invalida el rehacer
      notifyCount();
      paint();
    } catch (error) {
      reportError(error);
      paint();
    }
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    event.preventDefault();
    try {
      canvas.setPointerCapture(event.pointerId);
    } catch {
      // Algunos punteros sintéticos no se pueden capturar; no es un error real.
    }

    const point = pointAt(event);
    current = {
      tool,
      color: tool === 'eraser' ? background : color,
      width: tool === 'eraser' ? width * 2 : width,
      points: tool === 'pencil' || tool === 'highlighter' || tool === 'eraser' ? [point] : [point, point],
    };
    paint();
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!current) return;
    event.preventDefault();
    const point = pointAt(event);
    if (LINE_TOOLS.includes(current.tool)) {
      current.points[1] = point;
    } else {
      current.points.push(point);
    }
    paint();
  });

  async function endStroke(event: PointerEvent): Promise<void> {
    if (!current) return;
    if (canvas.hasPointerCapture(event.pointerId)) canvas.releasePointerCapture(event.pointerId);
    const draft = current;
    current = null;
    await saveDraft(draft);
  }

  canvas.addEventListener('pointerup', (event) => {
    void endStroke(event);
  });
  canvas.addEventListener('pointercancel', () => {
    current = null;
    paint();
  });

  window.addEventListener('resize', paint);

  return {
    async open(nextBoardId: number, nextBackground: string) {
      boardId = nextBoardId;
      background = nextBackground;
      strokes.clear();
      const loaded = await strokeApi.listByBoard(boardId);
      for (const stroke of loaded) strokes.append(stroke);
      redoStack.clear();
      notifyCount();
      paint();
    },

    async load() {
      strokes.clear();
      const loaded = await strokeApi.listByBoard(boardId);
      for (const stroke of loaded) strokes.append(stroke);
      redoStack.clear();
      notifyCount();
      paint();
    },

    setBackground(value: string) {
      background = value;
      paint();
    },

    setTool(value: Stroke['tool']) {
      tool = value;
    },

    setColor(value: string) {
      color = value;
    },

    setWidth(value: number) {
      width = value;
    },

    async undo() {
      // H3.2: deshacer = quitar el último trazo de la secuencia y guardarlo en la pila.
      const last = strokes.removeLast();
      if (!last) return;
      try {
        await strokeApi.remove(last.id);
        redoStack.push({
          boardId,
          tool: last.tool,
          points: last.points,
          color: last.color,
          width: last.width,
        });
        notifyCount();
        paint();
      } catch (error) {
        // Si falla la API, devolvemos el trazo a la secuencia para no perderlo.
        strokes.append(last);
        reportError(error);
      }
    },

    async redo() {
      // H3.2: rehacer = sacar de la pila (LIFO) y volver a crear el trazo.
      const input = redoStack.peek();
      if (!input) return;
      try {
        const saved = await strokeApi.create(input);
        redoStack.pop();
        strokes.append(saved);
        notifyCount();
        paint();
      } catch (error) {
        reportError(error);
      }
    },

    async clear() {
      try {
        await strokeApi.clearBoard(boardId);
        strokes.clear();
        redoStack.clear();
        notifyCount();
        paint();
      } catch (error) {
        reportError(error);
      }
    },

    exportPng(title: string) {
      downloadPng(title, background, strokes.toArray());
    },

    strokeCount() {
      return strokes.size;
    },

    canUndo() {
      return strokes.size > 0;
    },

    canRedo() {
      return !redoStack.isEmpty();
    },
  };
}
