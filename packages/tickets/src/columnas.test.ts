import { describe, expect, it } from 'vitest';

import { COLUMNAS_POR_TAMANO } from './columnas.js';

describe('COLUMNAS_POR_TAMANO', () => {
  it('usa 48 columnas en letra normal, 24 en doble y 16 en triple', () => {
    expect(COLUMNAS_POR_TAMANO).toEqual({ normal: 48, doble: 24, triple: 16 });
  });
});
