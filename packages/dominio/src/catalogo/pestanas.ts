import { CATEGORIA_ADICIONALES } from '../pedidos/cargar-items.js';

import type { Categoria } from './categoria.js';

/** Una pestaña del catálogo en el tomador: una categoría, o varias del mismo grupo (Empanadas). */
export interface PestanaCatalogo {
  id: string;
  nombre: string;
  categorias: string[];
}

/** Pestañas en el orden de las categorías; los adicionales no tienen pestaña (se suman a una pizza). */
export function pestanasDelCatalogo(categorias: readonly Categoria[]): PestanaCatalogo[] {
  const pestanas: PestanaCatalogo[] = [];
  for (const categoria of [...categorias].sort((a, b) => a.orden - b.orden)) {
    if (categoria.id === CATEGORIA_ADICIONALES) continue;
    const id = categoria.grupo ?? categoria.id;
    const existente = pestanas.find((pestana) => pestana.id === id);
    if (existente === undefined) {
      pestanas.push({ id, nombre: categoria.grupoNombre ?? categoria.nombre, categorias: [categoria.id] });
    } else {
      existente.categorias.push(categoria.id);
    }
  }
  return pestanas;
}
