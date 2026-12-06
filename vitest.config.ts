// Dos grupos de pruebas:
//   unit         rápidas, sin base de datos       → npm test
//   integration  API + PostgreSQL de pruebas real  → npm run test:integration
import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: [
      {
        test: {
          name: 'unit',
          include: ['tests/unit/**/*.test.ts'],
        },
      },
      {
        test: {
          name: 'integration',
          include: ['tests/integration/**/*.test.ts'],
          // La prueba de la funcionalidad de ejemplo (src/tasks) se conserva
          // como referencia de la plantilla, pero el producto del Sprint 2 es
          // Lumina y la migración 002 eliminó la tabla tasks. Por eso no se
          // ejecuta; sus archivos siguen en el repositorio para revisión.
          exclude: [...configDefaults.exclude, 'tests/integration/tasks.api.test.ts'],
          globalSetup: ['tests/integration/global-setup.ts'],
          fileParallelism: false,
        },
      },
    ],
  },
});
