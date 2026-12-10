import { z } from 'zod';

import { esquemaPresentacion } from '../catalogo/producto.js';
import { esquemaId, textoObligatorio } from '../comunes.js';

/**
 * Promo "llevando X → regalo Y" (Ajustes → Promociones). Inactivas por defecto.
 * Con `repetir` se da un regalo cada `cantidad` productos; sin él, uno por pedido.
 */
export const esquemaPromo = z.strictObject({
  id: esquemaId,
  nombre: textoObligatorio('Falta el nombre de la promo'),
  condicion: z.strictObject({
    categoriaId: esquemaId,
    presentacion: z.union([esquemaPresentacion, z.literal('cualquiera')]),
    cantidad: z.int().positive('La cantidad tiene que ser al menos 1'),
  }),
  regalo: z.strictObject({
    productoId: esquemaId,
    presentacion: esquemaPresentacion.optional(),
    cantidad: z.int().positive('La cantidad tiene que ser al menos 1'),
  }),
  repetir: z.boolean(),
  activo: z.boolean(),
});

export type Promo = z.infer<typeof esquemaPromo>;
