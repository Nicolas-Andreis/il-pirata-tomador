import { z } from 'zod';

import { esquemaMontoPositivo, esquemaPrecio } from '../plata/pesos.js';

/** Denominaciones de billetes que se cuentan en la caja (configurables si sale un billete nuevo). */
export const DENOMINACIONES_POR_DEFECTO = [20000, 10000, 2000, 1000, 500, 200, 100, 50, 20, 10] as const;

/** Clave de denominación tal como se guarda en JSON: `"20000"`. */
const esquemaDenominacion = z.string().regex(/^[1-9]\d*$/, 'La denominación no es válida');

/**
 * Conteo de un medio al hacer la caja: cantidad de billetes por denominación + monedas/otros
 * (efectivo) y el monto de cada cupón (posnet). Se guarda con el cierre del turno.
 */
export const esquemaConteo = z.strictObject({
  billetes: z.record(
    esquemaDenominacion,
    z.int().nonnegative('La cantidad de billetes no puede ser negativa'),
  ),
  otros: esquemaPrecio,
  tickets: z.array(esquemaMontoPositivo),
});

export type Conteo = z.infer<typeof esquemaConteo>;
