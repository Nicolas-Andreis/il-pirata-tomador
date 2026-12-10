import { z } from 'zod';

import { esquemaMedioPago } from '../caja/medio-pago.js';
import { esquemaPuesto } from '../pedidos/pedido.js';
import { esquemaReglaDescuento } from '../reglas/descuento.js';
import { esquemaPromo } from '../reglas/promo.js';

import { camposCatalogo, revisarCatalogo } from './archivo-catalogo.js';

/**
 * Archivo de precios publicado con la app (`config/precios.json`), que se edita desde la web de GitHub:
 * catálogo, envío, puestos, medios de pago, descuentos y promos. Si no pasa esta revisión, la app sigue con el último bueno.
 */
export const esquemaArchivoPrecios = z
  .object({
    ...camposCatalogo,
    /** Puestos de trabajo (cada PC elige uno la primera vez). */
    puestos: z.array(esquemaPuesto).min(1, 'No hay puestos'),
    mediosPago: z.array(esquemaMedioPago).min(1, 'No hay medios de pago'),
    descuentos: z.array(esquemaReglaDescuento),
    promos: z.array(esquemaPromo),
  })
  .superRefine((archivo, ctx) => {
    revisarCatalogo(archivo, ctx);
    const categorias = new Set(archivo.categorias.map((categoria) => categoria.id));
    const productos = new Set(archivo.productos.map((producto) => producto.id));

    const repetido = (ids: string[], donde: string, campo = 'id') => {
      const vistos = new Set<string>();
      ids.forEach((id, indice) => {
        if (vistos.has(id))
          ctx.addIssue({ code: 'custom', message: `Id repetido: ${id}`, path: [donde, indice, campo] });
        vistos.add(id);
      });
    };
    repetido(
      archivo.puestos.map((puesto) => puesto.codigo),
      'puestos',
      'codigo',
    );
    const globales = archivo.puestos.filter((puesto) => puesto.cajaGlobal === true);
    if (globales.length > 1) {
      ctx.addIssue({
        code: 'custom',
        message: 'Solo un puesto puede tener cajaGlobal',
        path: ['puestos'],
      });
    }
    repetido(
      archivo.mediosPago.map((medio) => medio.id),
      'mediosPago',
    );
    repetido(
      archivo.descuentos.map((descuento) => descuento.id),
      'descuentos',
    );
    repetido(
      archivo.promos.map((promo) => promo.id),
      'promos',
    );

    archivo.descuentos.forEach((descuento, indice) => {
      descuento.alcance.forEach((categoria, posicion) => {
        if (!categorias.has(categoria)) {
          ctx.addIssue({
            code: 'custom',
            message: `La categoría ${categoria} no existe`,
            path: ['descuentos', indice, 'alcance', posicion],
          });
        }
      });
    });
    archivo.promos.forEach((promo, indice) => {
      if (!categorias.has(promo.condicion.categoriaId)) {
        ctx.addIssue({
          code: 'custom',
          message: `La categoría ${promo.condicion.categoriaId} no existe`,
          path: ['promos', indice, 'condicion', 'categoriaId'],
        });
      }
      if (!productos.has(promo.regalo.productoId)) {
        ctx.addIssue({
          code: 'custom',
          message: `El producto ${promo.regalo.productoId} no existe`,
          path: ['promos', indice, 'regalo', 'productoId'],
        });
      }
    });
  });

export type ArchivoPrecios = z.infer<typeof esquemaArchivoPrecios>;

/** Primer problema del archivo en palabras, con dónde está (para encontrarlo al editar en GitHub). */
export function explicarError(error: z.ZodError): string {
  const problema = error.issues[0];
  if (problema === undefined) return 'El archivo no es válido';
  const donde = problema.path
    .map((parte) => (typeof parte === 'number' ? String(parte + 1) : String(parte)))
    .join(' › ');
  return donde === '' ? problema.message : `${donde}: ${problema.message}`;
}
