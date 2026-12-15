import path from 'node:path';
import { loadConfig } from '../shared/config.ts';
import { createPool } from '../shared/db.ts';
import { createApp } from './create-app.ts';
import { logger } from '../shared/logger.ts';
import { openOperationLog } from '../shared/operation-log.ts';

const config = loadConfig();
const pool = createPool(config.databaseUrl);

// H5.2: abrimos el log una vez al arrancar. El descriptor (fd) queda abierto hasta el apagado.
const operationLog = await openOperationLog(path.resolve('data/operaciones.log'));
logger.info(`Log de operaciones abierto (fd=${operationLog.fd})`);

const app = createApp({ pool, operationLog });

const server = app.listen(config.port, () => {
  logger.info(`API escuchando en http://localhost:${config.port}`);
});

// ── Unidad 4: manejo de señales ────────────────────────────────────────────────
// Ctrl+C en la terminal envía SIGINT. Docker y los servidores en la nube envían
// SIGTERM antes de apagar el contenedor. Si no las atendemos, el proceso muere
// a mitad de una petición y se pueden perder datos.
let closing = false;

function shutdown(signal: NodeJS.Signals): void {
  if (closing) return;
  closing = true;
  logger.info(`Recibida ${signal}: cerrando de forma ordenada…`);

  server.close(async (error) => {
    // H5.2: cerramos el descriptor de archivo antes de salir.
    await operationLog.close().catch((err: unknown) => logger.error('No se pudo cerrar el log', err));
    await pool.end();
    logger.info('Cierre limpio: conexiones, log y servidor cerrados.');
    process.exit(error ? 1 : 0);
  });

  // Si algo se queda colgado, salimos a la fuerza a los 10 segundos.
  setTimeout(() => {
    logger.error('El cierre tardó demasiado; forzando la salida.');
    process.exit(1);
  }, 10_000).unref();
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
