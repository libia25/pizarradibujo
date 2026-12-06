// Configuración por entorno (Unidad 1).
// Equivale a la "compilación condicional" de C: el mismo código se comporta
// distinto según las variables de entorno, sin cambiar una línea.

export type Config = {
  port: number;
  databaseUrl: string;
  debug: boolean;
  isProduction: boolean;
};

function required(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Falta la variable de entorno ${name}. Copia .env.example a .env y revisa sus valores.`);
  }
  return value;
}

export function loadConfig(): Config {
  return {
    port: Number(process.env.PORT ?? 3000),
    databaseUrl: required('DATABASE_URL'),
    // El modo DEBUG es una compilación condicional en tiempo de ejecución:
    // solo se activa fuera de producción (historia H2.2).
    debug: process.env.DEBUG === 'true' && process.env.NODE_ENV !== 'production',
    isProduction: process.env.NODE_ENV === 'production',
  };
}
