# Código comentado línea por línea

Este documento explica **línea por línea** el código de la **plantilla base** del repositorio `pizarradibujo`, con fines didácticos para un estudiante de 5.º semestre de Ingeniería de Sistemas. No reemplaza la lectura del código fuente: la complementa.

> **Alcance (Sprint 2):** las secciones de `src/app`, `src/tasks`, `db/seed.ts` y sus pruebas describen la
> **plantilla original** y se conservan porque el profesor la revisa. El código del producto **Lumina**
> (pizarras, trazos, usuarios, etiquetas y la relación muchos a muchos) está explicado en
> [`docs/sprint-2-codigo-comentado.md`](sprint-2-codigo-comentado.md). Cuando ambos documentos difieren,
> manda el código actual y el documento del Sprint 2.

> **Regla importante:** en las carpetas `src/shared/structures/` y `src/shared/algorithms/` solo se **explica** el código existente. No se entrega ni se reescribe la implementación pendiente que le corresponde al estudiante.

> **Seguridad:** no se incluyen secretos ni valores de archivos `.env`. Cuando una línea referencia una variable de entorno, se menciona su nombre, no su valor.

---

## 1. `src/app/server.ts`

**Propósito:** punto de entrada del backend. Carga configuración, crea la conexión a BD, arma la app Express, levanta el servidor HTTP y define el apagado ordenado ante señales del sistema.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Punto de entrada del servidor.` | Comentario que indica que este archivo es el inicio del servidor. |
| 2 | `// Node.js ejecuta este archivo TypeScript directamente (borra los tipos al cargar),` | Explica que Node ejecuta TS directamente en este proyecto, eliminando tipos en carga; no hay paso de compilación del backend. |
| 3 | `// por eso no hace falta compilar el backend.` | Completa la idea: el flujo de desarrollo es más simple porque Node corre el TS. |
| 4 | `import { loadConfig } from '../shared/config.ts';` | Importa la función que lee configuración desde variables de entorno. |
| 5 | `import { createPool } from '../shared/db.ts';` | Importa la fábrica del pool de conexiones PostgreSQL. |
| 6 | `import { createApp } from './create-app.ts';` | Importa la función que construye la aplicación Express. |
| 7 | `import { logger } from '../shared/logger.ts';` | Importa el logger compartido para registrar mensajes. |
| 8 | *(línea vacía)* | Separación visual entre imports y lógica. |
| 9 | `const config = loadConfig();` | Carga y valida la configuración al iniciar; si falta algo requerido, falla temprano. |
| 10 | `const pool = createPool(config.databaseUrl);` | Crea el pool de BD usando la URL de conexión obtenida de configuración. |
| 11 | `const app = createApp({ pool });` | Construye la app Express inyectando el pool; esto permite que las rutas usen la BD. |
| 12 | *(línea vacía)* | Separación visual. |
| 13 | `const server = app.listen(config.port, () => {` | Inicia el servidor HTTP en el puerto configurado; el callback se ejecuta cuando ya está escuchando. |
| 14 | `  logger.info(\`API escuchando en http://localhost:${config.port}\`);` | Registra un mensaje informativo con la URL local del servidor. |
| 15 | `});` | Cierra la llamada a `listen`. |
| 16 | *(línea vacía)* | Separación visual. |
| 17 | `// ── Unidad 4: manejo de señales ────────────────────────────────────────────────` | Encabezado de sección sobre señales del sistema operativo/proceso. |
| 18 | `// Ctrl+C en la terminal envía SIGINT. Docker y los servidores en la nube envían` | Explica cuándo llega `SIGINT`. |
| 19 | `// SIGTERM antes de apagar el contenedor. Si no las atendemos, el proceso muere` | Explica `SIGTERM` y el riesgo de no manejarla. |
| 20 | `// a mitad de una petición y se pueden perder datos.` | Describe la consecuencia: interrupción de peticiones y posible pérdida de datos. |
| 21 | `let closing = false;` | Bandera para evitar ejecutar el cierre más de una vez si llegan señales repetidas. |
| 22 | *(línea vacía)* | Separación visual. |
| 23 | `function shutdown(signal: NodeJS.Signals): void {` | Declara la función de apagado ordenado; recibe la señal (`SIGINT` o `SIGTERM`). |
| 24 | `  if (closing) return;` | Si ya se está cerrando, sale inmediatamente para no duplicar el proceso. |
| 25 | `  closing = true;` | Marca que el cierre ya inició. |
| 26 | `  logger.info(\`Recibida ${signal}: cerrando de forma ordenada…\`);` | Registra qué señal se recibió. |
| 27 | *(línea vacía)* | Separación visual. |
| 28 | `  // TODO H6.1: guarda aquí lo pendiente y cierra tus descriptores de archivo` | Nota pendiente para la historia H6.1: persistir/cerrar recursos antes de salir. |
| 29 | `  // (por ejemplo, el log de operaciones de H5.2) antes de terminar.` | Ejemplo concreto: cerrar el log de operaciones. |
| 30 | *(línea vacía)* | Separación visual. |
| 31 | `  server.close(async (error) => {` | Pide a Express/HTTP que deje de aceptar conexiones nuevas y espere a que terminen las activas; el callback corre al finalizar. |
| 32 | `    await pool.end();` | Cierra el pool de PostgreSQL, liberando conexiones a la BD. |
| 33 | `    logger.info('Cierre limpio: conexiones y servidor cerrados.');` | Confirma que el cierre fue ordenado. |
| 34 | `    process.exit(error ? 1 : 0);` | Termina el proceso: código 1 si hubo error al cerrar, 0 si todo bien. |
| 35 | `  });` | Cierra el callback de `server.close`. |
| 36 | *(línea vacía)* | Separación visual. |
| 37 | `  // Si algo se queda colgado, salimos a la fuerza a los 10 segundos.` | Explica el mecanismo de seguridad por bloqueo. |
| 38 | `  setTimeout(() => {` | Programa una salida forzada después de un tiempo. |
| 39 | `    logger.error('El cierre tardó demasiado; forzando la salida.');` | Registra que el cierre se atascó. |
| 40 | `    process.exit(1);` | Fuerza la salida con error si el cierre limpio no terminó. |
| 41 | `  }, 10_000).unref();` | Espera 10.000 ms; `unref()` evita que este timer impida que el proceso termine si ya no hay más trabajo. |
| 42 | `}` | Cierra la función `shutdown`. |
| 43 | *(línea vacía)* | Separación visual. |
| 44 | `process.on('SIGINT', shutdown);` | Registra el manejador para SIGINT (Ctrl+C). |
| 45 | `process.on('SIGTERM', shutdown);` | Registra el manejador para SIGTERM (apagado por Docker/plataforma). |

**Notas de la sección**
- **Señal (SIGINT/SIGTERM):** notificación del sistema operativo/proceso para indicar que el programa debe terminar. Manejarla permite cerrar recursos limpiamente.
- **Apagado ordenado (graceful shutdown):** dejar de recibir trabajo nuevo, terminar lo pendiente, cerrar conexiones/archivos y luego salir.
- **`unref()` en timers:** indica a Node que ese temporizador no debe mantener vivo el event loop por sí solo.

---

## 2. `src/app/create-app.ts`

**Propósito:** construye y configura la aplicación Express: middlewares, rutas, manejo de errores y entrega del frontend estático en producción.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Arma la aplicación Express: conecta las rutas de cada funcionalidad del producto.` | Describe la responsabilidad del archivo: ensamblar la app. |
| 2 | `// Recibe sus dependencias (el pool de la base de datos) en lugar de crearlas: así las` | Explica inyección de dependencias: recibe el pool desde afuera. |
| 3 | `// pruebas de integración pueden pasar la base de pruebas.` | Justifica el diseño: facilita pruebas con otra BD. |
| 4 | `import { existsSync } from 'node:fs';` | Importa función para comprobar si existe un directorio/archivo en disco. |
| 5 | `import path from 'node:path';` | Importa utilidades para manejar rutas de archivos de forma segura. |
| 6 | `import express, { type ErrorRequestHandler } from 'express';` | Importa Express y el tipo para middlewares de manejo de errores. |
| 7 | `import { ZodError } from 'zod';` | Importa la clase de error de Zod para detectar fallos de validación. |
| 8 | `import type { Pool } from '../shared/db.ts';` | Importa solo el tipo `Pool` para tipar la dependencia; no carga código en runtime. |
| 9 | `import { logger } from '../shared/logger.ts';` | Importa el logger. |
| 10 | `import { createTaskRepository } from '../tasks/task.repository.ts';` | Importa la fábrica del repositorio de tareas. |
| 11 | `import { createTaskRouter } from '../tasks/task.routes.ts';` | Importa la fábrica del router de tareas. |
| 12 | *(línea vacía)* | Separación visual. |
| 13 | `const webDist = path.resolve(import.meta.dirname, '../../dist/web');` | Calcula la ruta absoluta donde Vite deja el frontend construido. |
| 14 | *(línea vacía)* | Separación visual. |
| 15 | `const errorHandler: ErrorRequestHandler = (error, _req, res, _next) => {` | Define un middleware de error de Express (4 parámetros). `_req` y `_next` indican parámetros no usados. |
| 16 | `  if (error instanceof ZodError) {` | Si el error viene de validación Zod, responde como error de datos del cliente. |
| 17 | `    res.status(400).json({ error: 'Datos no válidos', issues: error.issues });` | Devuelve HTTP 400 con detalle de issues de validación. |
| 18 | `    return;` | Evita seguir ejecutando el manejador. |
| 19 | `  }` | Cierra el `if`. |
| 20 | `  logger.error('Error no controlado', error);` | Registra errores inesperados en el servidor. |
| 21 | `  res.status(500).json({ error: 'Error interno del servidor' });` | Responde con error genérico 500 sin filtrar detalles internos al cliente. |
| 22 | `};` | Cierra el error handler. |
| 23 | *(línea vacía)* | Separación visual. |
| 24 | `export function createApp({ pool }: { pool: Pool }) {` | Exporta la fábrica de la app; recibe un objeto con `pool` tipado. |
| 25 | `  const app = express();` | Crea la instancia de aplicación Express. |
| 26 | `  app.disable('x-powered-by');` | Quita la cabecera `X-Powered-By` para no exponer que se usa Express. |
| 27 | `  app.use(express.json({ limit: '100kb' }));` | Middleware para parsear JSON del body; limita tamaño a 100kb para reducir abuso. |
| 28 | *(línea vacía)* | Separación visual. |
| 29 | `  app.use((req, _res, next) => {` | Middleware simple de logging por cada petición. |
| 30 | `    logger.debug(\`${req.method} ${req.url}\`);` | Registra método HTTP y URL solo en modo debug. |
| 31 | `    next();` | Pasa el control al siguiente middleware/ruta. |
| 32 | `  });` | Cierra el middleware. |
| 33 | *(línea vacía)* | Separación visual. |
| 34 | `  app.get('/api/health', async (_req, res) => {` | Define endpoint de salud para verificar que la API responde y la BD está accesible. |
| 35 | `    await pool.query('SELECT 1');` | Ejecuta una consulta trivial para confirmar conectividad con PostgreSQL. |
| 36 | `    res.json({ status: 'ok' });` | Responde JSON indicando estado saludable. |
| 37 | `  });` | Cierra la ruta health. |
| 38 | *(línea vacía)* | Separación visual. |
| 39 | `  // Una línea por funcionalidad. Cuando agregues src/sales, aquí va /api/sales.` | Comentario guía de la screaming architecture: cada feature se monta aquí. |
| 40 | `  app.use('/api/tasks', createTaskRouter(createTaskRepository(pool)));` | Compone repositorio + router de tareas e lo monta bajo `/api/tasks`. |
| 41 | *(línea vacía)* | Separación visual. |
| 42 | `  app.use('/api', (_req, res) => {` | Catch-all para rutas `/api/*` no encontradas. |
| 43 | `    res.status(404).json({ error: 'Ruta no encontrada' });` | Responde 404 JSON para API desconocida. |
| 44 | `  });` | Cierra el catch-all de API. |
| 45 | *(línea vacía)* | Separación visual. |
| 46 | `  // En producción el mismo servidor entrega el frontend ya construido (npm run build).` | Explica modo producción: Express sirve archivos estáticos. |
| 47 | `  if (existsSync(webDist)) {` | Solo configura estáticos si existe la carpeta `dist/web`. |
| 48 | `    app.use(express.static(webDist));` | Sirve archivos estáticos (JS, CSS, assets) generados por Vite. |
| 49 | `    app.get(/^\/(?!api\/).*/, (_req, res) => {` | Para cualquier ruta que no empiece por `/api/`, devuelve `index.html` (soporte SPA). |
| 50 | `      res.sendFile(path.join(webDist, 'index.html'));` | Envía el HTML principal del frontend. |
| 51 | `    });` | Cierra la ruta SPA fallback. |
| 52 | `  }` | Cierra el `if` de frontend estático. |
| 53 | *(línea vacía)* | Separación visual. |
| 54 | `  app.use(errorHandler);` | Registra el manejador de errores al final, como requiere Express. |
| 55 | `  return app;` | Devuelve la app configurada. |
| 56 | `}` | Cierra `createApp`. |

**Notas de la sección**
- **Middleware:** función que intercepta petición/respuesta antes de llegar a la ruta final o al siguiente middleware.
- **Inyección de dependencias:** pasar dependencias (como `pool`) desde afuera en vez de crearlas dentro; mejora pruebas y desacople.
- **Zod:** librería de validación/esquemas; aquí se usa para detectar datos inválidos y responder 400.

---

## 3. `src/app/web/main.ts`

**Propósito:** punto de entrada del frontend. Arranca la vista de la funcionalidad de tareas.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Punto de entrada del frontend. Solo arranca las pantallas de cada funcionalidad;` | Indica que este archivo solo inicia vistas, no contiene lógica de negocio. |
| 2 | `// la lógica de cada una vive en su propia carpeta (src/tasks, src/sales, src/products…).` | Refuerza la organización por funcionalidad. |
| 3 | `import { startTaskView } from '../../tasks/task.view.ts';` | Importa la función que inicializa la pantalla de tareas. |
| 4 | *(línea vacía)* | Separación visual. |
| 5 | `startTaskView();` | Ejecuta el arranque de la vista de tareas al cargar el frontend. |

---

## 4. `src/shared/config.ts`

**Propósito:** centraliza la lectura de configuración desde variables de entorno y falla con mensaje claro si falta una variable obligatoria.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Configuración por entorno (Unidad 1).` | Contextualiza el archivo en la unidad de configuración por entorno. |
| 2 | `// Equivale a la "compilación condicional" de C: el mismo código se comporta` | Analogía didáctica con C para entender variación por entorno. |
| 3 | `// distinto según las variables de entorno, sin cambiar una línea.` | Explica que el comportamiento cambia por configuración externa. |
| 4 | *(línea vacía)* | Separación visual. |
| 5 | `export type Config = {` | Define el tipo de configuración que usa la app. |
| 6 | `  port: number;` | Puerto HTTP donde escuchará el servidor. |
| 7 | `  databaseUrl: string;` | Cadena de conexión a PostgreSQL. |
| 8 | `  debug: boolean;` | Bandera para activar logs de depuración. |
| 9 | `  isProduction: boolean;` | Indica si corre en modo producción. |
| 10 | `};` | Cierra el tipo. |
| 11 | *(línea vacía)* | Separación visual. |
| 12 | `function required(name: string): string {` | Helper que exige que una variable de entorno exista. |
| 13 | `  const value = process.env[name];` | Lee la variable del entorno del proceso. |
| 14 | `  if (!value) {` | Si no hay valor, considera la configuración incompleta. |
| 15 | `    throw new Error(\`Falta la variable de entorno ${name}. Copia .env.example a .env y revisa sus valores.\`);` | Lanza error con instrucción accionable; menciona el nombre, no un valor secreto. |
| 16 | `  }` | Cierra el `if`. |
| 17 | `  return value;` | Devuelve el valor validado. |
| 18 | `}` | Cierra `required`. |
| 19 | *(línea vacía)* | Separación visual. |
| 20 | `export function loadConfig(): Config {` | Exporta la función que construye el objeto de configuración. |
| 21 | `  return {` | Devuelve la configuración tipada. |
| 22 | `    port: Number(process.env.PORT ?? 3000),` | Usa `PORT` si existe; si no, 3000. Convierte a número. |
| 23 | `    databaseUrl: required('DATABASE_URL'),` | Exige `DATABASE_URL`; sin ella la app no puede usar la BD. |
| 24 | `    debug: process.env.DEBUG === 'true',` | Activa debug solo cuando la variable vale exactamente `true`. |
| 25 | `    isProduction: process.env.NODE_ENV === 'production',` | Marca producción cuando `NODE_ENV` es `production`. |
| 26 | `  };` | Cierra el objeto. |
| 27 | `}` | Cierra `loadConfig`. |

**Notas de la sección**
- **Variable de entorno:** valor configurado fuera del código (sistema, `.env`, Docker, CI) que afecta el comportamiento en runtime.

---

## 5. `src/shared/db.ts`

**Propósito:** crear un pool de conexiones PostgreSQL con `pg`, sin ORM.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Conexión a PostgreSQL con el driver \`pg\`, sin ORM.` | Declara la decisión técnica: usar driver directo, no ORM. |
| 2 | `// Un Pool reutiliza conexiones abiertas en vez de abrir una por cada consulta.` | Explica por qué usar pool: eficiencia y reutilización. |
| 3 | `import pg from 'pg';` | Importa la librería `pg`. |
| 4 | *(línea vacía)* | Separación visual. |
| 5 | `export type { Pool } from 'pg';` | Reexporta el tipo `Pool` para que otros módulos tipen sin importar `pg` directamente. |
| 6 | *(línea vacía)* | Separación visual. |
| 7 | `export function createPool(connectionString: string): pg.Pool {` | Fábrica que recibe la cadena de conexión y devuelve un pool. |
| 8 | `  return new pg.Pool({ connectionString, max: 10 });` | Crea el pool con máximo 10 conexiones simultáneas. |
| 9 | `}` | Cierra la función. |

**Notas de la sección**
- **Pool de conexiones:** conjunto de conexiones abiertas reutilizables; evita el costo de abrir/cerrar conexión por consulta.
- **ORM:** capa que mapea objetos a tablas; el proyecto lo evita por regla y usa SQL manual.

---

## 6. `src/shared/logger.ts`

**Propósito:** proveer un logger mínimo con niveles `info`, `error` y `debug`, donde `debug` solo aparece cuando `DEBUG=true`.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Registro mínimo. \`debug\` solo escribe cuando DEBUG=true (historia H2.2).` | Describe el comportamiento del logger y su condición de debug. |
| 2 | `// En producción no debe aparecer ningún mensaje de depuración.` | Aclara expectativa de producción. |
| 3 | *(línea vacía)* | Separación visual. |
| 4 | `const debugEnabled = process.env.DEBUG === 'true';` | Calcula una vez al cargar el módulo si el debug está habilitado. |
| 5 | *(línea vacía)* | Separación visual. |
| 6 | `function stamp(): string {` | Función auxiliar para generar timestamp. |
| 7 | `  return new Date().toISOString();` | Devuelve fecha/hora actual en formato ISO 8601. |
| 8 | `}` | Cierra `stamp`. |
| 9 | *(línea vacía)* | Separación visual. |
| 10 | `export const logger = {` | Exporta un objeto logger con métodos. |
| 11 | `  info(message: string): void {` | Método para mensajes informativos. |
| 12 | `    console.log(\`${stamp()} INFO  ${message}\`);` | Imprime en stdout con timestamp y nivel INFO. |
| 13 | `  },` | Cierra `info`. |
| 14 | `  error(message: string, error?: unknown): void {` | Método para errores; acepta error opcional de tipo desconocido. |
| 15 | `    console.error(\`${stamp()} ERROR ${message}\`, error ?? '');` | Imprime en stderr; si no hay error, agrega cadena vacía. |
| 16 | `  },` | Cierra `error`. |
| 17 | `  debug(message: string): void {` | Método para depuración. |
| 18 | `    if (debugEnabled) console.log(\`${stamp()} DEBUG ${message}\`);` | Solo imprime si `DEBUG=true`. |
| 19 | `  },` | Cierra `debug`. |
| 20 | `};` | Cierra el objeto logger. |

## 7. `src/shared/http-client.ts`

**Propósito:** cliente HTTP genérico del frontend. Centraliza las llamadas `fetch` a la API y el manejo básico de errores.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Cliente HTTP genérico del frontend. Cada funcionalidad (por ejemplo src/tasks/task.api.ts)` | Explica que este módulo es reutilizable por cualquier feature del frontend. |
| 2 | `// lo usa para hablar con la API; aquí no hay nada de ninguna funcionalidad en particular.` | Refuerza que no contiene lógica específica de tareas. |
| 3 | *(línea vacía)* | Separación visual. |
| 4 | `export async function request<T>(path: string, init?: RequestInit): Promise<T> {` | Declara función genérica `request`; `T` es el tipo esperado de respuesta. |
| 5 | `  const response = await fetch(\`/api${path}\`, {` | Hace la petición HTTP al backend, prefijando `/api`. |
| 6 | `    headers: { 'Content-Type': 'application/json' },` | Envía cabecera indicando cuerpo JSON por defecto. |
| 7 | `    ...init,` | Permite sobrescribir/agregar opciones (`method`, `body`, etc.). |
| 8 | `  });` | Cierra la configuración de `fetch`. |
| 9 | `  if (!response.ok) {` | Si el status HTTP no es 2xx, entra al manejo de error. |
| 10 | `    const body = (await response.json().catch(() => ({}))) as {` | Intenta leer JSON del error; si falla, usa objeto vacío para no romper. |
| 11 | `      error?: string;` | Campo opcional de mensaje de error. |
| 12 | `      issues?: { message: string }[];` | Campo opcional con issues de validación (formato típico de Zod). |
| 13 | `    };` | Cierra el type assertion del body. |
| 14 | `    // Si Zod rechazó los datos, mostramos su mensaje concreto (ej.: "El título es obligatorio").` | Explica prioridad de mensaje de validación. |
| 15 | `    throw new Error(body.issues?.[0]?.message ?? body.error ?? \`Error ${response.status}\`);` | Lanza error con el mejor mensaje disponible: issue, error general o status. |
| 16 | `  }` | Cierra el `if` de error. |
| 17 | `  return (response.status === 204 ? undefined : await response.json()) as T;` | Si es 204 No Content devuelve `undefined`; si no, parsea JSON y lo castea a `T`. |
| 18 | `}` | Cierra la función. |

**Notas de la sección**
- **Genéricos (`<T>`):** permiten que la función trabaje con distintos tipos de respuesta manteniendo tipado.
- **`fetch`:** API del navegador/entorno web para hacer peticiones HTTP.

---

## 8. `src/shared/operation-log.ts`

**Propósito:** definir la interfaz y el punto de entrada para un log de operaciones append-only usando descriptores de archivo. La implementación está pendiente (H5.2).

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Historia H5.2 · Log de operaciones con descriptores de archivo (Unidad 3).` | Identifica la historia y la unidad temática. |
| 2 | `//` | Línea de comentario vacía para legibilidad. |
| 3 | `// Tu tarea: implementar un log "append-only" (solo se agrega al final) donde cada` | Describe el objetivo de la historia. |
| 4 | `// operación de escritura de la API (crear, editar, borrar) deja una línea JSON.` | Especifica el formato/contenido esperado por registro. |
| 5 | `// Guárdalo en la carpeta data/ (por ejemplo data/operaciones.log): está en .gitignore y,` | Indica ubicación sugerida y por qué es adecuada. |
| 6 | `// dentro de Docker, es la carpeta donde la aplicación tiene permiso de escritura.` | Da contexto de permisos en contenedor. |
| 7 | `//` | Separador de comentario. |
| 8 | `// Reglas de la historia:` | Introduce requisitos. |
| 9 | `//   1. Abre el archivo UNA vez con \`open\` de 'node:fs/promises' en modo 'a' (append).` | Requisito 1: abrir una vez en modo append. |
| 10 | `//      Eso te devuelve un FileHandle: el descriptor de archivo que el sistema operativo` | Explica qué es el `FileHandle`/descriptor. |
| 11 | `//      te prestó. Imprime \`handle.fd\` para ver su número.` | Sugiere inspeccionar el número de descriptor. |
| 12 | `//   2. Escribe cada operación con \`handle.write(...)\`.` | Requisito 2: escribir usando el handle. |
| 13 | `//   3. Ciérralo con \`handle.close()\` cuando el servidor se apague (ver H6.1 en src/app/server.ts).` | Requisito 3: cerrar al apagar. |
| 14 | `//      Un descriptor que no se cierra es un recurso que el sistema no recupera.` | Advierte sobre fuga de recursos. |
| 15 | `//` | Separador. |
| 16 | `// En la defensa te preguntarán: ¿qué es un descriptor?, ¿por qué hay que cerrarlo?,` | Anticipa preguntas de evaluación. |
| 17 | `// ¿qué pasa si el proceso muere sin cerrarlo?` | Completa las preguntas de defensa. |
| 18 | *(línea vacía)* | Separación visual. |
| 19 | `export type OperationLog = {` | Define el contrato/tipo del log de operaciones. |
| 20 | `  write(entry: { action: string; entity: string; id?: number }): Promise<void>;` | Método para escribir una entrada; es async porque escribir a disco es I/O. |
| 21 | `  close(): Promise<void>;` | Método para cerrar el recurso. |
| 22 | `};` | Cierra el tipo. |
| 23 | *(línea vacía)* | Separación visual. |
| 24 | `export async function openOperationLog(_path: string): Promise<OperationLog> {` | Declara la función que debería abrir el log; `_path` indica parámetro aún no usado. |
| 25 | `  throw new Error('Pendiente: historia H5.2');` | Implementación pendiente: lanza error explícito hasta que el estudiante la complete. |
| 26 | `}` | Cierra la función. |

**Notas de la sección**
- **Descriptor de archivo (file descriptor):** identificador numérico que el sistema operativo asigna a un archivo abierto; debe cerrarse para liberar el recurso.
- **Append-only:** patrón donde solo se agregan registros al final; útil para auditoría/logs simples.

---

## 9. `src/tasks/task.model.ts`

**Propósito:** definir el contrato de datos de la funcionalidad tareas: esquema de entrada con Zod y tipos TypeScript compartidos.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Modelo de la funcionalidad "tareas": tipos y validaciones que usan tanto la API como el frontend.` | Explica que este modelo es compartido entre capas. |
| 2 | `// "tasks" es solo la funcionalidad de EJEMPLO de la plantilla: crea una carpeta por cada` | Aclara que `tasks` es ejemplo de plantilla. |
| 3 | `// funcionalidad de tu producto (src/sales, src/products…) y borra esta cuando ya no la necesites.` | Indica cómo evolucionar el proyecto. |
| 4 | `import { z } from 'zod';` | Importa Zod para definir esquemas de validación. |
| 5 | *(línea vacía)* | Separación visual. |
| 6 | `/** Lo que el cliente envía para crear o editar una tarea. Zod valida en tiempo de ejecución. */` | JSDoc que describe el propósito del esquema. |
| 7 | `export const TaskInput = z.object({` | Crea un esquema Zod para el input de tarea. |
| 8 | `  title: z.string().trim().min(1, 'El título es obligatorio').max(120, 'Máximo 120 caracteres'),` | Valida `title`: string, recorta espacios, exige 1..120 chars, con mensajes personalizados. |
| 9 | `  done: z.boolean().default(false),` | Valida `done` como booleano; si falta, usa `false`. |
| 10 | `});` | Cierra el esquema. |
| 11 | *(línea vacía)* | Separación visual. |
| 12 | `/** El tipo TypeScript se deduce del esquema: una sola fuente de verdad. */` | Explica la ventaja de inferir tipos desde Zod. |
| 13 | `export type TaskInput = z.infer<typeof TaskInput>;` | Crea el tipo TS a partir del esquema Zod; mismo nombre, distinto "espacio" (tipo vs valor). |
| 14 | *(línea vacía)* | Separación visual. |
| 15 | `/** Lo que la API devuelve. */` | JSDoc para el tipo de salida. |
| 16 | `export type Task = {` | Define la forma de una tarea devuelta por la API. |
| 17 | `  id: number;` | Identificador numérico. |
| 18 | `  title: string;` | Título de la tarea. |
| 19 | `  done: boolean;` | Estado de completitud. |
| 20 | `  createdAt: string;` | Fecha de creación en formato string ISO (serializable en JSON). |
| 21 | `};` | Cierra el tipo `Task`. |

**Notas de la sección**
- **Zod:** valida datos en runtime (cuando llegan peticiones). TypeScript solo valida en compilación/typecheck.
- **`z.infer`:** obtiene el tipo TypeScript desde un esquema Zod, evitando duplicar definiciones.

---

## 10. `src/tasks/task.repository.ts`

**Propósito:** encapsular todo el acceso SQL de la entidad `tasks`. Es el único lugar donde se escriben consultas para esta funcionalidad.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Repositorio: el ÚNICO lugar donde se escribe SQL para la entidad "tasks".` | Establece la regla de responsabilidad del repositorio. |
| 2 | `// Regla de seguridad (H10.4 y H11.3): toda consulta es parametrizada ($1, $2...).` | Recalca uso de parámetros para seguridad. |
| 3 | `// Nunca concatenes texto del usuario dentro del SQL: eso abre la puerta a la inyección SQL.` | Advierte contra inyección SQL. |
| 4 | `import type { Pool } from '../shared/db.ts';` | Importa tipo `Pool` para tipar el parámetro. |
| 5 | `import type { Task, TaskInput } from './task.model.ts';` | Importa tipos del modelo de tareas. |
| 6 | *(línea vacía)* | Separación visual. |
| 7 | `type TaskRow = {` | Tipo interno que representa una fila tal como viene de PostgreSQL. |
| 8 | `  id: number;` | Columna `id`. |
| 9 | `  title: string;` | Columna `title`. |
| 10 | `  done: boolean;` | Columna `done`. |
| 11 | `  created_at: Date;` | Columna `created_at`; `pg` la entrega como `Date`. |
| 12 | `};` | Cierra `TaskRow`. |
| 13 | *(línea vacía)* | Separación visual. |
| 14 | `const COLUMNS = 'id, title, done, created_at';` | Constante con columnas seleccionadas para reutilizar en consultas. |
| 15 | *(línea vacía)* | Separación visual. |
| 16 | `function toTask(row: TaskRow): Task {` | Convierte una fila de BD al formato de API. |
| 17 | `  return { id: row.id, title: row.title, done: row.done, createdAt: row.created_at.toISOString() };` | Mapea snake_case de BD a camelCase de API y convierte fecha a ISO string. |
| 18 | `}` | Cierra `toTask`. |
| 19 | *(línea vacía)* | Separación visual. |
| 20 | `export function createTaskRepository(pool: Pool) {` | Fábrica del repositorio; recibe el pool. |
| 21 | `  return {` | Devuelve un objeto con métodos CRUD. |
| 22 | `    async list(): Promise<Task[]> {` | Lista tareas. |
| 23 | `      const { rows } = await pool.query<TaskRow>(` | Ejecuta consulta tipada; extrae `rows`. |
| 24 | `        \`SELECT ${COLUMNS} FROM tasks ORDER BY created_at DESC, id DESC LIMIT 500\`,` | Selecciona tareas recientes primero; limita a 500 para evitar respuestas enormes. |
| 25 | `      );` | Cierra la consulta. |
| 26 | `      return rows.map(toTask);` | Convierte cada fila al tipo `Task`. |
| 27 | `    },` | Cierra `list`. |
| 28 | *(línea vacía)* | Separación visual. |
| 29 | `    async findById(id: number): Promise<Task \| null> {` | Busca una tarea por id. |
| 30 | `      const { rows } = await pool.query<TaskRow>(\`SELECT ${COLUMNS} FROM tasks WHERE id = $1\`, [id]);` | Consulta parametrizada: `$1` se reemplaza por `id` de forma segura. |
| 31 | `      const row = rows[0];` | Toma la primera fila (si existe). |
| 32 | `      return row ? toTask(row) : null;` | Devuelve tarea o `null` si no se encontró. |
| 33 | `    },` | Cierra `findById`. |
| 34 | *(línea vacía)* | Separación visual. |
| 35 | `    async create(input: TaskInput): Promise<Task> {` | Crea una tarea. |
| 36 | `      const { rows } = await pool.query<TaskRow>(` | Ejecuta INSERT. |
| 37 | `        \`INSERT INTO tasks (title, done) VALUES ($1, $2) RETURNING ${COLUMNS}\`,` | Inserta con parámetros y devuelve la fila creada usando `RETURNING`. |
| 38 | `        [input.title, input.done],` | Valores parametrizados. |
| 39 | `      );` | Cierra consulta. |
| 40 | `      return toTask(rows[0]!);` | Convierte la fila retornada; `!` asume que existe porque INSERT RETURNING debe devolverla. |
| 41 | `    },` | Cierra `create`. |
| 42 | *(línea vacía)* | Separación visual. |
| 43 | `    async update(id: number, input: TaskInput): Promise<Task \| null> {` | Actualiza una tarea existente. |
| 44 | `      const { rows } = await pool.query<TaskRow>(` | Ejecuta UPDATE. |
| 45 | `        \`UPDATE tasks SET title = $2, done = $3 WHERE id = $1 RETURNING ${COLUMNS}\`,` | Actualiza por id; usa parámetros para todos los valores. |
| 46 | `        [id, input.title, input.done],` | Pasa valores en el orden de `$1,$2,$3`. |
| 47 | `      );` | Cierra consulta. |
| 48 | `      const row = rows[0];` | Obtiene fila actualizada si el id existía. |
| 49 | `      return row ? toTask(row) : null;` | Devuelve la tarea actualizada o `null`. |
| 50 | `    },` | Cierra `update`. |
| 51 | *(línea vacía)* | Separación visual. |
| 52 | `    async remove(id: number): Promise<boolean> {` | Elimina una tarea. |
| 53 | `      const result = await pool.query('DELETE FROM tasks WHERE id = $1', [id]);` | Ejecuta DELETE parametrizado. |
| 54 | `      return (result.rowCount ?? 0) > 0;` | Devuelve `true` si se eliminó al menos una fila. |
| 55 | `    },` | Cierra `remove`. |
| 56 | `  };` | Cierra el objeto repositorio. |
| 57 | `}` | Cierra `createTaskRepository`. |
| 58 | *(línea vacía)* | Separación visual. |
| 59 | `export type TaskRepository = ReturnType<typeof createTaskRepository>;` | Define el tipo del repositorio a partir del retorno de la fábrica; evita duplicar interfaz. |

**Notas de la sección**
- **SQL parametrizado (`$1`, `$2`):** los valores se envían aparte de la consulta; el motor los trata como datos, no como código SQL. Previene inyección SQL.
- **`RETURNING`:** cláusula de PostgreSQL que devuelve filas afectadas por INSERT/UPDATE/DELETE.

## 11. `src/tasks/task.routes.ts`

**Propósito:** definir las rutas HTTP de la funcionalidad tareas. Valida entrada, llama al repositorio y responde con el código HTTP adecuado.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Rutas HTTP de la entidad de ejemplo. Cada ruta: valida la entrada con Zod,` | Describe el patrón de cada endpoint. |
| 2 | `// llama al repositorio y responde con el código HTTP correcto.` | Completa el flujo: validar -> repositorio -> respuesta. |
| 3 | `//` | Separador. |
| 4 | `//   GET    /api/tasks       200 lista` | Documenta endpoint de listado. |
| 5 | `//   GET    /api/tasks/:id   200 una tarea · 404 si no existe` | Documenta endpoint de detalle. |
| 6 | `//   POST   /api/tasks       201 creada    · 400 si los datos no son válidos` | Documenta creación. |
| 7 | `//   PUT    /api/tasks/:id   200 editada   · 400 · 404` | Documenta actualización. |
| 8 | `//   DELETE /api/tasks/:id   204 sin contenido · 404` | Documenta eliminación. |
| 9 | `import { Router } from 'express';` | Importa el constructor de routers de Express. |
| 10 | `import { z } from 'zod';` | Importa Zod para validar el parámetro `id`. |
| 11 | `import { TaskInput } from './task.model.ts';` | Importa el esquema de entrada de tarea. |
| 12 | `import type { TaskRepository } from './task.repository.ts';` | Importa el tipo del repositorio para tipar la dependencia. |
| 13 | *(línea vacía)* | Separación visual. |
| 14 | `const IdParam = z.coerce.number().int().positive();` | Esquema Zod que convierte el param string a número, exige entero positivo. |
| 15 | *(línea vacía)* | Separación visual. |
| 16 | `export function createTaskRouter(tasks: TaskRepository): Router {` | Fábrica del router; recibe un repositorio ya creado. |
| 17 | `  const router = Router();` | Crea una instancia de router. |
| 18 | *(línea vacía)* | Separación visual. |
| 19 | `  router.get('/', async (_req, res) => {` | Maneja GET `/api/tasks/`. |
| 20 | `    res.json(await tasks.list());` | Obtiene lista del repositorio y la responde como JSON. |
| 21 | `  });` | Cierra ruta. |
| 22 | *(línea vacía)* | Separación visual. |
| 23 | `  router.get('/:id', async (req, res) => {` | Maneja GET por id. |
| 24 | `    const task = await tasks.findById(IdParam.parse(req.params.id));` | Valida/convierte `id` y busca la tarea. |
| 25 | `    if (!task) {` | Si no existe, responde 404. |
| 26 | `      res.status(404).json({ error: 'Tarea no encontrada' });` | Cuerpo JSON de no encontrado. |
| 27 | `      return;` | Corta la ejecución. |
| 28 | `    }` | Cierra `if`. |
| 29 | `    res.json(task);` | Devuelve la tarea encontrada. |
| 30 | `  });` | Cierra ruta. |
| 31 | *(línea vacía)* | Separación visual. |
| 32 | `  router.post('/', async (req, res) => {` | Maneja creación de tarea. |
| 33 | `    const input = TaskInput.parse(req.body);` | Valida el body con Zod; si falla, lanza `ZodError` que captura el error handler global. |
| 34 | `    res.status(201).json(await tasks.create(input));` | Crea en BD y responde 201 Created con la tarea. |
| 35 | `  });` | Cierra ruta. |
| 36 | *(línea vacía)* | Separación visual. |
| 37 | `  router.put('/:id', async (req, res) => {` | Maneja actualización completa por id. |
| 38 | `    const task = await tasks.update(IdParam.parse(req.params.id), TaskInput.parse(req.body));` | Valida id y body; intenta actualizar. |
| 39 | `    if (!task) {` | Si no existía la tarea, 404. |
| 40 | `      res.status(404).json({ error: 'Tarea no encontrada' });` | Respuesta de no encontrado. |
| 41 | `      return;` | Corta ejecución. |
| 42 | `    }` | Cierra `if`. |
| 43 | `    res.json(task);` | Devuelve la tarea actualizada. |
| 44 | `  });` | Cierra ruta. |
| 45 | *(línea vacía)* | Separación visual. |
| 46 | `  router.delete('/:id', async (req, res) => {` | Maneja eliminación. |
| 47 | `    const removed = await tasks.remove(IdParam.parse(req.params.id));` | Valida id e intenta borrar. |
| 48 | `    res.status(removed ? 204 : 404).end();` | 204 si eliminó, 404 si no existía; `end()` envía respuesta sin body. |
| 49 | `  });` | Cierra ruta. |
| 50 | *(línea vacía)* | Separación visual. |
| 51 | `  return router;` | Devuelve el router configurado. |
| 52 | `}` | Cierra la fábrica. |

**Notas de la sección**
- **`z.coerce.number()`:** convierte el valor recibido (normalmente string en `req.params`) a número antes de validar.
- **Códigos HTTP:** 200 OK, 201 creado, 204 sin contenido, 400 datos inválidos, 404 no encontrado.

---

## 12. `src/tasks/task.api.ts`

**Propósito:** cliente API del frontend para tareas. Envuelve `request` con rutas y tipos concretos de la funcionalidad.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Llamadas del frontend a la API de tareas. Comparte los tipos con el servidor` | Explica que frontend y backend comparten contrato de tipos. |
| 2 | `// (task.model.ts): si cambias un campo, TypeScript te avisa en ambos lados.` | Beneficio del tipado compartido. |
| 3 | `import { request } from '../shared/http-client.ts';` | Importa el cliente HTTP genérico. |
| 4 | `import type { Task, TaskInput } from './task.model.ts';` | Importa tipos de dominio. |
| 5 | *(línea vacía)* | Separación visual. |
| 6 | `export const taskApi = {` | Exporta un objeto con métodos de API para tareas. |
| 7 | `  list: () => request<Task[]>('/tasks'),` | GET lista de tareas. |
| 8 | `  create: (input: TaskInput) => request<Task>('/tasks', { method: 'POST', body: JSON.stringify(input) }),` | POST crea tarea; serializa input a JSON. |
| 9 | `  update: (id: number, input: TaskInput) =>` | PUT actualiza tarea por id (firma en dos líneas). |
| 10 | `    request<Task>(\`/tasks/${id}\`, { method: 'PUT', body: JSON.stringify(input) }),` | Envía PUT con body JSON. |
| 11 | `  remove: (id: number) => request<void>(\`/tasks/${id}\`, { method: 'DELETE' }),` | DELETE elimina tarea; espera respuesta sin contenido (`void`). |
| 12 | `};` | Cierra el objeto `taskApi`. |

---

## 13. `src/tasks/task.view.ts`

**Propósito:** implementar la interfaz web de tareas con TypeScript y DOM nativo, sin framework. Maneja renderizado, eventos y llamadas a la API.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Pantalla de la funcionalidad "tareas": TypeScript + DOM, sin framework.` | Indica el enfoque técnico de la vista. |
| 2 | `// src/app/web/main.ts la arranca con startTaskView().` | Indica dónde se inicia. |
| 3 | `import { taskApi } from './task.api.ts';` | Importa cliente API de tareas. |
| 4 | `import type { Task } from './task.model.ts';` | Importa tipo `Task`. |
| 5 | *(línea vacía)* | Separación visual. |
| 6 | `function byId<T extends HTMLElement>(id: string): T {` | Helper genérico para obtener un elemento por id con tipo esperado. |
| 7 | `  const element = document.getElementById(id);` | Busca el elemento en el DOM. |
| 8 | `  if (!element) throw new Error(\`No existe el elemento #${id}\`);` | Falla rápido si falta un elemento esperado en el HTML. |
| 9 | `  return element as T;` | Retorna el elemento casteado al tipo genérico. |
| 10 | `}` | Cierra `byId`. |
| 11 | *(línea vacía)* | Separación visual. |
| 12 | `export function startTaskView(): void {` | Función principal que inicializa la vista. |
| 13 | `  const form = byId<HTMLFormElement>('task-form');` | Obtiene el formulario. |
| 14 | `  const titleInput = byId<HTMLInputElement>('task-title');` | Obtiene el input de título. |
| 15 | `  const formError = byId<HTMLParagraphElement>('form-error');` | Obtiene el párrafo para errores. |
| 16 | `  const list = byId<HTMLUListElement>('task-list');` | Obtiene la lista donde se renderizan tareas. |
| 17 | `  const count = byId<HTMLSpanElement>('task-count');` | Obtiene el contador de tareas. |
| 18 | `  const emptyState = byId<HTMLParagraphElement>('empty-state');` | Obtiene mensaje de estado vacío. |
| 19 | *(línea vacía)* | Separación visual. |
| 20 | `  let tasks: Task[] = [];` | Estado local en memoria de las tareas cargadas. |
| 21 | *(línea vacía)* | Separación visual. |
| 22 | `  function render(): void {` | Función que dibuja la UI según `tasks`. |
| 23 | `    list.replaceChildren(` | Reemplaza todos los hijos de la lista de forma eficiente/limpia. |
| 24 | `      ...tasks.map((task) => {` | Transforma cada tarea en un elemento `<li>`. |
| 25 | `        const item = document.createElement('li');` | Crea el contenedor de la tarea. |
| 26 | `        item.className = task.done ? 'task done' : 'task';` | Aplica clases CSS según estado. |
| 27 | *(línea vacía)* | Separación visual. |
| 28 | `        const checkbox = document.createElement('input');` | Crea checkbox para marcar hecha/no hecha. |
| 29 | `        checkbox.type = 'checkbox';` | Define tipo checkbox. |
| 30 | `        checkbox.checked = task.done;` | Refleja el estado actual. |
| 31 | `        checkbox.id = \`task-${task.id}\`;` | Asigna id único para asociarlo al label. |
| 32 | `        checkbox.addEventListener('change', () => void toggle(task));` | Al cambiar, llama `toggle`; `void` indica que no se espera la Promise. |
| 33 | *(línea vacía)* | Separación visual. |
| 34 | `        const label = document.createElement('label');` | Crea label asociado al checkbox. |
| 35 | `        label.htmlFor = checkbox.id;` | Vincula label con checkbox por id. |
| 36 | `        label.textContent = task.title; // textContent, nunca innerHTML: evita XSS (H11.3)` | Inserta texto de forma segura; evita inyectar HTML malicioso. |
| 37 | *(línea vacía)* | Separación visual. |
| 38 | `        const remove = document.createElement('button');` | Crea botón eliminar. |
| 39 | `        remove.type = 'button';` | Evita que actúe como submit dentro de formularios. |
| 40 | `        remove.className = 'link';` | Clase CSS para estilo. |
| 41 | `        remove.textContent = 'Eliminar';` | Texto visible del botón. |
| 42 | `        remove.setAttribute('aria-label', \`Eliminar ${task.title}\`);` | Mejora accesibilidad para lectores de pantalla. |
| 43 | `        remove.addEventListener('click', () => void removeTask(task));` | Al hacer click, elimina la tarea. |
| 44 | *(línea vacía)* | Separación visual. |
| 45 | `        item.append(checkbox, label, remove);` | Agrega los elementos al `<li>`. |
| 46 | `        return item;` | Devuelve el `<li>` construido. |
| 47 | `      }),` | Cierra map. |
| 48 | `    );` | Cierra `replaceChildren`. |
| 49 | `    count.textContent = \`(${tasks.length})\`;` | Actualiza contador. |
| 50 | `    emptyState.hidden = tasks.length > 0;` | Muestra mensaje vacío solo cuando no hay tareas. |
| 51 | `  }` | Cierra `render`. |
| 52 | *(línea vacía)* | Separación visual. |
| 53 | `  async function load(): Promise<void> {` | Carga tareas desde la API. |
| 54 | `    tasks = await taskApi.list();` | Solicita lista al backend. |
| 55 | `    render();` | Renderiza con los datos recibidos. |
| 56 | `  }` | Cierra `load`. |
| 57 | *(línea vacía)* | Separación visual. |
| 58 | `  async function toggle(task: Task): Promise<void> {` | Cambia el estado `done` de una tarea. |
| 59 | `    const updated = await taskApi.update(task.id, { title: task.title, done: !task.done });` | Envía actualización al backend. |
| 60 | `    tasks = tasks.map((t) => (t.id === updated.id ? updated : t));` | Reemplaza la tarea actualizada en el estado local. |
| 61 | `    render();` | Re-renderiza la UI. |
| 62 | `  }` | Cierra `toggle`. |
| 63 | *(línea vacía)* | Separación visual. |
| 64 | `  async function removeTask(task: Task): Promise<void> {` | Elimina tarea. |
| 65 | `    await taskApi.remove(task.id);` | Pide borrado al backend. |
| 66 | `    tasks = tasks.filter((t) => t.id !== task.id);` | Quita la tarea del estado local. |
| 67 | `    render();` | Re-renderiza. |
| 68 | `  }` | Cierra `removeTask`. |
| 69 | *(línea vacía)* | Separación visual. |
| 70 | `  form.addEventListener('submit', async (event) => {` | Maneja el envío del formulario. |
| 71 | `    event.preventDefault();` | Evita recarga de página por submit HTML. |
| 72 | `    formError.textContent = '';` | Limpia errores previos. |
| 73 | `    try {` | Inicia manejo de errores de la operación. |
| 74 | `      const created = await taskApi.create({ title: titleInput.value, done: false });` | Crea tarea con título del input. |
| 75 | `      tasks = [created, ...tasks];` | Inserta la nueva tarea al inicio del estado local. |
| 76 | `      titleInput.value = '';` | Limpia el campo. |
| 77 | `      render();` | Actualiza UI. |
| 78 | `    } catch (error) {` | Captura errores (validación, red, etc.). |
| 79 | `      formError.textContent = error instanceof Error ? error.message : 'No se pudo guardar';` | Muestra mensaje amigable. |
| 80 | `    }` | Cierra catch. |
| 81 | `  });` | Cierra listener submit. |
| 82 | *(línea vacía)* | Separación visual. |
| 83 | `  load().catch(() => {` | Carga inicial; si falla, maneja error. |
| 84 | `    formError.textContent = 'No se pudo conectar con la API. ¿Está corriendo \`npm run dev\`?';` | Mensaje útil cuando la API no está disponible. |
| 85 | `  });` | Cierra catch de carga inicial. |
| 86 | `}` | Cierra `startTaskView`. |

**Notas de la sección**
- **DOM:** representación en objetos de la página HTML; permite crear/modificar elementos con JavaScript/TypeScript.
- **XSS:** ataque donde se inyecta script malicioso en la página. Usar `textContent` en vez de `innerHTML` reduce este riesgo al mostrar texto de usuario.

## 14. `src/shared/structures/stack.ts`

**Propósito:** ejemplo resuelto de una pila (LIFO) implementada con nodos enlazados. Sirve como modelo para las estructuras que el estudiante debe implementar.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// EJEMPLO RESUELTO · Pila (LIFO: el último en entrar es el primero en salir).` | Identifica la estructura y su propiedad LIFO. |
| 2 | `//` | Separador. |
| 3 | `// Está hecha con nodos enlazados, no con un arreglo: cada \`push\` crea un nodo nuevo` | Explica la elección de implementación. |
| 4 | `// en memoria (asignación dinámica) y cada \`pop\` lo suelta para que el recolector de` | Relaciona con asignación/liberación de memoria. |
| 5 | `// basura lo libere. Es el equivalente en JavaScript de malloc/free en C (Unidad 5).` | Analogía con C; en JS/Node la liberación la hace el GC. |
| 6 | `//` | Separador. |
| 7 | `// Úsala como modelo para tus estructuras de la épica E3. Esas las escribes TÚ, a mano.` | Indica que es referencia, no para copiar como entrega de E3. |
| 8 | *(línea vacía)* | Separación visual. |
| 9 | `type StackNode<T> = {` | Define el tipo de nodo de la pila, genérico. |
| 10 | `  value: T;` | Valor almacenado. |
| 11 | `  next: StackNode<T> \| null;` | Referencia al siguiente nodo (el que quedó debajo), o `null`. |
| 12 | `};` | Cierra el tipo. |
| 13 | *(línea vacía)* | Separación visual. |
| 14 | `export class Stack<T> {` | Declara la clase genérica `Stack`. |
| 15 | `  #top: StackNode<T> \| null = null;` | Campo privado con el nodo superior; `#` lo hace privado en runtime JS. |
| 16 | `  #size = 0;` | Contador privado de elementos. |
| 17 | *(línea vacía)* | Separación visual. |
| 18 | `  /** Agrega un elemento arriba. O(1). */` | Documenta `push` y su complejidad. |
| 19 | `  push(value: T): void {` | Método para apilar. |
| 20 | `    this.#top = { value, next: this.#top };` | Crea un nodo nuevo que apunta al antiguo tope y lo convierte en tope. |
| 21 | `    this.#size++;` | Incrementa tamaño. |
| 22 | `  }` | Cierra `push`. |
| 23 | *(línea vacía)* | Separación visual. |
| 24 | `  /** Quita y devuelve el elemento de arriba, o undefined si está vacía. O(1). */` | Documenta `pop`. |
| 25 | `  pop(): T \| undefined {` | Método para desapilar. |
| 26 | `    if (this.#top === null) return undefined;` | Si está vacía, no hay nada que sacar. |
| 27 | `    const { value, next } = this.#top;` | Extrae valor y siguiente nodo del tope. |
| 28 | `    this.#top = next;` | Mueve el tope al siguiente nodo. |
| 29 | `    this.#size--;` | Decrementa tamaño. |
| 30 | `    return value;` | Devuelve el valor removido. |
| 31 | `  }` | Cierra `pop`. |
| 32 | *(línea vacía)* | Separación visual. |
| 33 | `  /** Mira el elemento de arriba sin quitarlo. O(1). */` | Documenta `peek`. |
| 34 | `  peek(): T \| undefined {` | Observa el tope sin modificar la pila. |
| 35 | `    return this.#top?.value;` | Usa optional chaining: si hay tope devuelve su valor, si no `undefined`. |
| 36 | `  }` | Cierra `peek`. |
| 37 | *(línea vacía)* | Separación visual. |
| 38 | `  get size(): number {` | Getter para exponer tamaño como propiedad de solo lectura. |
| 39 | `    return this.#size;` | Devuelve el contador interno. |
| 40 | `  }` | Cierra getter. |
| 41 | *(línea vacía)* | Separación visual. |
| 42 | `  isEmpty(): boolean {` | Indica si la pila no tiene elementos. |
| 43 | `    return this.#size === 0;` | Compara tamaño con cero. |
| 44 | `  }` | Cierra `isEmpty`. |
| 45 | *(línea vacía)* | Separación visual. |
| 46 | `  /** Vacía la pila. */` | Documenta `clear`. |
| 47 | `  clear(): void {` | Método para reiniciar la pila. |
| 48 | `    this.#top = null;` | Suelta la referencia al tope; la cadena de nodos queda disponible para GC. |
| 49 | `    this.#size = 0;` | Reinicia contador. |
| 50 | `  }` | Cierra `clear`. |
| 51 | `}` | Cierra la clase. |

**Notas de la sección**
- **LIFO:** Last In, First Out; el último elemento en entrar es el primero en salir.
- **Genéricos (`<T>`):** la estructura funciona con cualquier tipo, manteniendo seguridad de tipos.
- **Campos privados `#`:** sintaxis de JavaScript para privacidad real en runtime.
- **GC (Garbage Collector):** en Node/JS libera memoria de objetos que ya no son alcanzables; por eso soltar referencias importa.

---

## 15. `src/shared/structures/linked-list.ts`

**Propósito:** esqueleto de una lista doblemente enlazada (H3.1). La implementación la debe completar el estudiante; aquí se documenta el estado actual del archivo.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Historia H3.1 · Lista doblemente enlazada. Escríbela a mano (sin IA que la genere).` | Identifica la historia y la restricción académica. |
| 2 | `// Cada nodo conoce a su anterior y a su siguiente. Úsala para el historial o la` | Describe la propiedad clave de la lista doble. |
| 3 | `// secuencia de tu producto (ej.: cola de reproducción, historial de un paciente).` | Da ejemplos de uso. |
| 4 | `//` | Separador. |
| 5 | `// Pista: guarda referencias a \`head\` (primero) y \`tail\` (último) y un contador.` | Pista de diseño. |
| 6 | `// Completa los métodos y activa las pruebas en tests/unit/structures.test.ts.` | Indica el siguiente paso esperado. |
| 7 | *(línea vacía)* | Separación visual. |
| 8 | `export class DoublyLinkedList<T> {` | Declara la clase genérica pendiente de implementación. |
| 9 | `  append(_value: T): void {` | Firma para agregar al final; `_value` indica parámetro no usado aún. |
| 10 | `    throw new Error('Pendiente: H3.1');` | Marcador explícito de pendiente. |
| 11 | `  }` | Cierra método. |
| 12 | *(línea vacía)* | Separación visual. |
| 13 | `  prepend(_value: T): void {` | Firma para agregar al inicio. |
| 14 | `    throw new Error('Pendiente: H3.1');` | Pendiente. |
| 15 | `  }` | Cierra método. |
| 16 | *(línea vacía)* | Separación visual. |
| 17 | `  removeAt(_index: number): T \| undefined {` | Firma para eliminar por índice y devolver el valor removido. |
| 18 | `    throw new Error('Pendiente: H3.1');` | Pendiente. |
| 19 | `  }` | Cierra método. |
| 20 | *(línea vacía)* | Separación visual. |
| 21 | `  get size(): number {` | Getter del tamaño. |
| 22 | `    throw new Error('Pendiente: H3.1');` | Pendiente. |
| 23 | `  }` | Cierra getter. |
| 24 | *(línea vacía)* | Separación visual. |
| 25 | `  toArray(): T[] {` | Convierte la lista a arreglo para inspección/pruebas. |
| 26 | `    throw new Error('Pendiente: H3.1');` | Pendiente. |
| 27 | `  }` | Cierra método. |
| 28 | `}` | Cierra clase. |

**Notas de la sección**
- **Lista doblemente enlazada:** cada nodo tiene referencia al anterior y al siguiente, lo que facilita inserciones/eliminaciones en extremos y recorridos en ambos sentidos.

---

## 16. `src/shared/structures/queue.ts`

**Propósito:** esqueleto de una cola FIFO (o variante de prioridad, según el producto) para H3.3. Implementación pendiente del estudiante.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Historia H3.3 · Cola (FIFO) o cola de prioridad. Escríbela a mano.` | Identifica la historia. |
| 2 | `// Úsala para procesar trabajo en orden: pedidos, turnos, notificaciones.` | Casos de uso. |
| 3 | `//` | Separador. |
| 4 | `// Reto: que \`dequeue\` sea O(1). Pista: un arreglo con \`shift()\` NO es O(1).` | Restricción de rendimiento importante. |
| 5 | `// Si tu producto necesita prioridad, implementa un montículo (heap) binario.` | Alternativa para cola de prioridad. |
| 6 | *(línea vacía)* | Separación visual. |
| 7 | `export class Queue<T> {` | Declara clase genérica de cola. |
| 8 | `  enqueue(_value: T): void {` | Firma para encolar al final. |
| 9 | `    throw new Error('Pendiente: H3.3');` | Pendiente. |
| 10 | `  }` | Cierra método. |
| 11 | *(línea vacía)* | Separación visual. |
| 12 | `  dequeue(): T \| undefined {` | Firma para desencolar del frente. |
| 13 | `    throw new Error('Pendiente: H3.3');` | Pendiente. |
| 14 | `  }` | Cierra método. |
| 15 | *(línea vacía)* | Separación visual. |
| 16 | `  peek(): T \| undefined {` | Firma para ver el frente sin quitarlo. |
| 17 | `    throw new Error('Pendiente: H3.3');` | Pendiente. |
| 18 | `  }` | Cierra método. |
| 19 | *(línea vacía)* | Separación visual. |
| 20 | `  get size(): number {` | Getter de tamaño. |
| 21 | `    throw new Error('Pendiente: H3.3');` | Pendiente. |
| 22 | `  }` | Cierra getter. |
| 23 | `}` | Cierra clase. |

**Notas de la sección**
- **FIFO:** First In, First Out; el primero en entrar es el primero en salir.
- **O(1):** tiempo constante; no crece con el número de elementos.

---

## 17. `src/shared/structures/hash-table.ts`

**Propósito:** esqueleto de tabla hash con colisiones para H3.4. El estudiante debe implementarla sin usar `Map` u objetos como diccionario interno.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Historia H3.4 · Tabla hash con manejo de colisiones. Escríbela a mano.` | Identifica la historia. |
| 2 | `// NO uses Map ni objetos como diccionario por dentro: el punto es construir la tuya.` | Restricción didáctica clave. |
| 3 | `//` | Separador. |
| 4 | `// Pasos sugeridos:` | Introduce guía. |
| 5 | `//   1. Un arreglo de "cubetas" (buckets) de tamaño fijo, por ejemplo 64.` | Sugerencia de estructura base. |
| 6 | `//   2. Una función hash que convierta la clave (texto) en un índice de ese arreglo.` | Sugerencia de hashing. |
| 7 | `//   3. Colisiones por encadenamiento: cada cubeta guarda una lista de pares [clave, valor].` | Estrategia de colisiones. |
| 8 | `//   4. Cuando el factor de carga (elementos / cubetas) pase de 0.75, duplica el arreglo` | Condición de rehash. |
| 9 | `//      y reubica todo (rehash).` | Acción ante alta carga. |
| 10 | `//` | Separador. |
| 11 | `// Criterio de aceptación: búsqueda en tiempo constante promedio con 10.000 registros.` | Criterio de rendimiento. |
| 12 | *(línea vacía)* | Separación visual. |
| 13 | `export class HashTable<V> {` | Clase genérica; `V` es el tipo de valor. |
| 14 | `  set(_key: string, _value: V): void {` | Firma para insertar/actualizar. |
| 15 | `    throw new Error('Pendiente: H3.4');` | Pendiente. |
| 16 | `  }` | Cierra método. |
| 17 | *(línea vacía)* | Separación visual. |
| 18 | `  get(_key: string): V \| undefined {` | Firma para obtener valor por clave. |
| 19 | `    throw new Error('Pendiente: H3.4');` | Pendiente. |
| 20 | `  }` | Cierra método. |
| 21 | *(línea vacía)* | Separación visual. |
| 22 | `  has(_key: string): boolean {` | Firma para verificar existencia. |
| 23 | `    throw new Error('Pendiente: H3.4');` | Pendiente. |
| 24 | `  }` | Cierra método. |
| 25 | *(línea vacía)* | Separación visual. |
| 26 | `  delete(_key: string): boolean {` | Firma para eliminar por clave. |
| 27 | `    throw new Error('Pendiente: H3.4');` | Pendiente. |
| 28 | `  }` | Cierra método. |
| 29 | *(línea vacía)* | Separación visual. |
| 30 | `  get size(): number {` | Getter de cantidad de elementos. |
| 31 | `    throw new Error('Pendiente: H3.4');` | Pendiente. |
| 32 | `  }` | Cierra getter. |
| 33 | `}` | Cierra clase. |

**Notas de la sección**
- **Tabla hash:** estructura que mapea claves a índices mediante una función hash para búsquedas rápidas en promedio.
- **Colisión:** cuando dos claves distintas producen el mismo índice; se debe resolver (encadenamiento, direccionamiento abierto, etc.).
- **Rehash:** redimensionar la tabla y recalcular posiciones cuando el factor de carga crece.

## 18. `src/shared/algorithms/sort.ts`

**Propósito:** contener algoritmos de ordenamiento con la misma interfaz. `bubbleSort` está implementado como ejemplo; `mergeSort` y `quickSort` quedan pendientes para el estudiante (H4.1).

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Algoritmos de ordenamiento (Unidad 2 · épica E4).` | Identifica tema y épica. |
| 2 | `// Todos reciben una función de comparación, igual que Array.prototype.sort:` | Describe el contrato común. |
| 3 | `//   compare(a, b) < 0  → a va antes que b` | Regla de comparación: negativo. |
| 4 | `//   compare(a, b) > 0  → b va antes que a` | Regla: positivo. |
| 5 | `//   compare(a, b) = 0  → da igual` | Regla: empate. |
| 6 | `// Y todos devuelven un arreglo NUEVO: no modifican el original.` | Invariante importante: no mutar entrada. |
| 7 | *(línea vacía)* | Separación visual. |
| 8 | `export type Compare<T> = (a: T, b: T) => number;` | Tipo de función comparadora genérica. |
| 9 | *(línea vacía)* | Separación visual. |
| 10 | `/**` | Inicio JSDoc de `bubbleSort`. |
| 11 | ` * EJEMPLO RESUELTO · Burbuja. O(n²). Sirve como línea base en el benchmark (H4.3).` | Describe algoritmo, complejidad y uso. |
| 12 | ` * Recorre el arreglo intercambiando vecinos desordenados; si en una pasada no hubo` | Explica la lógica. |
| 13 | ` * intercambios, ya está ordenado y se detiene antes.` | Menciona la optimización de corte temprano. |
| 14 | ` */` | Cierra JSDoc. |
| 15 | `export function bubbleSort<T>(items: readonly T[], compare: Compare<T>): T[] {` | Función genérica; recibe arreglo solo lectura y comparador; devuelve nuevo arreglo. |
| 16 | `  const result = [...items];` | Copia el arreglo para no mutar el original. |
| 17 | `  for (let end = result.length - 1; end > 0; end--) {` | Bucle externo: reduce el límite final en cada pasada. |
| 18 | `    let swapped = false;` | Bandera para detectar si hubo intercambios. |
| 19 | `    for (let i = 0; i < end; i++) {` | Bucle interno: compara vecinos adyacentes. |
| 20 | `      if (compare(result[i] as T, result[i + 1] as T) > 0) {` | Si están en orden incorrecto, hay que intercambiar. |
| 21 | `        [result[i], result[i + 1]] = [result[i + 1] as T, result[i] as T];` | Intercambio por destructuring. |
| 22 | `        swapped = true;` | Marca que hubo cambio. |
| 23 | `      }` | Cierra `if`. |
| 24 | `    }` | Cierra bucle interno. |
| 25 | `    if (!swapped) break;` | Si no hubo swaps, el arreglo ya está ordenado. |
| 26 | `  }` | Cierra bucle externo. |
| 27 | `  return result;` | Devuelve el arreglo ordenado. |
| 28 | `}` | Cierra `bubbleSort`. |
| 29 | *(línea vacía)* | Separación visual. |
| 30 | `/** Historia H4.1 · Mergesort. O(n log n) y estable. Escríbelo a mano. */` | Documenta la tarea pendiente de merge sort. |
| 31 | `export function mergeSort<T>(_items: readonly T[], _compare: Compare<T>): T[] {` | Firma pendiente; parámetros con `_` porque no se usan aún. |
| 32 | `  throw new Error('Pendiente: H4.1');` | Marcador de pendiente. |
| 33 | `}` | Cierra función. |
| 34 | *(línea vacía)* | Separación visual. |
| 35 | `/** Historia H4.1 · Quicksort. O(n log n) en promedio. Escríbelo a mano. */` | Documenta quicksort pendiente. |
| 36 | `export function quickSort<T>(_items: readonly T[], _compare: Compare<T>): T[] {` | Firma pendiente. |
| 37 | `  throw new Error('Pendiente: H4.1');` | Marcador de pendiente. |
| 38 | `}` | Cierra función. |

**Notas de la sección**
- **Estable (stable sort):** elementos con clave igual conservan su orden relativo original.
- **Big-O:** notación que describe cómo crece el costo (tiempo/espacio) con el tamaño de entrada. `O(n²)` crece mucho más rápido que `O(n log n)`.

---

## 19. `src/shared/algorithms/search.ts`

**Propósito:** esqueleto de búsqueda binaria (H4.2). Implementación pendiente del estudiante.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Historia H4.2 · Búsqueda binaria. Escríbela a mano.` | Identifica la historia. |
| 2 | `// Requisito: el arreglo debe estar ORDENADO con la misma función de comparación.` | Precondición fundamental. |
| 3 | `// Devuelve el índice del elemento o -1 si no está. Debe ser O(log n).` | Contrato de salida y complejidad. |
| 4 | `import type { Compare } from './sort.ts';` | Reusa el tipo de comparador definido en `sort.ts`. |
| 5 | *(línea vacía)* | Separación visual. |
| 6 | `export function binarySearch<T>(_sorted: readonly T[], _target: T, _compare: Compare<T>): number {` | Firma de la función; recibe arreglo ordenado, objetivo y comparador. |
| 7 | `  throw new Error('Pendiente: H4.2');` | Pendiente. |
| 8 | `}` | Cierra función. |

**Notas de la sección**
- **Búsqueda binaria:** divide repetidamente el rango de búsqueda a la mitad; requiere datos ordenados y logra `O(log n)`.

---

## 20. `src/shared/algorithms/benchmark.ts`

**Propósito:** medir tiempos de los algoritmos de ordenamiento con distintos tamaños de entrada y mostrar una tabla comparativa en consola.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Historia H4.3 · Benchmark de ordenamiento.  Ejecuta:  npm run bench` | Identifica la historia y comando de ejecución. |
| 2 | `//` | Separador. |
| 3 | `// Mide cuánto tarda cada algoritmo con 1.000, 10.000 y 100.000 números al azar.` | Describe el experimento. |
| 4 | `// Cuando termines mergeSort y quickSort aparecerán sus tiempos; mientras tanto` | Explica comportamiento con pendientes. |
| 5 | `// verás "pendiente". Copia la tabla a docs/benchmark.md, grafícala y explica los` | Indica entregable esperado. |
| 6 | `// resultados con notación Big-O.` | Pide análisis teórico. |
| 7 | `import { performance } from 'node:perf_hooks';` | Importa API de medición de alta resolución. |
| 8 | `import { bubbleSort, mergeSort, quickSort, type Compare } from './sort.ts';` | Importa algoritmos y tipo comparador. |
| 9 | *(línea vacía)* | Separación visual. |
| 10 | `type Sorter = (items: readonly number[], compare: Compare<number>) => number[];` | Alias de tipo para funciones de ordenamiento de números. |
| 11 | *(línea vacía)* | Separación visual. |
| 12 | `const byNumber: Compare<number> = (a, b) => a - b;` | Comparador numérico ascendente. |
| 13 | `const sizes = [1_000, 10_000, 100_000];` | Tamaños de prueba. |
| 14 | *(línea vacía)* | Separación visual. |
| 15 | `const algorithms: Record<string, Sorter> = {` | Mapa nombre->función para recorrer algoritmos. |
| 16 | `  'Burbuja (O(n²))': bubbleSort,` | Incluye burbuja. |
| 17 | `  'Mergesort': mergeSort,` | Incluye mergesort (puede estar pendiente). |
| 18 | `  'Quicksort': quickSort,` | Incluye quicksort (puede estar pendiente). |
| 19 | `  'Array.prototype.sort': (items, compare) => [...items].sort(compare),` | Incluye sort nativo como referencia; copia antes para no mutar. |
| 20 | `};` | Cierra mapa. |
| 21 | *(línea vacía)* | Separación visual. |
| 22 | `function randomNumbers(count: number): number[] {` | Genera arreglo de números aleatorios. |
| 23 | `  return Array.from({ length: count }, () => Math.floor(Math.random() * 1_000_000));` | Crea `count` enteros aleatorios en [0, 1_000_000). |
| 24 | `}` | Cierra función. |
| 25 | *(línea vacía)* | Separación visual. |
| 26 | `function measure(sort: Sorter, data: readonly number[]): string {` | Mide tiempo de una ejecución. |
| 27 | `  try {` | Captura algoritmos pendientes que lanzan error. |
| 28 | `    const start = performance.now();` | Marca tiempo inicial. |
| 29 | `    sort(data, byNumber);` | Ejecuta el ordenamiento. |
| 30 | `    return \`${(performance.now() - start).toFixed(1)} ms\`;` | Calcula duración y la formatea en ms. |
| 31 | `  } catch {` | Si falla (pendiente u otro error), no rompe el benchmark completo. |
| 32 | `    return 'pendiente';` | Marca como pendiente. |
| 33 | `  }` | Cierra try/catch. |
| 34 | `}` | Cierra `measure`. |
| 35 | *(línea vacía)* | Separación visual. |
| 36 | `const table: Record<string, Record<string, string>> = {};` | Estructura para `console.table`. |
| 37 | `for (const size of sizes) {` | Itera por tamaños. |
| 38 | `  const data = randomNumbers(size);` | Genera datos para ese tamaño. |
| 39 | `  const row: Record<string, string> = {};` | Fila de resultados por algoritmo. |
| 40 | `  for (const [name, sort] of Object.entries(algorithms)) {` | Itera algoritmos. |
| 41 | `    // Burbuja con 100.000 elementos tarda demasiado: lo saltamos a propósito.` | Justifica omisión por costo cuadrático. |
| 42 | `    row[name] = name.startsWith('Burbuja') && size > 10_000 ? 'omitido' : measure(sort, data);` | Omite burbuja en caso grande, si no mide. |
| 43 | `  }` | Cierra bucle algoritmos. |
| 44 | `  table[\`${size.toLocaleString('es-VE')} elementos\`] = row;` | Guarda fila con etiqueta localizada. |
| 45 | `}` | Cierra bucle tamaños. |
| 46 | *(línea vacía)* | Separación visual. |
| 47 | `console.table(table);` | Imprime la tabla comparativa en consola. |

**Notas de la sección**
- **Benchmark:** medición empírica de rendimiento para comparar implementaciones.
- **`performance.now()`:** reloj de alta resolución, adecuado para medir tiempos cortos.

## 21. `db/migrate.ts`

**Propósito:** ejecutar migraciones SQL en orden, registrarlas en `schema_migrations`, y soportar reset completo de la base en desarrollo.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Ejecutor de migraciones SQL, escrito a mano para que veas que no hay magia.` | Explica la intención didáctica. |
| 2 | `//` | Separador. |
| 3 | `//   npm run migrate    aplica las migraciones pendientes` | Documenta comando de uso. |
| 4 | `//   npm run db:reset   BORRA todo y vuelve a aplicar todas (solo en desarrollo)` | Documenta reset. |
| 5 | `import { readdir, readFile } from 'node:fs/promises';` | Importa APIs de filesystem basadas en promesas. |
| 6 | `import path from 'node:path';` | Utilidades de rutas. |
| 7 | `import { fileURLToPath } from 'node:url';` | Convierte URL de módulo a ruta de archivo; útil para detectar ejecución directa. |
| 8 | `import pg from 'pg';` | Driver PostgreSQL. |
| 9 | *(línea vacía)* | Separación visual. |
| 10 | `const migrationsDir = path.resolve(import.meta.dirname, 'migrations');` | Resuelve la carpeta `db/migrations` absoluta. |
| 11 | *(línea vacía)* | Separación visual. |
| 12 | `export async function migrate(databaseUrl: string, { reset = false } = {}): Promise<string[]> {` | Exporta función de migración; recibe URL y opción `reset` con default. |
| 13 | `  const client = new pg.Client({ connectionString: databaseUrl });` | Crea cliente de BD (una conexión dedicada, no pool). |
| 14 | `  await client.connect();` | Abre la conexión. |
| 15 | `  const applied: string[] = [];` | Acumula nombres de migraciones aplicadas en esta ejecución. |
| 16 | `  try {` | Asegura cierre del cliente en `finally`. |
| 17 | `    if (reset) {` | Si se pidió reset... |
| 18 | `      await client.query('DROP SCHEMA public CASCADE; CREATE SCHEMA public;');` | Borra todo el esquema público y lo recrea; deja BD limpia. |
| 19 | `    }` | Cierra `if`. |
| 20 | `    await client.query(\`` | Crea tabla de control de migraciones si no existe. |
| 21 | `      CREATE TABLE IF NOT EXISTS schema_migrations (` | Define tabla. |
| 22 | `        name       text        PRIMARY KEY,` | Nombre del archivo de migración, único. |
| 23 | `        applied_at timestamptz NOT NULL DEFAULT now()` | Fecha/hora de aplicación. |
| 24 | `      )\`);` | Cierra SQL y ejecución. |
| 25 | *(línea vacía)* | Separación visual. |
| 26 | `    const files = (await readdir(migrationsDir)).filter((file) => file.endsWith('.sql')).sort();` | Lee archivos SQL de migraciones y los ordena alfabéticamente. |
| 27 | `    const { rows } = await client.query<{ name: string }>('SELECT name FROM schema_migrations');` | Consulta migraciones ya aplicadas. |
| 28 | `    const done = new Set(rows.map((row) => row.name));` | Crea set para búsqueda rápida de aplicadas. |
| 29 | *(línea vacía)* | Separación visual. |
| 30 | `    for (const file of files) {` | Itera migraciones en orden. |
| 31 | `      if (done.has(file)) continue;` | Salta las ya aplicadas. |
| 32 | `      const sql = await readFile(path.join(migrationsDir, file), 'utf8');` | Lee el contenido SQL del archivo. |
| 33 | `      // Cada migración corre dentro de una transacción: o se aplica completa o no se aplica.` | Explica atomicidad por migración. |
| 34 | `      await client.query('BEGIN');` | Inicia transacción. |
| 35 | `      try {` | Bloque para poder hacer rollback ante error. |
| 36 | `        await client.query(sql);` | Ejecuta el SQL de la migración. |
| 37 | `        await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);` | Registra la migración como aplicada. |
| 38 | `        await client.query('COMMIT');` | Confirma la transacción. |
| 39 | `        applied.push(file);` | Añade a la lista de aplicadas. |
| 40 | `      } catch (error) {` | Si algo falla... |
| 41 | `        await client.query('ROLLBACK');` | Revierte la transacción. |
| 42 | `        throw new Error(\`Falló la migración ${file}: ${(error as Error).message}\`, { cause: error });` | Relanza error con contexto y causa original. |
| 43 | `      }` | Cierra try/catch interno. |
| 44 | `    }` | Cierra for. |
| 45 | `  } finally {` | Ocurra lo que ocurra... |
| 46 | `    await client.end();` | Cierra la conexión a la BD. |
| 47 | `  }` | Cierra finally. |
| 48 | `  return applied;` | Devuelve migraciones aplicadas en esta corrida. |
| 49 | `}` | Cierra `migrate`. |
| 50 | *(línea vacía)* | Separación visual. |
| 51 | `// Se ejecuta solo cuando llamas a este archivo directamente (no cuando lo importan las pruebas).` | Explica el guard de ejecución directa. |
| 52 | `if (process.argv[1] === fileURLToPath(import.meta.url)) {` | Comprueba si el archivo fue el entrypoint del proceso. |
| 53 | `  const url = process.env.DATABASE_URL;` | Lee URL de BD del entorno. |
| 54 | `  if (!url) {` | Valida presencia. |
| 55 | `    console.error('Falta DATABASE_URL. Copia .env.example a .env.');` | Mensaje de error útil. |
| 56 | `    process.exit(1);` | Sale con error. |
| 57 | `  }` | Cierra `if`. |
| 58 | `  const reset = process.argv.includes('--reset');` | Detecta flag `--reset`. |
| 59 | `  try {` | Maneja errores de migración. |
| 60 | `    const applied = await migrate(url, { reset });` | Ejecuta migración. |
| 61 | `    if (reset) console.log('Base de datos reiniciada.');` | Informa reset. |
| 62 | `    console.log(applied.length ? \`Migraciones aplicadas: ${applied.join(', ')}\` : 'La base ya estaba al día.');` | Informa resultado. |
| 63 | `  } catch (error) {` | Captura fallo. |
| 64 | `    console.error((error as Error).message);` | Muestra mensaje. |
| 65 | `    process.exit(1);` | Sale con error. |
| 66 | `  }` | Cierra catch. |
| 67 | `}` | Cierra guard principal. |

**Notas de la sección**
- **Migración:** script versionado que cambia la estructura de la BD de forma reproducible.
- **Transacción:** conjunto de operaciones que se aplican todas o ninguna; `BEGIN/COMMIT/ROLLBACK`.
- **Idempotencia práctica:** el runner salta migraciones ya registradas, por eso se puede ejecutar varias veces.

---

## 22. `db/seed.ts`

**Propósito:** cargar datos de prueba reproducibles en la tabla `tasks`, usando `generate_series` de PostgreSQL.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Datos de prueba (historia H10.3).  Ejecuta:  npm run seed` | Identifica propósito y comando. |
| 2 | `//` | Separador. |
| 3 | `// Genera 10.000 tareas de ejemplo con una sola consulta usando generate_series,` | Describe técnica usada. |
| 4 | `// una función de PostgreSQL que produce una serie de números. Adáptalo a tus tablas.` | Explica `generate_series`. |
| 5 | `// El script es reproducible: borra lo anterior y siempre deja los mismos datos.` | Propiedad importante para pruebas/benchmark. |
| 6 | `import pg from 'pg';` | Importa driver PostgreSQL. |
| 7 | *(línea vacía)* | Separación visual. |
| 8 | `const url = process.env.DATABASE_URL;` | Lee URL de BD. |
| 9 | `if (!url) {` | Valida configuración. |
| 10 | `  console.error('Falta DATABASE_URL. Copia .env.example a .env.');` | Error claro. |
| 11 | `  process.exit(1);` | Termina con error. |
| 12 | `}` | Cierra if. |
| 13 | *(línea vacía)* | Separación visual. |
| 14 | `const TOTAL = 10_000;` | Cantidad de registros a generar. |
| 15 | `const client = new pg.Client({ connectionString: url });` | Crea cliente. |
| 16 | `await client.connect();` | Conecta a BD. |
| 17 | *(línea vacía)* | Separación visual. |
| 18 | `try {` | Manejo de error con rollback. |
| 19 | `  await client.query('BEGIN');` | Inicia transacción. |
| 20 | `  await client.query('TRUNCATE tasks RESTART IDENTITY');` | Borra tareas y reinicia el contador IDENTITY. |
| 21 | `  await client.query(` | Ejecuta INSERT masivo. |
| 22 | `    \`INSERT INTO tasks (title, done, created_at)` | Inserta en columnas. |
| 23 | `     SELECT 'Tarea de prueba ' \|\| n,` | Genera título concatenando texto y número. |
| 24 | `            n % 3 = 0,` | Marca como done cada 3 tareas. |
| 25 | `            now() - (n \|\| ' minutes')::interval` | Asigna fechas decrecientes para simular antigüedad. |
| 26 | `     FROM generate_series(1, $1::int) AS n\`,` | Genera serie 1..TOTAL; usa parámetro para el límite. |
| 27 | `    [TOTAL],` | Pasa TOTAL como parámetro. |
| 28 | `  );` | Cierra query. |
| 29 | `  await client.query('COMMIT');` | Confirma transacción. |
| 30 | `  console.log(\`Listo: ${TOTAL.toLocaleString('es-VE')} tareas de prueba insertadas.\`);` | Informa éxito. |
| 31 | `} catch (error) {` | Si falla... |
| 32 | `  await client.query('ROLLBACK');` | Revierte cambios. |
| 33 | `  console.error('No se pudieron cargar los datos:', (error as Error).message);` | Reporta error. |
| 34 | `  process.exitCode = 1;` | Marca código de salida fallido. |
| 35 | `} finally {` | Siempre... |
| 36 | `  await client.end();` | Cierra conexión. |
| 37 | `}` | Cierra try/finally. |

**Notas de la sección**
- **`generate_series`:** función de PostgreSQL que genera filas secuenciales; útil para seeds masivos.
- **`TRUNCATE ... RESTART IDENTITY`:** vacía la tabla y reinicia contadores de identidad.

---

## 23. `db/migrations/001_init.sql`

**Propósito:** migración inicial de ejemplo que crea la tabla `tasks`.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `-- Migración 001 · Tabla de EJEMPLO de la plantilla.` | Identifica la migración. |
| 2 | `--` | Separador. |
| 3 | `-- Cómo funcionan las migraciones (historia H10.2):` | Introduce explicación. |
| 4 | `--   * Cada archivo .sql de esta carpeta es un cambio a la base de datos.` | Regla 1. |
| 5 | `--   * Se ejecutan en orden alfabético: 001, 002, 003…` | Regla 2. |
| 6 | `--   * \`npm run migrate\` aplica solo las que faltan y anota cada una en la tabla` | Regla 3. |
| 7 | `--     schema_migrations. Así todos (tú, CI y el servidor) tienen la misma estructura.` | Beneficio de consistencia. |
| 8 | `--   * NUNCA edites una migración que ya se aplicó en otro lugar: crea una nueva.` | Regla crítica. |
| 9 | `--` | Separador. |
| 10 | `-- Cuando tengas tu modelo entidad-relación (H10.1), crea 002_<tu-modelo>.sql con tus` | Guía para siguiente paso. |
| 11 | `-- tablas. Puedes borrar la tabla tasks con una migración nueva cuando ya no la uses.` | Indica cómo retirar la tabla ejemplo. |
| 12 | *(línea vacía)* | Separación visual. |
| 13 | `CREATE TABLE tasks (` | Crea tabla `tasks`. |
| 14 | `  id          integer     GENERATED ALWAYS AS IDENTITY PRIMARY KEY,` | Clave primaria autogenerada por la BD. |
| 15 | `  title       text        NOT NULL CHECK (char_length(title) BETWEEN 1 AND 120),` | Título obligatorio con longitud 1-120. |
| 16 | `  done        boolean     NOT NULL DEFAULT false,` | Estado booleano, por defecto no completada. |
| 17 | `  created_at  timestamptz NOT NULL DEFAULT now()` | Timestamp con zona horaria, por defecto ahora. |
| 18 | `);` | Cierra CREATE TABLE. |

**Notas de la sección**
- **`GENERATED ALWAYS AS IDENTITY`:** la BD genera el id automáticamente; evita inserción manual inconsistente.
- **`CHECK`:** restricción que valida datos a nivel de base de datos.

---

## 24. `db/init/01-create-test-db.sql`

**Propósito:** crear la base de datos de pruebas `app_test` cuando el contenedor PostgreSQL se inicializa por primera vez.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `-- Docker ejecuta este archivo UNA sola vez, la primera vez que crea el volumen de datos.` | Aclara cuándo corre este script init. |
| 2 | `-- Crea una base aparte para las pruebas de integración, así nunca borran tus datos de desarrollo.` | Explica la razón: aislar pruebas de desarrollo. |
| 3 | `CREATE DATABASE app_test;` | Crea la base `app_test`. |

## 25. `tests/unit/architecture.test.ts`

**Propósito:** validar automáticamente reglas de screaming architecture: no capas técnicas en `src/`, límites de dependencia entre `shared`, features y `app`, y presencia de `*.model.ts`.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Prueba de arquitectura · Screaming architecture.` | Identifica el objetivo. |
| 2 | `//` | Separador. |
| 3 | `// La estructura de src/ debe "gritar" de qué trata el producto: una carpeta por funcionalidad` | Explica la idea central. |
| 4 | `// del negocio (src/sales, src/products, src/appointments…), no por capa técnica` | Da ejemplos. |
| 5 | `// (src/controllers, src/models, src/services…).` | Contraste con antipatrón. |
| 6 | `//` | Separador. |
| 7 | `// Reglas que revisa esta prueba (si falla, la CI queda en rojo):` | Advierte impacto en CI. |
| 8 | `//   1. En src/ no hay carpetas con nombres de capas técnicas.` | Regla 1. |
| 9 | `//   2. src/shared (lo técnico y reutilizable) no importa nada de ninguna funcionalidad.` | Regla 2. |
| 10 | `//   3. Las funcionalidades no importan nada de src/app (app las conecta, no al revés).` | Regla 3. |
| 11 | `//   4. Cada funcionalidad tiene su archivo .model.ts con sus tipos.` | Regla 4. |
| 12 | `import { readdirSync, readFileSync, statSync } from 'node:fs';` | APIs sync de filesystem para inspeccionar el árbol. |
| 13 | `import path from 'node:path';` | Manejo de rutas. |
| 14 | `import { describe, expect, it } from 'vitest';` | Funciones de Vitest. |
| 15 | *(línea vacía)* | Separación visual. |
| 16 | `const SRC = path.resolve(import.meta.dirname, '../../src');` | Ruta absoluta a `src/`. |
| 17 | `const TECHNICAL = new Set([` | Conjunto de nombres prohibidos como carpetas top-level en `src/`. |
| 18 | `  'controllers', 'controller', 'models', 'model', 'services', 'service', 'routes', 'views',` | Nombres de capas comunes. |
| 19 | `  'repositories', 'utils', 'helpers', 'lib', 'server', 'web', 'frontend', 'backend', 'components',` | Más nombres técnicos/genéricos. |
| 20 | `]);` | Cierra Set. |
| 21 | `const NOT_FEATURES = new Set(['app', 'shared']);` | Carpetas top-level que no se consideran features de negocio. |
| 22 | *(línea vacía)* | Separación visual. |
| 23 | `function files(dir: string): string[] {` | Recolecta recursivamente archivos `.ts`. |
| 24 | `  return readdirSync(dir).flatMap((name) => {` | Lee entradas y aplana resultados. |
| 25 | `    const full = path.join(dir, name);` | Construye ruta completa. |
| 26 | `    return statSync(full).isDirectory() ? files(full) : full.endsWith('.ts') ? [full] : [];` | Recurre en directorios, incluye `.ts`, ignora otros. |
| 27 | `  });` | Cierra flatMap. |
| 28 | `}` | Cierra función. |
| 29 | *(línea vacía)* | Separación visual. |
| 30 | `/** Imports locales de un archivo, resueltos a rutas absolutas. */` | JSDoc. |
| 31 | `function localImports(file: string): string[] {` | Extrae imports relativos de un archivo. |
| 32 | `  const code = readFileSync(file, 'utf8');` | Lee el código fuente. |
| 33 | `  return [...code.matchAll(/from\s+['"](\.{1,2}\/[^'"]+)['"]/g)].map((m) => path.resolve(path.dirname(file), m[1]!));` | Regex captura imports relativos y los resuelve a rutas absolutas. |
| 34 | `}` | Cierra función. |
| 35 | *(línea vacía)* | Separación visual. |
| 36 | `const topFolders = readdirSync(SRC).filter((name) => statSync(path.join(SRC, name)).isDirectory());` | Lista carpetas top-level de `src/`. |
| 37 | `const features = topFolders.filter((name) => !NOT_FEATURES.has(name));` | Filtra las que son features de negocio. |
| 38 | *(línea vacía)* | Separación visual. |
| 39 | `describe('Screaming architecture', () => {` | Suite de pruebas de arquitectura. |
| 40 | `  it('src/ se organiza por funcionalidades del negocio, no por capas técnicas', () => {` | Test regla 1. |
| 41 | `    const technical = topFolders.filter((name) => TECHNICAL.has(name.toLowerCase()));` | Detecta carpetas técnicas prohibidas. |
| 42 | `    expect(technical, \`Mueve el código de ${technical.join(', ')} a la carpeta de su funcionalidad\`).toEqual([]);` | Falla si hay alguna, con mensaje orientativo. |
| 43 | `  });` | Cierra test. |
| 44 | *(línea vacía)* | Separación visual. |
| 45 | `  it('hay al menos una funcionalidad además de app y shared', () => {` | Test regla mínima de estructura. |
| 46 | `    expect(features.length).toBeGreaterThan(0);` | Debe existir al menos una feature. |
| 47 | `  });` | Cierra test. |
| 48 | *(línea vacía)* | Separación visual. |
| 49 | `  it('src/shared no depende de ninguna funcionalidad', () => {` | Test regla 2. |
| 50 | `    const shared = path.join(SRC, 'shared');` | Ruta de shared. |
| 51 | `    const violations = files(shared).flatMap((file) =>` | Revisa todos los archivos TS de shared. |
| 52 | `      localImports(file)` | Obtiene imports locales. |
| 53 | `        .filter((target) => !target.startsWith(shared + path.sep))` | Se queda con imports que salen de shared. |
| 54 | `        .map((target) => \`${path.relative(SRC, file)} → ${path.relative(SRC, target)}\`),` | Formatea violación legible. |
| 55 | `    );` | Cierra flatMap. |
| 56 | `    expect(violations).toEqual([]);` | No debe haber violaciones. |
| 57 | `  });` | Cierra test. |
| 58 | *(línea vacía)* | Separación visual. |
| 59 | `  it('las funcionalidades no dependen de src/app', () => {` | Test regla 3. |
| 60 | `    const app = path.join(SRC, 'app');` | Ruta de app. |
| 61 | `    const violations = features.flatMap((feature) =>` | Revisa cada feature. |
| 62 | `      files(path.join(SRC, feature)).flatMap((file) =>` | Revisa archivos de la feature. |
| 63 | `        localImports(file)` | Imports locales. |
| 64 | `          .filter((target) => target.startsWith(app + path.sep))` | Detecta dependencia hacia app. |
| 65 | `          .map((target) => \`${path.relative(SRC, file)} → ${path.relative(SRC, target)}\`),` | Formatea violación. |
| 66 | `      ),` | Cierra. |
| 67 | `    );` | Cierra. |
| 68 | `    expect(violations).toEqual([]);` | No debe haber violaciones. |
| 69 | `  });` | Cierra test. |
| 70 | *(línea vacía)* | Separación visual. |
| 71 | `  it.each(features)('la funcionalidad "%s" define su modelo (*.model.ts)', (feature) => {` | Test parametrizado por feature. |
| 72 | `    const models = files(path.join(SRC, feature)).filter((file) => file.endsWith('.model.ts'));` | Busca archivos `.model.ts`. |
| 73 | `    expect(models.length).toBeGreaterThan(0);` | Cada feature debe tener al menos uno. |
| 74 | `  });` | Cierra test. |
| 75 | `});` | Cierra suite. |

---

## 26. `tests/unit/stack.test.ts`

**Propósito:** pruebas unitarias de la pila ejemplo; sirven como referencia de estilo para las pruebas del estudiante.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Pruebas unitarias de la pila de ejemplo. Úsalas como modelo para las tuyas.` | Indica propósito didáctico. |
| 2 | `// Patrón de cada prueba: preparar → actuar → comprobar.` | Recuerda patrón AAA/Arrange-Act-Assert. |
| 3 | `import { describe, expect, it } from 'vitest';` | Importa API de Vitest. |
| 4 | `import { Stack } from '../../src/shared/structures/stack.ts';` | Importa la clase bajo prueba. |
| 5 | *(línea vacía)* | Separación visual. |
| 6 | `describe('Stack', () => {` | Suite para Stack. |
| 7 | `  it('empieza vacía', () => {` | Caso: estado inicial. |
| 8 | `    const stack = new Stack<number>();` | Prepara pila. |
| 9 | `    expect(stack.isEmpty()).toBe(true);` | Verifica vacía. |
| 10 | `    expect(stack.size).toBe(0);` | Tamaño 0. |
| 11 | `    expect(stack.pop()).toBeUndefined();` | Pop en vacía da undefined. |
| 12 | `  });` | Cierra test. |
| 13 | *(línea vacía)* | Separación visual. |
| 14 | `  it('devuelve los elementos en orden inverso (LIFO)', () => {` | Caso: comportamiento LIFO. |
| 15 | `    const stack = new Stack<string>();` | Prepara pila de strings. |
| 16 | `    stack.push('a');` | Apila a. |
| 17 | `    stack.push('b');` | Apila b. |
| 18 | `    stack.push('c');` | Apila c. |
| 19 | `    expect(stack.pop()).toBe('c');` | Sale último. |
| 20 | `    expect(stack.pop()).toBe('b');` | Luego b. |
| 21 | `    expect(stack.pop()).toBe('a');` | Luego a. |
| 22 | `    expect(stack.isEmpty()).toBe(true);` | Queda vacía. |
| 23 | `  });` | Cierra test. |
| 24 | *(línea vacía)* | Separación visual. |
| 25 | `  it('peek mira el tope sin quitarlo', () => {` | Caso: peek no muta. |
| 26 | `    const stack = new Stack<number>();` | Prepara. |
| 27 | `    stack.push(1);` | Apila 1. |
| 28 | `    stack.push(2);` | Apila 2. |
| 29 | `    expect(stack.peek()).toBe(2);` | Tope es 2. |
| 30 | `    expect(stack.size).toBe(2);` | Tamaño no cambió. |
| 31 | `  });` | Cierra test. |
| 32 | *(línea vacía)* | Separación visual. |
| 33 | `  it('clear la vacía', () => {` | Caso: clear. |
| 34 | `    const stack = new Stack<number>();` | Prepara. |
| 35 | `    stack.push(1);` | Apila. |
| 36 | `    stack.clear();` | Limpia. |
| 37 | `    expect(stack.size).toBe(0);` | Tamaño 0. |
| 38 | `    expect(stack.peek()).toBeUndefined();` | Sin tope. |
| 39 | `  });` | Cierra test. |
| 40 | *(línea vacía)* | Separación visual. |
| 41 | `  it('soporta 100.000 elementos', () => {` | Caso de carga/tamaño. |
| 42 | `    const stack = new Stack<number>();` | Prepara. |
| 43 | `    for (let i = 0; i < 100_000; i++) stack.push(i);` | Inserta 100k elementos. |
| 44 | `    expect(stack.size).toBe(100_000);` | Verifica tamaño. |
| 45 | `    expect(stack.pop()).toBe(99_999);` | Verifica LIFO en el extremo. |
| 46 | `  });` | Cierra test. |
| 47 | `});` | Cierra suite. |

---

## 27. `tests/unit/sort.test.ts`

**Propósito:** pruebas del ordenamiento. Incluye casos reales para `bubbleSort` y casos `todo` para algoritmos/búsqueda pendientes.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Pruebas de ordenamiento y búsqueda.` | Describe el archivo. |
| 2 | `// Las marcadas con \`it.todo\` son tuyas: cuando implementes el algoritmo, cambia` | Explica cómo activar TODOs. |
| 3 | `// \`it.todo('…')\` por \`it('…', () => { … })\` y escribe la prueba.` | Indica transformación esperada. |
| 4 | `import { describe, expect, it } from 'vitest';` | Importa Vitest. |
| 5 | `import { bubbleSort } from '../../src/shared/algorithms/sort.ts';` | Importa bubbleSort. |
| 6 | *(línea vacía)* | Separación visual. |
| 7 | `const byNumber = (a: number, b: number) => a - b;` | Comparador numérico ascendente reutilizable. |
| 8 | *(línea vacía)* | Separación visual. |
| 9 | `describe('bubbleSort (ejemplo resuelto)', () => {` | Suite de bubbleSort. |
| 10 | `  it('ordena números de menor a mayor', () => {` | Caso básico. |
| 11 | `    expect(bubbleSort([5, 3, 8, 1, 9, 2], byNumber)).toEqual([1, 2, 3, 5, 8, 9]);` | Verifica orden correcto. |
| 12 | `  });` | Cierra test. |
| 13 | *(línea vacía)* | Separación visual. |
| 14 | `  it('no modifica el arreglo original', () => {` | Verifica no mutación. |
| 15 | `    const original = [3, 1, 2];` | Arreglo original. |
| 16 | `    bubbleSort(original, byNumber);` | Ejecuta ordenamiento. |
| 17 | `    expect(original).toEqual([3, 1, 2]);` | Confirma que no cambió. |
| 18 | `  });` | Cierra test. |
| 19 | *(línea vacía)* | Separación visual. |
| 20 | `  it('maneja arreglos vacíos, de un elemento y con repetidos', () => {` | Casos borde. |
| 21 | `    expect(bubbleSort([], byNumber)).toEqual([]);` | Vacío. |
| 22 | `    expect(bubbleSort([7], byNumber)).toEqual([7]);` | Un elemento. |
| 23 | `    expect(bubbleSort([2, 1, 2, 1], byNumber)).toEqual([1, 1, 2, 2]);` | Repetidos. |
| 24 | `  });` | Cierra test. |
| 25 | *(línea vacía)* | Separación visual. |
| 26 | `  it('ordena objetos por cualquier criterio', () => {` | Caso con objetos y comparador personalizado. |
| 27 | `    const people = [{ name: 'Ana', age: 30 }, { name: 'Luis', age: 21 }];` | Datos de prueba. |
| 28 | `    expect(bubbleSort(people, (a, b) => a.age - b.age).map((p) => p.name)).toEqual(['Luis', 'Ana']);` | Ordena por edad y verifica nombres. |
| 29 | `  });` | Cierra test. |
| 30 | `});` | Cierra suite. |
| 31 | *(línea vacía)* | Separación visual. |
| 32 | `describe('mergeSort (H4.1)', () => {` | Suite pendiente mergeSort. |
| 33 | `  it.todo('ordena números de menor a mayor');` | TODO prueba básica. |
| 34 | `  it.todo('es estable: los elementos iguales conservan su orden original');` | TODO estabilidad. |
| 35 | `  it.todo('da el mismo resultado que Array.prototype.sort con 10.000 números al azar');` | TODO comparación con referencia. |
| 36 | `});` | Cierra suite. |
| 37 | *(línea vacía)* | Separación visual. |
| 38 | `describe('quickSort (H4.1)', () => {` | Suite pendiente quickSort. |
| 39 | `  it.todo('ordena números de menor a mayor');` | TODO. |
| 40 | `  it.todo('no se degrada con un arreglo ya ordenado de 10.000 elementos');` | TODO caso adverso. |
| 41 | `});` | Cierra suite. |
| 42 | *(línea vacía)* | Separación visual. |
| 43 | `describe('binarySearch (H4.2)', () => {` | Suite pendiente binarySearch. |
| 44 | `  it.todo('encuentra el índice de un elemento existente');` | TODO. |
| 45 | `  it.todo('devuelve -1 si el elemento no está');` | TODO. |
| 46 | `});` | Cierra suite. |

---

## 28. `tests/unit/structures.test.ts`

**Propósito:** archivo de pruebas pendientes para las estructuras de datos de la épica E3. Sirve como checklist de casos mínimos.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Pruebas pendientes de tus estructuras de datos (épica E3).` | Describe intención. |
| 2 | `// Cuando implementes cada una, reemplaza \`it.todo\` por pruebas reales.` | Instrucción. |
| 3 | `// Criterio de H8.1: al menos 20 pruebas unitarias en verde al final del semestre.` | Meta de calidad. |
| 4 | `import { describe, it } from 'vitest';` | Importa Vitest. |
| 5 | *(línea vacía)* | Separación visual. |
| 6 | `describe('DoublyLinkedList (H3.1)', () => {` | Suite para lista doble. |
| 7 | `  it.todo('append y prepend agregan al final y al inicio');` | TODO. |
| 8 | `  it.todo('removeAt elimina por posición y reconecta los vecinos');` | TODO. |
| 9 | `  it.todo('toArray recorre de inicio a fin');` | TODO. |
| 10 | `});` | Cierra suite. |
| 11 | *(línea vacía)* | Separación visual. |
| 12 | `describe('Queue (H3.3)', () => {` | Suite para cola. |
| 13 | `  it.todo('dequeue devuelve en el mismo orden en que entraron (FIFO)');` | TODO. |
| 14 | `  it.todo('dequeue es O(1) con 100.000 elementos');` | TODO rendimiento. |
| 15 | `});` | Cierra suite. |
| 16 | *(línea vacía)* | Separación visual. |
| 17 | `describe('HashTable (H3.4)', () => {` | Suite para tabla hash. |
| 18 | `  it.todo('set y get guardan y recuperan por clave');` | TODO. |
| 19 | `  it.todo('resuelve colisiones sin perder datos');` | TODO. |
| 20 | `  it.todo('crece (rehash) al superar el factor de carga');` | TODO. |
| 21 | `  it.todo('busca en tiempo constante promedio con 10.000 claves');` | TODO rendimiento. |
| 22 | `});` | Cierra suite. |

---

## 29. `tests/integration/global-setup.ts`

**Propósito:** preparar el entorno de pruebas de integración antes de correrlas: cargar variables y resetear la base de pruebas.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Antes de las pruebas de integración: apunta a la base de PRUEBAS y la deja limpia.` | Explica el rol del setup global. |
| 2 | `// Así las pruebas nunca tocan tus datos de desarrollo.` | Razón de seguridad/aislamiento. |
| 3 | `import { migrate } from '../../db/migrate.ts';` | Reusa el migrador para preparar esquema. |
| 4 | *(línea vacía)* | Separación visual. |
| 5 | `export default async function setup(): Promise<void> {` | Vitest espera un default export async para global setup. |
| 6 | `  try {` | Intenta cargar `.env`. |
| 7 | `    process.loadEnvFile('.env');` | Carga variables desde `.env` si existe. |
| 8 | `  } catch {` | Si no existe (p.ej. CI)... |
| 9 | `    // En CI no hay .env: las variables llegan desde el workflow.` | No es error en CI. |
| 10 | `  }` | Cierra catch. |
| 11 | `  const url = process.env.TEST_DATABASE_URL;` | Lee URL de BD de pruebas. |
| 12 | `  if (!url) {` | Valida que esté definida. |
| 13 | `    throw new Error('Falta TEST_DATABASE_URL. Revisa tu .env (cópialo de .env.example).');` | Falla con mensaje claro. |
| 14 | `  }` | Cierra if. |
| 15 | `  await migrate(url, { reset: true });` | Resetea y aplica migraciones en la BD de pruebas. |
| 16 | `}` | Cierra setup. |

---

## 30. `tests/integration/tasks.api.test.ts`

**Propósito:** probar la API de tareas end-to-end a nivel HTTP contra PostgreSQL real de pruebas, usando Supertest.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Prueba de integración: la API completa contra un PostgreSQL REAL (base app_test).` | Describe alcance. |
| 2 | `// Requisito: la base debe estar corriendo →  docker compose up -d` | Prerrequisito. |
| 3 | `import request from 'supertest';` | Importa Supertest para hacer requests HTTP a la app Express. |
| 4 | `import { afterAll, beforeEach, describe, expect, it } from 'vitest';` | Hooks y utilidades de Vitest. |
| 5 | `import { createApp } from '../../src/app/create-app.ts';` | Importa fábrica de app. |
| 6 | `import { createPool } from '../../src/shared/db.ts';` | Importa fábrica de pool. |
| 7 | *(línea vacía)* | Separación visual. |
| 8 | `try {` | Carga `.env` opcionalmente. |
| 9 | `  process.loadEnvFile('.env');` | Carga variables. |
| 10 | `} catch {` | Ignora ausencia en CI. |
| 11 | `  // En CI no hay .env.` | Comentario. |
| 12 | `}` | Cierra catch. |
| 13 | *(línea vacía)* | Separación visual. |
| 14 | `const pool = createPool(process.env.TEST_DATABASE_URL!);` | Crea pool a BD de pruebas; `!` asume variable presente tras setup. |
| 15 | `const app = createApp({ pool });` | Crea app con ese pool. |
| 16 | *(línea vacía)* | Separación visual. |
| 17 | `beforeEach(async () => {` | Antes de cada test, limpia estado. |
| 18 | `  await pool.query('TRUNCATE tasks RESTART IDENTITY');` | Deja tabla vacía y ids reiniciados. |
| 19 | `});` | Cierra hook. |
| 20 | *(línea vacía)* | Separación visual. |
| 21 | `afterAll(async () => {` | Al terminar todos los tests... |
| 22 | `  await pool.end();` | Cierra conexiones del pool. |
| 23 | `});` | Cierra hook. |
| 24 | *(línea vacía)* | Separación visual. |
| 25 | `describe('API /api/tasks', () => {` | Suite de integración. |
| 26 | `  it('GET /api/health responde ok', async () => {` | Verifica healthcheck. |
| 27 | `    const res = await request(app).get('/api/health');` | Hace GET. |
| 28 | `    expect(res.status).toBe(200);` | Status 200. |
| 29 | `    expect(res.body).toEqual({ status: 'ok' });` | Body esperado. |
| 30 | `  });` | Cierra test. |
| 31 | *(línea vacía)* | Separación visual. |
| 32 | `  it('crea una tarea y la devuelve en la lista', async () => {` | Prueba flujo crear+listar. |
| 33 | `    const created = await request(app).post('/api/tasks').send({ title: 'Estudiar SQL' });` | POST crea tarea. |
| 34 | `    expect(created.status).toBe(201);` | 201 creado. |
| 35 | `    expect(created.body).toMatchObject({ id: 1, title: 'Estudiar SQL', done: false });` | Verifica campos clave. |
| 36 | *(línea vacía)* | Separación visual. |
| 37 | `    const list = await request(app).get('/api/tasks');` | GET lista. |
| 38 | `    expect(list.status).toBe(200);` | 200. |
| 39 | `    expect(list.body).toHaveLength(1);` | Contiene 1 elemento. |
| 40 | `  });` | Cierra test. |
| 41 | *(línea vacía)* | Separación visual. |
| 42 | `  it('rechaza un título vacío con 400', async () => {` | Prueba validación. |
| 43 | `    const res = await request(app).post('/api/tasks').send({ title: '   ' });` | Envía título solo espacios. |
| 44 | `    expect(res.status).toBe(400);` | Debe rechazar. |
| 45 | `    expect(res.body.error).toBe('Datos no válidos');` | Mensaje esperado del error handler. |
| 46 | `  });` | Cierra test. |
| 47 | *(línea vacía)* | Separación visual. |
| 48 | `  it('edita una tarea existente', async () => {` | Prueba PUT. |
| 49 | `    await request(app).post('/api/tasks').send({ title: 'Original' });` | Crea tarea. |
| 50 | `    const res = await request(app).put('/api/tasks/1').send({ title: 'Editada', done: true });` | Actualiza. |
| 51 | `    expect(res.status).toBe(200);` | 200. |
| 52 | `    expect(res.body).toMatchObject({ title: 'Editada', done: true });` | Verifica cambios. |
| 53 | `  });` | Cierra test. |
| 54 | *(línea vacía)* | Separación visual. |
| 55 | `  it('elimina una tarea y luego responde 404', async () => {` | Prueba DELETE + 404 posterior. |
| 56 | `    await request(app).post('/api/tasks').send({ title: 'Temporal' });` | Crea. |
| 57 | `    expect((await request(app).delete('/api/tasks/1')).status).toBe(204);` | Borra con 204. |
| 58 | `    expect((await request(app).get('/api/tasks/1')).status).toBe(404);` | Ya no existe. |
| 59 | `  });` | Cierra test. |
| 60 | *(línea vacía)* | Separación visual. |
| 61 | `  it('no permite inyección SQL en el título: se guarda como texto', async () => {` | Prueba de seguridad contra SQLi. |
| 62 | `    const malicious = "x'); DROP TABLE tasks; --";` | Payload malicioso típico. |
| 63 | `    const res = await request(app).post('/api/tasks').send({ title: malicious });` | Lo envía como título. |
| 64 | `    expect(res.status).toBe(201);` | Se acepta como dato válido (es texto). |
| 65 | `    expect(res.body.title).toBe(malicious);` | Se guardó literalmente, no se ejecutó. |
| 66 | `    expect((await request(app).get('/api/tasks')).body).toHaveLength(1);` | La tabla sigue existiendo y tiene el registro. |
| 67 | `  });` | Cierra test. |
| 68 | `});` | Cierra suite. |

**Notas de la sección**
- **Prueba de integración:** valida varias piezas juntas (ruta, validación, repositorio, BD real).
- **Supertest:** permite hacer peticiones HTTP a una app Express sin levantar un puerto de red real.

---

## 31. `tests/e2e/tasks.spec.ts`

**Propósito:** prueba end-to-end con Playwright: simula a una persona usando la UI en un navegador real.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Prueba de extremo a extremo (E2E): un navegador real usa la aplicación como lo haría una persona.` | Describe el tipo de prueba. |
| 2 | `// Ejecuta:  npm run test:e2e   (la primera vez: npx playwright install chromium)` | Comandos útiles. |
| 3 | `import { expect, test } from '@playwright/test';` | Importa API de Playwright. |
| 4 | *(línea vacía)* | Separación visual. |
| 5 | `test('una persona agrega una tarea y la marca como hecha', async ({ page }) => {` | Caso E2E feliz. |
| 6 | `  await page.goto('/');` | Navega a la home. |
| 7 | `  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();` | Verifica que la página cargó. |
| 8 | *(línea vacía)* | Separación visual. |
| 9 | `  const title = \`Tarea E2E ${Date.now()}\`;` | Genera título único para evitar colisiones. |
| 10 | `  await page.getByLabel('Título').fill(title);` | Escribe el título en el input por su label. |
| 11 | `  await page.getByRole('button', { name: 'Agregar' }).click();` | Hace clic en Agregar. |
| 12 | *(línea vacía)* | Separación visual. |
| 13 | `  const checkbox = page.getByRole('checkbox', { name: title });` | Localiza el checkbox de la tarea creada. |
| 14 | `  await expect(checkbox).toBeVisible();` | Confirma que apareció. |
| 15 | `  await checkbox.check();` | Lo marca como hecho. |
| 16 | `  await expect(checkbox).toBeChecked();` | Verifica estado checked. |
| 17 | `});` | Cierra test. |
| 18 | *(línea vacía)* | Separación visual. |
| 19 | `test('muestra un error si el título está vacío', async ({ page }) => {` | Caso de validación en UI. |
| 20 | `  await page.goto('/');` | Navega. |
| 21 | `  await page.getByRole('button', { name: 'Agregar' }).click();` | Envía formulario vacío. |
| 22 | `  await expect(page.getByRole('alert')).toHaveText('El título es obligatorio');` | Verifica mensaje de error accesible. |
| 23 | `});` | Cierra test. |

## 32. `vite.config.ts`

**Propósito:** configurar Vite para servir el frontend en desarrollo, hacer proxy de `/api` al backend y definir la salida de build.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Vite sirve el frontend en desarrollo (http://localhost:5173) y lo empaqueta para producción.` | Describe rol de Vite. |
| 2 | `// En desarrollo, toda petición a /api se reenvía al servidor Express en el puerto 3000.` | Explica proxy. |
| 3 | `import { defineConfig } from 'vite';` | Importa helper tipado de configuración. |
| 4 | *(línea vacía)* | Separación visual. |
| 5 | `export default defineConfig({` | Exporta configuración. |
| 6 | `  root: 'src/app/web',` | Define raíz del frontend. |
| 7 | `  build: {` | Opciones de build. |
| 8 | `    outDir: '../../../dist/web',` | Directorio de salida relativo al root. |
| 9 | `    emptyOutDir: true,` | Limpia salida antes de construir. |
| 10 | `  },` | Cierra build. |
| 11 | `  server: {` | Opciones de servidor dev. |
| 12 | `    port: 5173,` | Puerto dev. |
| 13 | `    proxy: {` | Configura proxy. |
| 14 | `      '/api': 'http://localhost:3000',` | Redirige `/api` al backend Express. |
| 15 | `    },` | Cierra proxy. |
| 16 | `  },` | Cierra server. |
| 17 | `});` | Cierra config. |

---

## 33. `vitest.config.ts`

**Propósito:** configurar Vitest con dos proyectos: pruebas unitarias y pruebas de integración.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Dos grupos de pruebas:` | Introduce separación. |
| 2 | `//   unit         rápidas, sin base de datos       → npm test` | Proyecto unit. |
| 3 | `//   integration  API + PostgreSQL de pruebas real  → npm run test:integration` | Proyecto integration. |
| 4 | `import { defineConfig } from 'vitest/config';` | Importa config de Vitest. |
| 5 | *(línea vacía)* | Separación visual. |
| 6 | `export default defineConfig({` | Exporta config. |
| 7 | `  test: {` | Bloque de pruebas. |
| 8 | `    projects: [` | Define proyectos. |
| 9 | `      {` | Proyecto unit. |
| 10 | `        test: {` | Config interna. |
| 11 | `          name: 'unit',` | Nombre del proyecto. |
| 12 | `          include: ['tests/unit/**/*.test.ts'],` | Archivos incluidos. |
| 13 | `        },` | Cierra test. |
| 14 | `      },` | Cierra proyecto unit. |
| 15 | `      {` | Proyecto integration. |
| 16 | `        test: {` | Config interna. |
| 17 | `          name: 'integration',` | Nombre. |
| 18 | `          include: ['tests/integration/**/*.test.ts'],` | Incluye tests de integración. |
| 19 | `          globalSetup: ['tests/integration/global-setup.ts'],` | Ejecuta setup global antes. |
| 20 | `          fileParallelism: false,` | Evita paralelismo entre archivos para no chocar con la BD compartida. |
| 21 | `        },` | Cierra test. |
| 22 | `      },` | Cierra proyecto integration. |
| 23 | `    ],` | Cierra projects. |
| 24 | `  },` | Cierra test. |
| 25 | `});` | Cierra config. |

---

## 34. `playwright.config.ts`

**Propósito:** configurar Playwright para pruebas E2E, incluyendo levantamiento automático del servidor sobre la BD de pruebas.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// Pruebas E2E con Playwright. Levanta su propio servidor en el puerto 3100 usando` | Describe estrategia. |
| 2 | `// la base de PRUEBAS, construye el frontend y abre Chromium.` | Completa el flujo. |
| 3 | `import { defineConfig, devices } from '@playwright/test';` | Importa API de Playwright. |
| 4 | *(línea vacía)* | Separación visual. |
| 5 | `try {` | Carga `.env` opcional. |
| 6 | `  process.loadEnvFile('.env');` | Carga variables. |
| 7 | `} catch {` | Ignora si falta. |
| 8 | `  // En CI no hay .env.` | Comentario. |
| 9 | `}` | Cierra catch. |
| 10 | *(línea vacía)* | Separación visual. |
| 11 | `const testDatabaseUrl = process.env.TEST_DATABASE_URL ?? '';` | Lee URL de BD de pruebas; default vacío. |
| 12 | *(línea vacía)* | Separación visual. |
| 13 | `export default defineConfig({` | Exporta config. |
| 14 | `  testDir: 'tests/e2e',` | Directorio de tests E2E. |
| 15 | `  retries: process.env.CI ? 1 : 0,` | En CI reintenta 1 vez por flakes. |
| 16 | `  reporter: process.env.CI ? 'github' : 'list',` | Reporter según entorno. |
| 17 | `  use: {` | Opciones compartidas. |
| 18 | `    baseURL: 'http://localhost:3100',` | URL base de la app bajo prueba. |
| 19 | `    trace: 'on-first-retry',` | Guarda trace al reintentar. |
| 20 | `  },` | Cierra use. |
| 21 | `  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],` | Ejecuta en Chromium desktop. |
| 22 | `  webServer: {` | Levanta servidor antes de tests. |
| 23 | `    command: 'node db/migrate.ts && npm run build && node src/app/server.ts',` | Migra, construye frontend y arranca server. |
| 24 | `    url: 'http://localhost:3100/api/health',` | Playwright espera a que este endpoint responda. |
| 25 | `    reuseExistingServer: !process.env.CI,` | En local reutiliza servidor si ya existe; en CI no. |
| 26 | `    timeout: 120_000,` | Timeout de arranque. |
| 27 | `    env: {` | Variables para el proceso del servidor. |
| 28 | `      PORT: '3100',` | Puerto del servidor E2E. |
| 29 | `      DATABASE_URL: testDatabaseUrl,` | Usa BD de pruebas (nombre de variable; el valor viene del entorno). |
| 30 | `    },` | Cierra env. |
| 31 | `  },` | Cierra webServer. |
| 32 | `});` | Cierra config. |

---

## 35. `tsconfig.json`

**Propósito:** configurar el chequeo de tipos de TypeScript. No emite archivos; Node y Vite se encargan de ejecutar/empaquetar.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `{` | Inicio del JSON. |
| 2 | `  // TypeScript solo REVISA los tipos (npm run typecheck); no genera archivos.` | Aclara `noEmit`. |
| 3 | `  // El backend lo ejecuta Node.js directamente y el frontend lo empaqueta Vite.` | Explica el flujo real. |
| 4 | `  "compilerOptions": {` | Opciones del compilador/typechecker. |
| 5 | `    "target": "es2023",` | Nivel de JS objetivo. |
| 6 | `    "lib": ["es2023", "dom", "dom.iterable"],` | APIs disponibles en tipado (Node/JS moderno + DOM). |
| 7 | `    "module": "nodenext",` | Sistema de módulos compatible con Node ESM moderno. |
| 8 | `    "moduleResolution": "nodenext",` | Resolución de módulos acorde a NodeNext. |
| 9 | `    "types": ["node"],` | Incluye tipos de Node. |
| 10 | `    "strict": true,` | Activa modo estricto de TS. |
| 11 | `    "noImplicitOverride": true,` | Obliga a marcar overrides explícitos. |
| 12 | `    "noFallthroughCasesInSwitch": true,` | Evita caer accidentalmente entre casos de switch. |
| 13 | `    "noEmit": true,` | No genera JS; solo verifica tipos. |
| 14 | `    "allowImportingTsExtensions": true,` | Permite imports con `.ts`. |
| 15 | `    "erasableSyntaxOnly": true,` | Restringe a sintaxis TS que puede borrarse sin transformar semántica (compatible con ejecución directa). |
| 16 | `    "verbatimModuleSyntax": true,` | Preserva forma de imports/exports de tipo/valor. |
| 17 | `    "isolatedModules": true,` | Asegura compatibilidad con herramientas que transpilan por archivo. |
| 18 | `    "skipLibCheck": true` | Omite chequeo de tipos en dependencias para velocidad. |
| 19 | `  },` | Cierra compilerOptions. |
| 20 | `  "include": ["src", "db", "tests", "*.ts"]` | Archivos/carpetas incluidos en el chequeo. |
| 21 | `}` | Cierra JSON. |

**Notas de la sección**
- **`strict`:** activa un conjunto de chequeos que previenen muchos errores comunes.
- **`erasableSyntaxOnly`:** favorece TS que Node puede ejecutar eliminando tipos, alineado con la regla del proyecto.

---

## 36. `eslint.config.js`

**Propósito:** configurar ESLint para detectar errores y aplicar reglas de estilo/calidad en JS/TS.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `// ESLint revisa el estilo y errores comunes.  Ejecuta:  npm run lint` | Propósito y comando. |
| 2 | `import js from '@eslint/js';` | Reglas base recomendadas de JS. |
| 3 | `import { defineConfig } from 'eslint/config';` | Helper de configuración. |
| 4 | `import globals from 'globals';` | Conjuntos de globals (node, browser). |
| 5 | `import tseslint from 'typescript-eslint';` | Integración ESLint+TS. |
| 6 | *(línea vacía)* | Separación visual. |
| 7 | `export default defineConfig(` | Exporta config. |
| 8 | `  {` | Bloque de ignores. |
| 9 | `    ignores: ['dist/', 'node_modules/', 'playwright-report/', 'test-results/', 'clon/'],` | Excluye carpetas generadas o externas al flujo principal. |
| 10 | `  },` | Cierra ignores. |
| 11 | `  js.configs.recommended,` | Aplica reglas recomendadas JS. |
| 12 | `  tseslint.configs.recommended,` | Aplica reglas recomendadas TS. |
| 13 | `  {` | Bloque de reglas personalizadas. |
| 14 | `    languageOptions: {` | Opciones de lenguaje. |
| 15 | `      globals: { ...globals.node, ...globals.browser },` | Reconoce globals de Node y navegador. |
| 16 | `    },` | Cierra languageOptions. |
| 17 | `    rules: {` | Reglas del proyecto. |
| 18 | `      '@typescript-eslint/no-explicit-any': 'error',` | Prohíbe `any` explícito. |
| 19 | `      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],` | Error por variables no usadas, salvo prefijo `_`. |
| 20 | `      eqeqeq: 'error',` | Obliga a usar `===`/`!==`. |
| 21 | `      'prefer-const': 'error',` | Prefiere `const` cuando no se reasigna. |
| 22 | `    },` | Cierra rules. |
| 23 | `  },` | Cierra bloque custom. |
| 24 | `);` | Cierra defineConfig. |

---

## 37. `package.json`

**Propósito:** definir metadatos del proyecto, scripts de ejecución/pruebas y dependencias.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `{` | Inicio JSON. |
| 2 | `  "name": "pizarradibujo",` | Nombre del paquete/proyecto. |
| 3 | `  "version": "0.1.0",` | Versión actual. |
| 4 | `  "description": "Proyecto de Lenguaje de Programación · cambia este texto por la descripción de tu producto",` | Descripción placeholder. |
| 5 | `  "private": true,` | Evita publicación accidental en npm. |
| 6 | `  "type": "module",` | Usa módulos ESM por defecto. |
| 7 | `  "engines": {` | Requisitos de runtime. |
| 8 | `    "node": ">=22.18"` | Versión mínima de Node. |
| 9 | `  },` | Cierra engines. |
| 10 | `  "scripts": {` | Scripts npm. |
| 11 | `    "dev": "concurrently -n api,web -c blue,magenta \"npm:dev:api\" \"npm:dev:web\"",` | Levanta API y web en paralelo en desarrollo. |
| 12 | `    "dev:api": "node --watch --env-file-if-exists=.env src/app/server.ts",` | Ejecuta backend con watch y carga `.env` si existe. |
| 13 | `    "dev:web": "vite",` | Levanta servidor dev de Vite. |
| 14 | `    "build": "vite build",` | Construye frontend para producción. |
| 15 | `    "start": "node --env-file-if-exists=.env src/app/server.ts",` | Arranca servidor en modo normal. |
| 16 | `    "migrate": "node --env-file-if-exists=.env db/migrate.ts",` | Aplica migraciones. |
| 17 | `    "db:reset": "node --env-file-if-exists=.env db/migrate.ts --reset",` | Resetea BD y reaplica migraciones. |
| 18 | `    "seed": "node --env-file-if-exists=.env db/seed.ts",` | Carga datos de prueba. |
| 19 | `    "lint": "eslint .",` | Ejecuta linter. |
| 20 | `    "typecheck": "tsc",` | Ejecuta chequeo de tipos. |
| 21 | `    "test": "vitest run --project unit",` | Corre pruebas unitarias. |
| 22 | `    "test:watch": "vitest --project unit",` | Unit tests en modo watch. |
| 23 | `    "test:integration": "vitest run --project integration",` | Corre integración. |
| 24 | `    "test:e2e": "playwright test",` | Corre E2E. |
| 25 | `    "check": "npm run lint && npm run typecheck && npm test",` | Gate de calidad rápido antes de commit. |
| 26 | `    "bench": "node src/shared/algorithms/benchmark.ts",` | Ejecuta benchmark. |
| 27 | `    "backlog": "node scripts/crear-backlog.mjs"` | Ejecuta script de backlog. |
| 28 | `  },` | Cierra scripts. |
| 29 | `  "dependencies": {` | Dependencias de runtime. |
| 30 | `    "express": "^5.3.0",` | Framework HTTP. |
| 31 | `    "pg": "^8.23.1",` | Driver PostgreSQL. |
| 32 | `    "zod": "^4.6.7"` | Validación de esquemas. |
| 33 | `  },` | Cierra dependencies. |
| 34 | `  "devDependencies": {` | Dependencias de desarrollo. |
| 35 | `    "@eslint/js": "^10.0.1",` | Reglas base ESLint. |
| 36 | `    "@playwright/test": "^1.64.1",` | Testing E2E. |
| 37 | `    "@types/express": "^5.0.6",` | Tipos para Express. |
| 38 | `    "@types/node": "^24.19.2",` | Tipos Node. |
| 39 | `    "@types/pg": "^8.23.1",` | Tipos pg. |
| 40 | `    "@types/supertest": "^7.2.1",` | Tipos Supertest. |
| 41 | `    "concurrently": "^10.0.6",` | Ejecuta procesos en paralelo. |
| 42 | `    "eslint": "^10.13.0",` | Linter. |
| 43 | `    "globals": "^17.13.0",` | Globals para ESLint. |
| 44 | `    "supertest": "^7.3.1",` | HTTP testing para integración. |
| 45 | `    "typescript": "~6.0.3",` | TypeScript. |
| 46 | `    "typescript-eslint": "^8.72.0",` | ESLint para TS. |
| 47 | `    "vite": "^8.3.5",` | Bundler/dev server frontend. |
| 48 | `    "vitest": "^5.0.5"` | Framework de pruebas. |
| 49 | `  }` | Cierra devDependencies. |
| 50 | `}` | Cierra JSON. |

---

## 38. `docker-compose.yml`

**Propósito:** orquestar servicios locales: PostgreSQL, Adminer opcional y app completa opcional.

> **Nota:** por la regla de seguridad del repositorio, los valores de usuario/contraseña y la URL de conexión se muestran **redactados** (`<valor-de-desarrollo>`). Consulta `.env.example` en tu entorno local si necesitas el valor concreto; nunca lo copies a un documento, al código ni a un commit.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `# Docker Compose describe los servicios del proyecto. Comandos más usados:` | Introducción. |
| 2 | `#` | Separador. |
| 3 | `#   docker compose up -d                       levanta solo PostgreSQL (lo normal al programar)` | Comando común. |
| 4 | `#   docker compose --profile tools up -d       PostgreSQL + Adminer (ver la base en http://localhost:8080)` | Perfil tools. |
| 5 | `#   docker compose --profile full up --build   PostgreSQL + la aplicación completa (http://localhost:3000)` | Perfil full. |
| 6 | `#   docker compose ps                          qué está corriendo` | Diagnóstico. |
| 7 | `#   docker compose logs -f db                  ver los registros de la base` | Logs. |
| 8 | `#   docker compose down                        apaga todo (tus datos se conservan)` | Apagar. |
| 9 | `#   docker compose down -v                     apaga todo y BORRA los datos` | Apagar y borrar volúmenes. |
| 10 | `#` | Separador. |
| 11 | `# El tutorial completo está en el repositorio del curso: tutoriales/04-docker.md` | Referencia. |
| 12 | *(línea vacía)* | Separación visual. |
| 13 | `name: pizarradibujo` | Nombre del stack compose. |
| 14 | *(línea vacía)* | Separación visual. |
| 15 | `services:` | Sección de servicios. |
| 16 | `  db:` | Servicio PostgreSQL. |
| 17 | `    image: postgres:17-alpine` | Imagen oficial ligera. |
| 18 | `    environment:` | Variables de entorno del contenedor. |
| 19 | `      POSTGRES_USER: <valor-de-desarrollo>` | Usuario BD dev (redactado; no es un secreto de producción). |
| 20 | `      POSTGRES_PASSWORD: <valor-de-desarrollo>` | Contraseña BD dev (redactada por la regla de seguridad). |
| 21 | `      POSTGRES_DB: app` | Nombre BD dev; no es sensible. |
| 22 | `    ports:` | Mapeo de puertos. |
| 23 | `      # puerto-en-tu-computador:puerto-dentro-del-contenedor` | Explicación. |
| 24 | `      # Usamos 5433 afuera para no chocar con un PostgreSQL que ya tengas instalado.` | Razón del puerto. |
| 25 | `      - "5433:5432"` | Expone 5432 del contenedor en 5433 local. |
| 26 | `    volumes:` | Volúmenes. |
| 27 | `      - db-data:/var/lib/postgresql/data` | Persistencia de datos. |
| 28 | `      - ./db/init:/docker-entrypoint-initdb.d:ro` | Scripts init solo lectura. |
| 29 | `    healthcheck:` | Chequeo de salud. |
| 30 | `      test: ["CMD-SHELL", "pg_isready -U app -d app"]` | Comando para saber si PG está listo. |
| 31 | `      interval: 5s` | Frecuencia. |
| 32 | `      timeout: 3s` | Timeout. |
| 33 | `      retries: 10` | Reintentos. |
| 34 | *(línea vacía)* | Separación visual. |
| 35 | `  adminer:` | UI web para BD. |
| 36 | `    image: adminer` | Imagen Adminer. |
| 37 | `    profiles: ["tools"]` | Solo se levanta con perfil tools. |
| 38 | `    ports:` | Puerto. |
| 39 | `      - "8080:8080"` | Expone Adminer en 8080. |
| 40 | `    depends_on:` | Depende de db. |
| 41 | `      - db` | Espera servicio db. |
| 42 | *(línea vacía)* | Separación visual. |
| 43 | `  app:` | Servicio de aplicación. |
| 44 | `    build: .` | Construye con Dockerfile local. |
| 45 | `    profiles: ["full"]` | Solo en perfil full. |
| 46 | `    environment:` | Env vars de app. |
| 47 | `      DATABASE_URL: postgres://<usuario>:<contraseña>@db:5432/app` | URL interna al servicio `db` con credenciales redactadas; el nombre del host y el puerto son los importantes para entender la arquitectura. |
| 48 | `      PORT: "3000"` | Puerto app. |
| 49 | `      NODE_ENV: production` | Modo producción. |
| 50 | `    ports:` | Mapeo. |
| 51 | `      - "3000:3000"` | Expone app. |
| 52 | `    depends_on:` | Dependencia. |
| 53 | `      db:` | Depende de db. |
| 54 | `        condition: service_healthy` | Espera healthcheck OK. |
| 55 | *(línea vacía)* | Separación visual. |
| 56 | `volumes:` | Volúmenes nombrados. |
| 57 | `  db-data:` | Volumen para persistir PostgreSQL. |

---

## 39. `Dockerfile`

**Propósito:** construir imagen de producción en dos etapas: build del frontend y runtime liviano con Node.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `# Imagen de la aplicación para producción. Se construye en dos etapas:` | Explica multi-stage build. |
| 2 | `#   1. "build": instala todo y empaqueta el frontend con Vite.` | Etapa 1. |
| 3 | `#   2. final: solo lo necesario para correr (sin herramientas de desarrollo). Más liviana y segura.` | Etapa 2. |
| 4 | *(línea vacía)* | Separación visual. |
| 5 | `# ── Etapa 1 ────────────────────────────────────────────────` | Encabezado etapa build. |
| 6 | `FROM node:24-alpine AS build` | Base Node Alpine para build. |
| 7 | `WORKDIR /app` | Directorio de trabajo. |
| 8 | `COPY package.json package-lock.json ./` | Copia manifiestos para cachear deps. |
| 9 | `RUN npm ci` | Instala dependencias exactas. |
| 10 | `COPY . .` | Copia el resto del código. |
| 11 | `RUN npm run build` | Construye frontend. |
| 12 | *(línea vacía)* | Separación visual. |
| 13 | `# ── Etapa 2 ────────────────────────────────────────────────` | Encabezado etapa runtime. |
| 14 | `FROM node:24-alpine` | Imagen final liviana. |
| 15 | `WORKDIR /app` | Directorio de trabajo. |
| 16 | `ENV NODE_ENV=production` | Modo producción. |
| 17 | `COPY package.json package-lock.json ./` | Copia manifiestos. |
| 18 | `RUN npm ci --omit=dev && npm cache clean --force` | Instala solo deps de producción y limpia cache. |
| 19 | `COPY src ./src` | Copia código fuente backend. |
| 20 | `COPY db ./db` | Copia migraciones/seed/init. |
| 21 | `COPY --from=build /app/dist ./dist` | Copia frontend construido desde etapa build. |
| 22 | `COPY docker-entrypoint.sh ./` | Copia entrypoint. |
| 23 | `# Carpeta para el log de operaciones (H5.2): el usuario "node" necesita poder escribir en ella.` | Prepara carpeta data. |
| 24 | `RUN mkdir -p data && chown node:node data` | Crea data y da permisos al usuario node. |
| 25 | `# No correr como administrador (root) dentro del contenedor.` | Buenas prácticas de seguridad. |
| 26 | `USER node` | Cambia a usuario no root. |
| 27 | `EXPOSE 3000` | Documenta puerto. |
| 28 | `ENTRYPOINT ["sh", "./docker-entrypoint.sh"]` | Define punto de entrada. |

---

## 40. `docker-entrypoint.sh`

**Propósito:** script de arranque del contenedor: aplica migraciones y luego ejecuta el servidor con `exec` para manejo correcto de señales.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `#!/bin/sh` | Shebang para shell POSIX. |
| 2 | `# Se ejecuta al arrancar el contenedor.` | Descripción. |
| 3 | `set -e` | Hace que el script falle ante cualquier comando con error. |
| 4 | *(línea vacía)* | Separación visual. |
| 5 | `# 1. Aplica las migraciones pendientes.` | Paso 1. |
| 6 | `node db/migrate.ts` | Ejecuta migraciones. |
| 7 | *(línea vacía)* | Separación visual. |
| 8 | `# 2. Arranca el servidor. \`exec\` reemplaza este shell por Node, así Node recibe` | Paso 2 y explicación de `exec`. |
| 9 | `#    directamente las señales SIGTERM/SIGINT de Docker y puede cerrar en orden (Unidad 4).` | Relación con señales. |
| 10 | `#    Sin \`exec\`, la señal le llega al shell y Node muere sin despedirse.` | Consecuencia de no usar exec. |
| 11 | `exec node src/app/server.ts` | Reemplaza el proceso shell por Node. |

**Notas de la sección**
- **`exec`:** reemplaza el proceso actual; importante en contenedores para que PID 1 reciba señales.

---

## 41. `scripts/crear-backlog.mjs`

**Propósito:** automatizar la creación del backlog del curso en GitHub (labels, milestones, issues y project) usando GitHub CLI.

| Línea | Código | ¿Qué hace? |
|---:|---|---|
| 1 | `#!/usr/bin/env node` | Shebang para ejecución directa. |
| 2 | `// Carga el backlog común del curso en TU repositorio de GitHub:` | Descripción general. |
| 3 | `//   1. Etiquetas (labels): una por épica, más "historia", "bonus" y "bug".` | Paso 1. |
| 4 | `//   2. Hitos (milestones): Sprint 0 … Sprint 6, con su fecha de entrega.` | Paso 2. |
| 5 | `//   3. Un Issue por historia, con su épica, sprint y criterios de aceptación.` | Paso 3. |
| 6 | `//   4. Un GitHub Project "<repo> · Backlog" con todos los Issues.` | Paso 4. |
| 7 | `//` | Separador. |
| 8 | `// Requisitos: GitHub CLI instalado (https://cli.github.com) y sesión iniciada:` | Requisitos. |
| 9 | `//   gh auth login` | Auth. |
| 10 | `//   gh auth refresh -s project     ← permiso para crear el Project` | Permiso project. |
| 11 | `//` | Separador. |
| 12 | `// Uso (desde la carpeta de tu repositorio):` | Uso. |
| 13 | `//   npm run backlog                    hace todo` | Comando base. |
| 14 | `//   npm run backlog -- --dry-run       solo muestra lo que haría, sin crear nada` | Dry run. |
| 15 | `//   npm run backlog -- --sin-project   crea etiquetas, hitos e Issues, pero no el Project` | Sin project. |
| 16 | `//` | Separador. |
| 17 | `// Se puede ejecutar varias veces: lo que ya existe no se duplica.` | Idempotencia parcial. |
| 18 | `import { execFileSync } from 'node:child_process';` | Ejecuta comandos externos sin shell. |
| 19 | `import { readFileSync } from 'node:fs';` | Lee backlog JSON. |
| 20 | `import path from 'node:path';` | Manejo de rutas. |
| 21 | *(línea vacía)* | Separación visual. |
| 22 | `const args = new Set(process.argv.slice(2));` | Parseo simple de flags CLI. |
| 23 | `const DRY_RUN = args.has('--dry-run');` | Bandera dry-run. |
| 24 | `const WITH_PROJECT = !args.has('--sin-project');` | Bandera para crear project. |
| 25 | *(línea vacía)* | Separación visual. |
| 26 | `const backlog = JSON.parse(readFileSync(path.join(import.meta.dirname, 'backlog.json'), 'utf8'));` | Carga definición del backlog. |
| 27 | `const epics = new Map(backlog.epics.map((epic) => [epic.id, epic]));` | Índice de épicas por id. |
| 28 | *(línea vacía)* | Separación visual. |
| 29 | `// ── utilidades ──────────────────────────────────────────────────────────────────` | Sección utilidades. |
| 30 | `function gh(argv) {` | Wrapper para ejecutar `gh`. |
| 31 | `  return execFileSync('gh', argv, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] }).trim();` | Ejecuta y devuelve stdout limpio. |
| 32 | `}` | Cierra gh. |
| 33 | *(línea vacía)* | Separación visual. |
| 34 | `function ghWrite(argv, description) {` | Wrapper para operaciones que escriben en GitHub. |
| 35 | `  if (DRY_RUN) {` | En dry-run no ejecuta. |
| 36 | `    console.log(\`  [dry-run] ${description}\`);` | Solo informa. |
| 37 | `    return '';` | Devuelve vacío. |
| 38 | `  }` | Cierra if. |
| 39 | `  return gh(argv);` | Ejecuta real. |
| 40 | `}` | Cierra ghWrite. |
| 41 | *(línea vacía)* | Separación visual. |
| 42 | `const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));` | Pausa async. |
| 43 | *(línea vacía)* | Separación visual. |
| 44 | `function fail(message) {` | Termina con error legible. |
| 45 | `  console.error(\`\n✖ ${message}\n\`);` | Imprime mensaje. |
| 46 | `  process.exit(1);` | Sale. |
| 47 | `}` | Cierra fail. |
| 48 | *(línea vacía)* | Separación visual. |
| 49 | `// ── 0. Comprobaciones ───────────────────────────────────────────────────────────` | Sección checks. |
| 50 | `try {` | Verifica gh instalado. |
| 51 | `  gh(['--version']);` | Llama gh. |
| 52 | `} catch {` | Si falla... |
| 53 | `  fail('No encuentro GitHub CLI (gh). Instálalo desde https://cli.github.com y vuelve a intentar.');` | Mensaje. |
| 54 | `}` | Cierra try. |
| 55 | `try {` | Verifica auth. |
| 56 | `  gh(['auth', 'status']);` | Estado auth. |
| 57 | `} catch {` | Si falla... |
| 58 | `  fail('No has iniciado sesión en GitHub CLI. Ejecuta:  gh auth login');` | Mensaje. |
| 59 | `}` | Cierra try. |
| 60 | *(línea vacía)* | Separación visual. |
| 61 | `let repo;` | Variable para metadata del repo. |
| 62 | `try {` | Obtiene repo actual. |
| 63 | `  repo = JSON.parse(gh(['repo', 'view', '--json', 'nameWithOwner,name,owner,url']));` | Consulta repo via gh. |
| 64 | `} catch {` | Si falla... |
| 65 | `  fail('Esta carpeta no está conectada a un repositorio de GitHub. Ejecuta el script dentro de tu repositorio clonado.');` | Mensaje. |
| 66 | `}` | Cierra try. |
| 67 | `const owner = repo.owner.login;` | Extrae owner. |
| 68 | `console.log(\`\nRepositorio: ${repo.nameWithOwner}${DRY_RUN ? '   (modo dry-run: no se crea nada)' : ''}\n\`);` | Imprime contexto. |
| 69 | *(línea vacía)* | Separación visual. |
| 70 | `// ── 1. Etiquetas ────────────────────────────────────────────────────────────────` | Sección labels. |
| 71 | `console.log('1/4 Etiquetas');` | Progreso. |
| 72 | `const labels = [` | Define labels. |
| 73 | `  { name: 'historia', color: '0e8a16', description: 'Historia de usuario' },` | Label historia. |
| 74 | `  { name: 'bonus', color: 'fbca04', description: 'Opcional: suma puntos extra' },` | Label bonus. |
| 75 | `  { name: 'bug', color: 'd73a4a', description: 'Algo no funciona' },` | Label bug. |
| 76 | `  ...backlog.epics.map((epic) => ({` | Labels por épica. |
| 77 | `    name: \`epica:${epic.id}\`,` | Nombre. |
| 78 | `    color: epic.color,` | Color. |
| 79 | `    description: \`${epic.id} · ${epic.name}\`,` | Descripción. |
| 80 | `  })),` | Cierra map. |
| 81 | `];` | Cierra labels. |
| 82 | `for (const label of labels) {` | Itera labels. |
| 83 | `  ghWrite(` | Crea/actualiza label. |
| 84 | `    ['label', 'create', label.name, '--color', label.color, '--description', label.description, '--force'],` | `--force` lo hace idempotente. |
| 85 | `    \`etiqueta ${label.name}\`,` | Descripción dry-run. |
| 86 | `  );` | Cierra llamada. |
| 87 | `}` | Cierra for. |
| 88 | `console.log(\`  ✓ ${labels.length} etiquetas listas\`);` | Resumen. |
| 89 | *(línea vacía)* | Separación visual. |
| 90 | `// ── 2. Hitos (milestones) ───────────────────────────────────────────────────────` | Sección milestones. |
| 91 | `console.log('2/4 Hitos (un hito por sprint)');` | Progreso. |
| 92 | `const existingMilestones = new Set(` | Carga milestones existentes. |
| 93 | `  JSON.parse(gh(['api', \`repos/${repo.nameWithOwner}/milestones?state=all&per_page=100\`])).map((m) => m.title),` | Consulta API y extrae títulos. |
| 94 | `);` | Cierra Set. |
| 95 | `for (const sprint of backlog.sprints) {` | Itera sprints. |
| 96 | `  if (existingMilestones.has(sprint.title)) continue;` | Evita duplicar. |
| 97 | `  ghWrite(` | Crea milestone. |
| 98 | `    [` | Args. |
| 99 | `      'api', '-X', 'POST', \`repos/${repo.nameWithOwner}/milestones\`,` | Endpoint REST. |
| 100 | `      '-f', \`title=${sprint.title}\`,` | Título. |
| 101 | `      '-f', \`description=${sprint.weeks} · ${sprint.goal}\`,` | Descripción. |
| 102 | `      ...(sprint.due ? ['-f', \`due_on=${sprint.due}T12:00:00Z\`] : []),` | Fecha límite opcional. |
| 103 | `    ],` | Cierra args. |
| 104 | `    \`hito ${sprint.title}\`,` | Dry-run desc. |
| 105 | `  );` | Cierra llamada. |
| 106 | `}` | Cierra for. |
| 107 | `console.log(\`  ✓ ${backlog.sprints.length} hitos listos\`);` | Resumen. |
| 108 | *(línea vacía)* | Separación visual. |
| 109 | `// ── 3. Issues ───────────────────────────────────────────────────────────────────` | Sección issues. |
| 110 | `console.log('3/4 Issues (uno por historia)');` | Progreso. |
| 111 | `const existingIssues = JSON.parse(` | Lee issues existentes. |
| 112 | `  gh(['issue', 'list', '--state', 'all', '--limit', '500', '--json', 'title,url']),` | Lista todos. |
| 113 | `);` | Cierra parse. |
| 114 | `const urlById = new Map();` | Mapa storyId -> url. |
| 115 | `for (const issue of existingIssues) {` | Indexa issues existentes. |
| 116 | `  const id = issue.title.split(' · ')[0];` | Extrae id del título. |
| 117 | `  urlById.set(id, issue.url);` | Guarda URL. |
| 118 | `}` | Cierra for. |
| 119 | *(línea vacía)* | Separación visual. |
| 120 | `function issueBody(story) {` | Construye cuerpo markdown del issue. |
| 121 | `  const epic = epics.get(story.epic);` | Busca épica. |
| 122 | `  const criteria = story.criteria.map((c) => \`- [ ] ${c}\`).join('\n');` | Checklist de criterios. |
| 123 | `  return [` | Arma líneas del body. |
| 124 | `    \`**Épica:** ${epic.id} · ${epic.name}\`,` | Épica. |
| 125 | `    \`**Unidad del programa:** ${epic.unit}\`,` | Unidad. |
| 126 | `    \`**Sprint:** ${story.sprint}${story.bonus ? '  ·  **Bonus**' : ''}\`,` | Sprint y bonus. |
| 127 | `    '',` | Línea vacía. |
| 128 | `    '## Historia',` | Sección historia. |
| 129 | `    '',` | Línea vacía. |
| 130 | `    story.story,` | Texto historia. |
| 131 | `    '',` | Línea vacía. |
| 132 | `    '## Criterios de aceptación',` | Sección criterios. |
| 133 | `    '',` | Línea vacía. |
| 134 | `    criteria,` | Checklist. |
| 135 | `    '',` | Línea vacía. |
| 136 | `    '## Definición de terminado',` | DoD. |
| 137 | `    '',` | Línea vacía. |
| 138 | `    '- [ ] Cerrado por un PR con descripción y bitácora de IA',` | DoD item. |
| 139 | `    '- [ ] Tipos, pruebas e integración continua en verde',` | DoD item. |
| 140 | `    '- [ ] Revisado y aprobado por mi compañero',` | DoD item. |
| 141 | `    '- [ ] Desplegado',` | DoD item. |
| 142 | `    '',` | Línea vacía. |
| 143 | `    '> Adapta esta historia a tu producto: escribe en un comentario cómo se aplica en tu caso',` | Nota al estudiante. |
| 144 | `    '> (por ejemplo, qué es "la cola" en tu dominio) antes de empezar a programar.',` | Nota continuación. |
| 145 | `  ].join('\n');` | Une con saltos de línea. |
| 146 | `}` | Cierra issueBody. |
| 147 | *(línea vacía)* | Separación visual. |
| 148 | `let created = 0;` | Contador de issues creados. |
| 149 | `for (const story of backlog.stories) {` | Itera historias. |
| 150 | `  if (urlById.has(story.id)) continue;` | Omite existentes. |
| 151 | `  const title = \`${story.id} · ${story.title}\`;` | Título del issue. |
| 152 | `  const argv = [` | Args para gh issue create. |
| 153 | `    'issue', 'create',` | Comando. |
| 154 | `    '--title', title,` | Título. |
| 155 | `    '--body', issueBody(story),` | Body. |
| 156 | `    '--label', 'historia',` | Label base. |
| 157 | `    '--label', \`epica:${story.epic}\`,` | Label épica. |
| 158 | `    '--milestone', story.sprint,` | Milestone. |
| 159 | `  ];` | Cierra args. |
| 160 | `  if (story.bonus) argv.push('--label', 'bonus');` | Agrega label bonus si aplica. |
| 161 | `  const url = ghWrite(argv, \`issue ${title}\`);` | Crea issue. |
| 162 | `  if (url) urlById.set(story.id, url);` | Guarda URL. |
| 163 | `  created++;` | Incrementa contador. |
| 164 | `  if (!DRY_RUN) await sleep(800); // pausa corta para no chocar con los límites de GitHub` | Rate limiting amable. |
| 165 | `}` | Cierra for. |
| 166 | `console.log(\`  ✓ ${created} issues nuevos (${backlog.stories.length - created} ya existían)\`);` | Resumen. |
| 167 | *(línea vacía)* | Separación visual. |
| 168 | `// ── 4. GitHub Project ───────────────────────────────────────────────────────────` | Sección project. |
| 169 | `if (!WITH_PROJECT) {` | Si se omitió project... |
| 170 | `  console.log('4/4 Project omitido (--sin-project)\n');` | Informa. |
| 171 | `  process.exit(0);` | Termina OK. |
| 172 | `}` | Cierra if. |
| 173 | `console.log('4/4 GitHub Project');` | Progreso. |
| 174 | `const projectTitle = \`${repo.name} · Backlog\`;` | Nombre del project. |
| 175 | `let projects;` | Lista proyectos. |
| 176 | `try {` | Consulta proyectos. |
| 177 | `  projects = JSON.parse(gh(['project', 'list', '--owner', owner, '--format', 'json', '--limit', '100'])).projects;` | Obtiene proyectos del owner. |
| 178 | `} catch {` | Si falta permiso... |
| 179 | `  fail(` | Mensaje de ayuda. |
| 180 | `    'Tu sesión de gh no tiene permiso para Projects. Ejecuta:\n\n    gh auth refresh -s project\n\n' +` | Instrucción. |
| 181 | `      'y vuelve a correr  npm run backlog  (los Issues ya creados no se duplican).',` | Reasegura idempotencia. |
| 182 | `  );` | Cierra fail. |
| 183 | `}` | Cierra try. |
| 184 | *(línea vacía)* | Separación visual. |
| 185 | `let project = projects.find((p) => p.title === projectTitle);` | Busca project existente. |
| 186 | `if (!project) {` | Si no existe... |
| 187 | `  if (DRY_RUN) {` | En dry-run solo informa. |
| 188 | `    console.log(\`  [dry-run] crear el Project "${projectTitle}" y agregarle ${backlog.stories.length} issues\n\`);` | Mensaje. |
| 189 | `    process.exit(0);` | Sale. |
| 190 | `  }` | Cierra if. |
| 191 | `  project = JSON.parse(gh(['project', 'create', '--owner', owner, '--title', projectTitle, '--format', 'json']));` | Crea project. |
| 192 | `  console.log(\`  ✓ Project creado: ${project.url}\`);` | Informa. |
| 193 | `}` | Cierra if. |
| 194 | *(línea vacía)* | Separación visual. |
| 195 | `try {` | Intenta vincular project al repo. |
| 196 | `  ghWrite(['project', 'link', String(project.number), '--owner', owner, '--repo', repo.nameWithOwner], 'vincular Project al repositorio');` | Link. |
| 197 | `} catch {` | Si ya estaba vinculado... |
| 198 | `  // Ya estaba vinculado.` | Ignora. |
| 199 | `}` | Cierra try. |
| 200 | *(línea vacía)* | Separación visual. |
| 201 | `let added = 0;` | Contador items agregados. |
| 202 | `for (const story of backlog.stories) {` | Itera historias. |
| 203 | `  const url = urlById.get(story.id);` | Obtiene URL del issue. |
| 204 | `  if (!url) continue;` | Si no hay URL, salta. |
| 205 | `  ghWrite(['project', 'item-add', String(project.number), '--owner', owner, '--url', url], \`agregar ${story.id} al Project\`);` | Agrega item. |
| 206 | `  added++;` | Cuenta. |
| 207 | `}` | Cierra for. |
| 208 | `console.log(\`  ✓ ${added} issues en el Project\`);` | Resumen. |
| 209 | `console.log(\`\nListo. Abre tu Project y sigue el tutorial de GitHub Projects para configurar las columnas:\n  ${project.url}\n\`);` | Mensaje final con URL. |

---

> **Nota:** el código de `clon/` ya no se documenta aquí. Como cambió de placeholder a las tres
> pantallas de Lumina, su explicación línea por línea está en
> [`docs/clon-codigo-comentado.md`](clon-codigo-comentado.md).

---

## Índice

| # | Archivo | Propósito breve |
|---:|---|---|
| 1 | `src/app/server.ts` | Entrada del backend, arranque y apagado ordenado. |
| 2 | `src/app/create-app.ts` | Ensambla Express, rutas, errores y estáticos. |
| 3 | `src/app/web/main.ts` | Entrada frontend; arranca vista de tareas. |
| 4 | `src/shared/config.ts` | Carga configuración desde entorno. |
| 5 | `src/shared/db.ts` | Crea pool PostgreSQL. |
| 6 | `src/shared/logger.ts` | Logger simple con debug condicional. |
| 7 | `src/shared/http-client.ts` | Cliente HTTP genérico frontend. |
| 8 | `src/shared/operation-log.ts` | Contrato pendiente de log append-only. |
| 9 | `src/tasks/task.model.ts` | Esquema Zod y tipos de Task. |
| 10 | `src/tasks/task.repository.ts` | SQL parametrizado CRUD de tasks. |
| 11 | `src/tasks/task.routes.ts` | Rutas HTTP de tasks. |
| 12 | `src/tasks/task.api.ts` | Cliente API frontend de tasks. |
| 13 | `src/tasks/task.view.ts` | Vista DOM de tasks. |
| 14 | `src/shared/structures/stack.ts` | Pila ejemplo resuelta. |
| 15 | `src/shared/structures/linked-list.ts` | Esqueleto lista doble (H3.1). |
| 16 | `src/shared/structures/queue.ts` | Esqueleto cola (H3.3). |
| 17 | `src/shared/structures/hash-table.ts` | Esqueleto tabla hash (H3.4). |
| 18 | `src/shared/algorithms/sort.ts` | BubbleSort resuelto; merge/quick pendientes. |
| 19 | `src/shared/algorithms/search.ts` | BinarySearch pendiente (H4.2). |
| 20 | `src/shared/algorithms/benchmark.ts` | Benchmark de ordenamiento. |
| 21 | `db/migrate.ts` | Runner de migraciones SQL. |
| 22 | `db/seed.ts` | Seed de 10k tareas. |
| 23 | `db/migrations/001_init.sql` | Migración inicial tabla tasks. |
| 24 | `db/init/01-create-test-db.sql` | Crea BD app_test en init Docker. |
| 25 | `tests/unit/architecture.test.ts` | Reglas de screaming architecture. |
| 26 | `tests/unit/stack.test.ts` | Tests unitarios de Stack. |
| 27 | `tests/unit/sort.test.ts` | Tests sort/búsqueda (algunos TODO). |
| 28 | `tests/unit/structures.test.ts` | TODOs de estructuras E3. |
| 29 | `tests/integration/global-setup.ts` | Reset BD de pruebas antes de integración. |
| 30 | `tests/integration/tasks.api.test.ts` | Integración API tasks con PostgreSQL real. |
| 31 | `tests/e2e/tasks.spec.ts` | E2E Playwright para tareas. |
| 32 | `vite.config.ts` | Config Vite dev/build/proxy. |
| 33 | `vitest.config.ts` | Config Vitest proyectos unit/integration. |
| 34 | `playwright.config.ts` | Config Playwright E2E. |
| 35 | `tsconfig.json` | Config TypeScript typecheck. |
| 36 | `eslint.config.js` | Config ESLint. |
| 37 | `package.json` | Scripts y dependencias. |
| 38 | `docker-compose.yml` | Orquestación Docker local. |
| 39 | `Dockerfile` | Imagen producción multi-stage. |
| 40 | `docker-entrypoint.sh` | Entrypoint contenedor: migrate + exec node. |
| 41 | `scripts/crear-backlog.mjs` | Automatiza backlog en GitHub. |
| — | `clon/` | Ver `docs/clon-codigo-comentado.md` (3 pantallas de Lumina). |

## Cómo leer este documento

1. **Empieza por la arquitectura:** lee `src/app/server.ts`, `src/app/create-app.ts` y `src/shared/config.ts` para entender cómo arranca la aplicación.
2. **Sigue una funcionalidad completa:** recorre `task.model.ts` → `task.repository.ts` → `task.routes.ts` → `task.api.ts` → `task.view.ts`. Ese recorrido muestra el patrón que debes repetir en tus propias funcionalidades.
3. **Separa lo "resuelto" de lo "pendiente":** en estructuras y algoritmos, los archivos con `throw new Error('Pendiente: ...')` son tareas del estudiante. Este documento explica lo que hay hoy, no entrega la solución.
4. **Lee las pruebas como especificación:** los tests unitarios, de integración y E2E dicen qué comportamiento se espera. Los `it.todo(...)` marcan trabajo futuro.
5. **Usa el índice como mapa:** si buscas "dónde se valida un input", ve a modelo/rutas; si buscas "dónde está el SQL", ve al repositorio; si buscas "cómo se levanta la BD de pruebas", ve a `docker-compose.yml`, `db/init` y `tests/integration/global-setup.ts`.
6. **Consulta las notas al pie de cada sección:** ahí se resumen conceptos transversales (Zod, SQL parametrizado, señales, genéricos, GC, Big-O, transacciones, etc.).