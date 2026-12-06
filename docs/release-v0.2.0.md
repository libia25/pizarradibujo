## Sprint 2 · Base de datos y API

- Modelo de 5 tablas (`users`, `boards`, `strokes`, `tags`, `board_tags`) con relación muchos a muchos.
- Migración `002_lumina_model.sql` con PK, FK, `NOT NULL`, `UNIQUE`, `CHECK` e índices.
- Semilla reproducible con 10.000 pizarras, 20.000 trazos y 30.000 relaciones.
- CRUD `/api/boards` con SQL parametrizado y 10 pruebas de integración.
- Screaming architecture: `boards`, `strokes`, `users`, `tags` y `board_tags`.
- TypeScript estricto, `DEBUG` solo en desarrollo y build de producción con Vite.
- Frontend de Lumina conectado a la API: lista, editor, etiquetas y exportación PNG.

**Verificación:** `npm run check`, `npm run test:integration`, `npm run test:e2e` y `npm run build` en verde.
