import { describe, expect, it } from 'vitest';

import { esquemaCategoria } from './categoria.js';
import { pestanasDelCatalogo } from './pestanas.js';

const categoria = (id: string, orden: number, grupo?: string) =>
  esquemaCategoria.parse({
    id,
    nombre: id,
    vaACocina: true,
    orden,
    ...(grupo === undefined ? {} : { grupo, grupoNombre: 'Empanadas' }),
  });

describe('pestanasDelCatalogo', () => {
  it('junta las empanadas, ordena y deja afuera los adicionales', () => {
    const pestanas = pestanasDelCatalogo([
      categoria('postres', 9),
      categoria('adicionales', 7),
      categoria('empanadas-especiales', 3, 'empanadas'),
      categoria('pizzas', 1),
      categoria('empanadas-clasicas', 2, 'empanadas'),
    ]);
    expect(pestanas).toEqual([
      { id: 'pizzas', nombre: 'pizzas', categorias: ['pizzas'] },
      { id: 'empanadas', nombre: 'Empanadas', categorias: ['empanadas-clasicas', 'empanadas-especiales'] },
      { id: 'postres', nombre: 'postres', categorias: ['postres'] },
    ]);
  });
});
