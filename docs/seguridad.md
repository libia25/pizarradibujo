# Revisión de seguridad (H11.3)

Revisión hecha en el Sprint 2 sobre Lumina. Cada fila indica qué se revisó y dónde está la
evidencia. Lo que todavía no aplica se marca como pendiente en lugar de darlo por aprobado.

| Riesgo | Qué revisé | Evidencia (archivo, prueba o captura) | ¿OK? |
| --- | --- | --- | --- |
| Inyección SQL | Todas las consultas usan parámetros `$1`, `$2`…; ningún dato del usuario se concatena | `src/boards/board.repository.ts`, `src/strokes/stroke.repository.ts`, `src/tags/tag.repository.ts`, `src/users/user.repository.ts`, `src/board_tags/board-tag.repository.ts` | Sí |
| Inyección SQL (prueba) | Un título con `'); DROP TABLE boards; --` se guarda como texto y la tabla sigue existiendo | `tests/integration/boards.api.test.ts` → «no permite inyección SQL en el título» | Sí |
| XSS | El frontend crea nodos con `document.createElement` y asigna `textContent`; no usa `innerHTML` con datos del usuario | `src/boards/board.view.ts`, `src/tags/tag.view.ts`, `src/users/user.view.ts`, `src/strokes/stroke.view.ts`, `clon/main.js` | Sí |
| Contraseñas | No hay inicio de sesión en el Sprint 2, así que no se guardan contraseñas | Pendiente para el sprint de autenticación | No aplica todavía |
| Control de acceso | La API es pública en este sprint; no hay roles ni usuario autenticado | Pendiente para el sprint de autenticación | No aplica todavía |
| Secretos | `.env` está en `.gitignore` y no hay ningún `.env` rastreado por Git; `.env.example` solo tiene valores locales | `.gitignore`, `.env.example`, `git ls-files` | Sí |
| Validación | Toda entrada de la API pasa por un esquema Zod del `*.model.ts`; el manejador central responde 400 | `src/app/create-app.ts`, `src/*/*.model.ts` | Sí |
| Errores de PostgreSQL | Las violaciones `UNIQUE` y `FOREIGN KEY` se traducen a 409 y 400, no a un 500 genérico | `src/app/create-app.ts` → `errorHandler` | Sí |
| Dependencias de producción | `body-parser` 2.3.0 tenía una vulnerabilidad alta de denegación de servicio; se actualizó a 2.4.0 dentro del rango que acepta Express | `npm update body-parser` · `npm audit --omit=dev` → **0 vulnerabilidades** | Sí |
| Dependencias de desarrollo | `npm audit` completo todavía reporta avisos en herramientas de lint/pruebas (`cross-spawn`, `minimatch`). No entran al paquete de producción ni al contenedor final | `npm audit` | Pendiente, sin impacto en producción |

## Notas

- La exportación PNG se genera en el navegador desde los trazos; no se sube ni se guarda un archivo
  ejecutable en el servidor.
- El límite de `express.json({ limit: '100kb' })` evita que una petición enorme agote la memoria.
- Los errores internos se registran con `logger.error`, pero al cliente solo se le devuelve un mensaje
  genérico para no revelar detalles del servidor.
- `body-parser` se actualizó de 2.3.0 a 2.4.0 con `npm update body-parser` (no con `npm audit fix`),
  porque Express 5.3.0 ya acepta `^2.3.0`; después se ejecutó `npm run check` para confirmar que nada
  se rompió.
- Los avisos que quedan son de herramientas de desarrollo. Se pueden revisar en otro sprint con
  `npm audit fix` y una corrida completa de `npm run check`, pero no afectan el paquete que se
  despliega.
