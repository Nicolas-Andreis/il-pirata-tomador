import { z } from 'zod';

import { esquemaFecha, esquemaId, textoObligatorio } from '../comunes.js';
import { esquemaPrecio } from '../plata/pesos.js';

import { esquemaCategoria } from './categoria.js';
import { esquemaProducto } from './producto.js';

/** Categoría tal como viene en el archivo (`va_a_cocina` en snake_case) → categoría del dominio. */
const esquemaCategoriaDelArchivo = z
  .object({
    id: esquemaId,
    nombre: z.string(),
    va_a_cocina: z.boolean(),
    orden: z.int(),
    grupo: z.string().optional(),
    grupoNombre: z.string().optional(),
  })
  .transform(({ va_a_cocina, ...resto }) => ({ ...resto, vaACocina: va_a_cocina }))
  .pipe(esquemaCategoria);

/** Campos del catálogo (los comparte el archivo de precios publicado). */
export const camposCatalogo = {
  sucursal: esquemaId,
  actualizado: esquemaFecha,
  moneda: z.literal('ARS'),
  envio: z.object({
    nombre: textoObligatorio('Falta el nombre del envío'),
    precio: esquemaPrecio,
  }),
  categorias: z.array(esquemaCategoriaDelArchivo).min(1, 'El catálogo no tiene categorías'),
  productos: z.array(esquemaProducto).min(1, 'El catálogo no tiene productos'),
};

type CamposCatalogo = z.infer<z.ZodObject<typeof camposCatalogo>>;

/** Controla que no haya ids repetidos y que cada producto use una categoría existente. */
export function revisarCatalogo(
  catalogo: Pick<CamposCatalogo, 'categorias' | 'productos'>,
  ctx: z.RefinementCtx,
): void {
  const idsCategorias = new Set(catalogo.categorias.map((c) => c.id));
  if (idsCategorias.size !== catalogo.categorias.length) {
    ctx.addIssue({ code: 'custom', message: 'Hay categorías con el mismo id', path: ['categorias'] });
  }
  const idsProductos = new Set<string>();
  catalogo.productos.forEach((producto, indice) => {
    if (idsProductos.has(producto.id)) {
      ctx.addIssue({
        code: 'custom',
        message: `Producto repetido: ${producto.id}`,
        path: ['productos', indice],
      });
    }
    idsProductos.add(producto.id);
    if (!idsCategorias.has(producto.categoria)) {
      ctx.addIssue({
        code: 'custom',
        message: `La categoría ${producto.categoria} no existe`,
        path: ['productos', indice, 'categoria'],
      });
    }
  });
}

/** Archivo de catálogo (semilla `datos/catalogo-lamadrid.json`). */
export const esquemaArchivoCatalogo = z.object(camposCatalogo).superRefine(revisarCatalogo);

export type ArchivoCatalogo = z.infer<typeof esquemaArchivoCatalogo>;
