# Sprint 3 - Lumina (v0.3.0)

## Resumen

Este sprint completa las historias de estructuras de datos y archivos sobre Lumina:

- **H3.1** Lista doblemente enlazada (`src/shared/structures/linked-list.ts`): nodos con `prev/next`, `head/tail` y `size`. Soporta `append`, `prepend`, `removeAt`, `removeLast`, `clear`, `toArray`.
- **H3.2** Deshacer/Rehacer en el editor (`src/strokes/stroke.view.ts`): la secuencia de trazos usa la lista doblemente enlazada; el rehacer usa una pila (`Stack`). Atajos: `Ctrl+Z` (deshacer), `Ctrl+Y` o `Ctrl+Shift+Z` (rehacer). Los botones Deshacer/Rehacer se habilitan según el estado.
- **H3.3** Cola FIFO (`src/shared/structures/queue.ts`): nodos enlazados con `head/tail`, `enqueue`/`dequeue` O(1) (no usa `shift`). Se usa en la importación CSV para procesar filas en orden.
- **H3.4** Tabla hash (`src/shared/structures/hash-table.ts`): implementación propia (sin `Map`/objeto como diccionario interno), hash djb2, colisiones por encadenamiento y rehash al superar factor de carga 0.75. Se usa en importación CSV para resolver usuario/etiquetas por clave en O(1) promedio. Probada con 10.000 registros.
- **H5.2** Log de operaciones con descriptor de archivo (`src/shared/operation-log.ts`): abre `data/operaciones.log` con `fs.open('a')` (descriptor real `fd`), escribe una línea JSON por operación con `handle.write(...)` y cierra con `handle.close()` en el apagado ordenado (`src/app/server.ts`).
- **H5.3** CSV import/export:
  - Exportar: `GET /api/boards/export.csv` (también botón “Exportar CSV” en la UI).
  - Importar: `POST /api/boards/import` (texto CSV) y botones “Elegir CSV / Importar CSV” en la UI.
  - Formato: encabezados `id,title,ownerId,ownerEmail,background,tags,strokeCount,updatedAt`. La importación usa `title`, `ownerEmail` (o `ownerId`) y `tags` separadas por `|`.
- **H3.5 (bono)** Medición de memoria: ver sección abajo.

## Integración en el producto

- Editor de pizarra: deshacer/rehacer real sobre trazos guardados (UI + API).
- Importación CSV: valida con Zod, resuelve referencias con `HashTable` y procesa en orden con `Queue`.
- Operaciones de API (boards/strokes) quedan registradas en `data/operaciones.log`.

## Pruebas

- Unitarias: `tests/unit/structures.test.ts` (H3.1/H3.3/H3.4), `tests/unit/csv.test.ts` (H5.3), `tests/unit/operation-log.test.ts` (H5.2), más las existentes.
- Integración API: `tests/integration/boards.api.test.ts`.
- Comando de control: `npm run check`.

## H3.5 - Medición de memoria (DevTools)

1. Abrir Lumina en Chrome y abrir DevTools.
2. Pestaña **Memory**: tomar un *Heap snapshot* antes de cargar/importar datos.
3. Cargar muchas pizarras (semilla grande) o importar un CSV grande.
4. Tomar otro *Heap snapshot* y comparar (Comparison) para ver crecimiento de objetos/arreglos.
5. Alternativa rápida: en Console usar `performance.memory` (Chrome) antes/después para observar `usedJSHeapSize`.
6. Registrar captura/valores en la entrega del sprint.

## Cómo probar rápido

```bash
docker compose up -d
npm run migrate
npm run seed
npm run dev
```

- Abrir una pizarra, dibujar trazos, usar **Deshacer/Rehacer** o `Ctrl+Z` / `Ctrl+Y`.
- Probar **Exportar CSV** y luego **Importar CSV**.
- Revisar `data/operaciones.log` (se crea al arrancar la API).
