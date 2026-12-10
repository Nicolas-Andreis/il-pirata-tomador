import { z } from 'zod';

import { esquemaId, textoObligatorio } from '../comunes.js';

/** Cómo se cuenta un medio al hacer la caja: billetes (efectivo), cupones (posnet) o no se cuenta. */
export const TIPOS_CONTEO = ['billetes', 'tickets'] as const;
export const esquemaTipoConteo = z.enum(TIPOS_CONTEO).nullable();
export type TipoConteo = z.infer<typeof esquemaTipoConteo>;

/**
 * Medio de pago (Ajustes → Medios de pago). Se desactiva, nunca se borra.
 * El consumo interno (Tuna/Pedro, Empleados) solo se informa en la caja: no se cuenta.
 */
export const esquemaMedioPago = z
  .strictObject({
    id: esquemaId,
    nombre: textoObligatorio('Falta el nombre del medio de pago'),
    cuentaComoEfectivo: z.boolean(),
    consumoInterno: z.boolean(),
    conteo: esquemaTipoConteo,
    activo: z.boolean(),
    orden: z.int().nonnegative(),
  })
  .refine((medio) => !medio.consumoInterno || medio.conteo === null, {
    error: 'El consumo interno no se cuenta en la caja',
    path: ['conteo'],
  })
  .refine((medio) => !medio.consumoInterno || !medio.cuentaComoEfectivo, {
    error: 'El consumo interno no cuenta como efectivo',
    path: ['cuentaComoEfectivo'],
  });

export type MedioPago = z.infer<typeof esquemaMedioPago>;
export type EntradaMedioPago = z.input<typeof esquemaMedioPago>;
