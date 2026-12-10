import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import boundaries from 'eslint-plugin-boundaries';
import { importX } from 'eslint-plugin-import-x';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

/** Ninguna parte entra a los archivos internos de otra por ruta relativa: se usa el paquete (@pirata/…). */
const RUTAS_INTERNAS_DE_OTRAS_PARTES = {
  group: ['**/dominio/src/**', '**/tickets/src/**', '**/apps/**', '**/e2e/**'],
  message: 'Usá el paquete (@pirata/…), no archivos internos de otra parte del proyecto.',
};

export default tseslint.config(
  {
    ignores: ['**/node_modules/', '**/dist/', '**/coverage/', 'diseno/', 'datos/', 'referencias/'],
  },
  js.configs.recommended,
  tseslint.configs.strictTypeChecked,
  tseslint.configs.stylisticTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    plugins: { 'import-x': importX },
    rules: {
      // Errores explícitos y estados exhaustivos (docs/calidad-codigo.md §1 y §2).
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/no-explicit-any': 'error',
      // Permite sacar un campo con desestructuración: const { pin: _pin, ...usuario } = datos.
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
      'no-empty': ['error', { allowEmptyCatch: false }],
      eqeqeq: ['error', 'always'],
      'no-console': 'error',

      'import-x/order': [
        'error',
        {
          groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index', 'type'],
          'newlines-between': 'always',
          alphabetize: { order: 'asc', caseInsensitive: true },
        },
      ],
      'import-x/no-duplicates': 'error',
    },
  },
  {
    // El dominio es puro: sin entrada/salida ni dependencias de otras partes del proyecto.
    files: ['packages/dominio/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            RUTAS_INTERNAS_DE_OTRAS_PARTES,
            {
              group: ['node:*', 'fs', 'path', 'http', 'net', 'os', 'child_process'],
              message: 'El dominio no hace entrada/salida.',
            },
            { group: ['@pirata/*'], message: 'El dominio no depende de otras partes del proyecto.' },
          ],
        },
      ],
    },
  },
  {
    // Los tests del dominio sí pueden leer archivos de datos reales (catálogo, zona de reparto).
    files: ['packages/dominio/**/*.test.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            RUTAS_INTERNAS_DE_OTRAS_PARTES,
            { group: ['@pirata/*'], message: 'El dominio no depende de otras partes del proyecto.' },
          ],
        },
      ],
    },
  },
  {
    // Los tickets solo arman renglones a partir del dominio: no conocen la app.
    files: ['packages/tickets/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            RUTAS_INTERNAS_DE_OTRAS_PARTES,
            {
              group: ['@pirata/web'],
              message: 'Los tickets solo usan @pirata/dominio.',
            },
          ],
        },
      ],
    },
  },
  {
    // App web: reglas de React y límites entre sus partes (docs/calidad-codigo.md §1).
    files: ['apps/web/src/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended],
    plugins: { boundaries },
    settings: {
      'import/resolver': { typescript: { project: 'apps/web/tsconfig.json' } },
      'boundaries/files': [{ pattern: '**/*.test.{ts,tsx}', category: 'test' }],
      'boundaries/elements': [
        { type: 'app', pattern: 'apps/web/src/app' },
        { type: 'funcionalidad', pattern: 'apps/web/src/funcionalidades/*', capture: ['nombre'] },
        { type: 'datos', pattern: 'apps/web/src/datos' },
        { type: 'ui', pattern: 'apps/web/src/ui' },
        { type: 'lib', pattern: 'apps/web/src/lib' },
        { type: 'recursos', pattern: 'apps/web/src/recursos' },
        { type: 'pruebas', pattern: 'apps/web/src/pruebas' },
      ],
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          message: 'Esta parte de la app no puede usar esa otra (ver docs/calidad-codigo.md §1).',
          policies: [
            {
              from: { element: { type: 'app' } },
              allow: [
                { to: { element: { types: ['ui', 'lib', 'recursos'] } } },
                { to: { element: { type: 'funcionalidad', fileInternalPath: 'index.ts' } } },
                // Los datos de la PC se usan solo por su index.ts.
                { to: { element: { type: 'datos', fileInternalPath: 'index.ts' } } },
              ],
            },
            {
              // Una funcionalidad usa las otras solo por su index.ts (su API pública).
              from: { element: { type: 'funcionalidad' } },
              allow: [
                { to: { element: { types: ['ui', 'lib', 'recursos'] } } },
                { to: { element: { type: 'funcionalidad', fileInternalPath: 'index.ts' } } },
                // Los datos de la PC se usan solo por su index.ts.
                { to: { element: { type: 'datos', fileInternalPath: 'index.ts' } } },
              ],
            },
            { from: { element: { type: 'ui' } }, allow: { to: { element: { type: 'lib' } } } },
            {
              from: { element: { type: 'pruebas' } },
              allow: { to: { element: { types: ['app', 'ui', 'lib', 'funcionalidad', 'datos'] } } },
            },
            { from: { file: { categories: 'test' } }, allow: { to: { element: { type: 'pruebas' } } } },
          ],
        },
      ],
    },
  },
  {
    files: ['**/*.js'],
    extends: [tseslint.configs.disableTypeChecked],
  },
  prettier,
);
