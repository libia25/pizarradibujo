// Registro mínimo. `debug` solo escribe cuando DEBUG=true y NO estamos en
// producción (historia H2.2). Así el build de producción no revela rutas ni datos
// internos aunque alguien deje DEBUG=true en el entorno.
const debugEnabled = process.env.DEBUG === 'true' && process.env.NODE_ENV !== 'production';

function stamp(): string {
  return new Date().toISOString();
}

export const logger = {
  info(message: string): void {
    console.log(`${stamp()} INFO  ${message}`);
  },
  error(message: string, error?: unknown): void {
    console.error(`${stamp()} ERROR ${message}`, error ?? '');
  },
  debug(message: string): void {
    if (debugEnabled) console.log(`${stamp()} DEBUG ${message}`);
  },
};
