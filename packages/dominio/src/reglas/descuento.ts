import { z } from 'zod';

import { esquemaId, textoObligatorio } from '../comunes.js';
import { esquemaAlcance, esquemaPorcentaje } from '../pedidos/descuento-pedido.js';
import { esquemaMontoPositivo } from '../plata/pesos.js';

/** Día de la semana como en `Date.getDay()`: 0 = domingo … 6 = sábado. */
export const esquemaDiaSemana = z.int().min(0).max(6);
export type DiaSemana = z.infer<typeof esquemaDiaSemana>;

const camposRegla = {
  id: esquemaId,
  nombre: textoObligatorio('Falta el nombre del descuento'),
  alcance: esquemaAlcance,
  /** Días en que aplica. Vacío = todos los días. */
  dias: z.array(esquemaDiaSemana).refine((dias) => new Set(dias).size === dias.length, {
    error: 'Hay días repetidos',
  }),
  /** Se pone solo en los pedidos nuevos (se puede sacar a mano). */
  automatico: z.boolean(),
  activo: z.boolean(),
};

/** Regla de Ajustes → Descuentos (ej. "Lunes y martes · pizzas 25 %"). */
export const esquemaReglaDescuento = z.discriminatedUnion('tipo', [
  z.strictObject({ tipo: z.literal('porcentaje'), valor: esquemaPorcentaje, ...camposRegla }),
  z.strictObject({ tipo: z.literal('monto'), valor: esquemaMontoPositivo, ...camposRegla }),
]);

export type ReglaDescuento = z.infer<typeof esquemaReglaDescuento>;
