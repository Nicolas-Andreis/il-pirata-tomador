import { z } from 'zod';

import { esquemaId, textoObligatorio } from '../comunes.js';
import { esquemaMontoPositivo } from '../plata/pesos.js';

/** Un porcentaje de descuento: entero entre 1 y 100. */
export const esquemaPorcentaje = z
  .int('El porcentaje tiene que ser un número entero')
  .min(1, 'El porcentaje tiene que ser al menos 1')
  .max(100, 'El porcentaje no puede pasar de 100');

/** Categorías sobre las que se aplica un descuento. Vacío = todo el pedido (nunca el envío). */
export const esquemaAlcance = z.array(esquemaId);

const camposDescontados = {
  alcance: esquemaAlcance,
  nombre: textoObligatorio('Falta el nombre del descuento'),
  /** Regla de Ajustes → Descuentos de la que salió. Sin regla = descuento manual. */
  reglaId: esquemaId.optional(),
};

/**
 * Descuento aplicado a un pedido: copia **congelada** de la regla (si la regla cambia después,
 * el pedido no cambia). Uno solo por pedido.
 */
export const esquemaDescuentoPedido = z.discriminatedUnion('tipo', [
  z.strictObject({ tipo: z.literal('ninguno') }),
  z.strictObject({ tipo: z.literal('porcentaje'), valor: esquemaPorcentaje, ...camposDescontados }),
  z.strictObject({ tipo: z.literal('monto'), valor: esquemaMontoPositivo, ...camposDescontados }),
]);

export type DescuentoPedido = z.infer<typeof esquemaDescuentoPedido>;
