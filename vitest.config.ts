import { fileURLToPath } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';

/** Cobertura mínima por parte del proyecto (docs/calidad-codigo.md §5). */
const COBERTURA_TOTAL = { lines: 100, branches: 100, functions: 100, statements: 100 };
const COBERTURA_TICKETS = { lines: 90, branches: 90, functions: 90, statements: 90 };
const COBERTURA_WEB = { lines: 85, branches: 85, functions: 85, statements: 85 };

export default defineConfig({
  resolve: {
    // Los tests usan el código fuente de los paquetes del monorepo, no lo compilado en dist/.
    alias: {
      '@pirata/dominio': fileURLToPath(new URL('packages/dominio/src/index.ts', import.meta.url)),
      '@pirata/tickets': fileURLToPath(new URL('packages/tickets/src/index.ts', import.meta.url)),
    },
  },
  test: {
    restoreMocks: true,
    projects: [
      {
        extends: true,
        test: { name: 'paquetes', include: ['packages/*/src/**/*.test.ts'], environment: 'node' },
      },
      {
        extends: true,
        plugins: [react()],
        resolve: {
          alias: {
            'virtual:pwa-register/react': fileURLToPath(
              new URL('apps/web/src/pruebas/pwa-falso.ts', import.meta.url),
            ),
          },
        },
        test: {
          name: 'web',
          include: ['apps/web/src/**/*.test.{ts,tsx}'],
          environment: 'jsdom',
          setupFiles: ['apps/web/src/pruebas/configurar.ts'],
        },
      },
    ],
    coverage: {
      provider: 'v8',
      include: ['{apps,packages}/*/src/**/*.{ts,tsx}'],
      // index.ts solo reexporta; pruebas/ son ayudas de los tests, no código del producto.
      exclude: ['**/*.test.{ts,tsx}', '**/index.ts', '**/src/pruebas/**', 'apps/web/src/main.tsx'],
      reporter: ['text', 'html'],
      thresholds: {
        'packages/dominio/src/**': COBERTURA_TOTAL,
        'packages/tickets/src/**': COBERTURA_TICKETS,
        'apps/web/src/**': COBERTURA_WEB,
      },
    },
  },
});
