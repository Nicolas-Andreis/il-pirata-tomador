import { z } from 'zod';

import {
  esquemaFechaHora,
  esquemaId,
  esquemaTextoOpcional,
  esquemaUuid,
  textoObligatorio,
} from '../comunes.js';
import { esquemaMontoPositivo } from '../plata/pesos.js';

/** Ingreso o egreso de caja que no es un pedido (ej. "detergente cocina"). Se cancela, nunca se borra. */
export const esquemaMovimiento = z.strictObject({
  id: esquemaUuid,
  turnoId: esquemaUuid,
  tipo: z.enum(['ingreso', 'egreso']),
  monto: esquemaMontoPositivo,
  medioId: esquemaId,
  descripcion: textoObligatorio('Falta la descripción del movimiento'),
  creadoEn: esquemaFechaHora,
  cancelado: z.strictObject({ motivo: esquemaTextoOpcional, en: esquemaFechaHora }).optional(),
});

export type Movimiento = z.infer<typeof esquemaMovimiento>;

export class MovimientoYaCanceladoError extends Error {
  override readonly name = 'MovimientoYaCanceladoError';

  constructor() {
    super('El movimiento ya está cancelado');
  }
}

/** Cancela un movimiento con su motivo (opcional). Queda visible, tachado, y deja de sumar en la caja. */
export function cancelarMovimiento(movimiento: Movimiento, motivo: string, ahora: Date): Movimiento {
  if (movimiento.cancelado !== undefined) throw new MovimientoYaCanceladoError();
  const limpio = motivo.trim();
  return esquemaMovimiento.parse({
    ...movimiento,
    cancelado: { en: ahora.toISOString(), ...(limpio !== '' && { motivo: limpio }) },
  });
}
