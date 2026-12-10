import { z } from 'zod';

import { esquemaPresentacion } from '../catalogo/producto.js';
import { esquemaId, textoObligatorio } from '../comunes.js';
import { esquemaPrecio } from '../plata/pesos.js';

const esquemaAdicional = z.strictObject({
  productoId: esquemaId,
  nombre: textoObligatorio('Falta el nombre del adicional'),
  precio: esquemaPrecio,
});

/**
 * Renglón de un pedido. Nombre y precio se **congelan** al cargarlo: si después
 * cambia el catálogo, el pedido ya tomado no cambia.
 */
export const esquemaItem = z
  .strictObject({
    /** Identifica el renglón dentro del pedido (para editar y comparar con cocina). */
    uid: esquemaId,
    productoId: esquemaId,
    nombre: textoObligatorio('Falta el nombre del producto'),
    categoriaId: esquemaId,
    presentacion: esquemaPresentacion.optional(),
    variante: textoObligatorio('La variante no puede estar vacía').optional(),
    precioUnitario: esquemaPrecio,
    cantidad: z.int().positive('La cantidad tiene que ser al menos 1'),
    adicionales: z.array(esquemaAdicional),
    vaACocina: z.boolean(),
    /** Aclaración para cocina de este renglón: "adicional jamón", "sin aceitunas". Sale en el ticket. */
    nota: z.string().trim().min(1).optional(),
    /** Si es el regalo de una promo: va a $ 0 y no cuenta para la condición de la promo. */
    regalo: z
      .strictObject({ promoId: esquemaId, promoNombre: textoObligatorio('Falta la promo') })
      .optional(),
  })
  .refine((item) => item.regalo === undefined || item.precioUnitario === 0, {
    error: 'Un regalo vale $ 0',
    path: ['precioUnitario'],
  });

export type Item = z.infer<typeof esquemaItem>;
export type EntradaItem = z.input<typeof esquemaItem>;
