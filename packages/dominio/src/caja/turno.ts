import { z } from 'zod';

import { esquemaFecha, esquemaFechaHora, esquemaId, esquemaUuid } from '../comunes.js';
import { esquemaCodigoPuesto } from '../pedidos/pedido.js';
import { esquemaPesos, esquemaPrecio } from '../plata/pesos.js';

import { esquemaConteo } from './conteo.js';

export const NOMBRES_TURNO = ['mediodia', 'noche'] as const;
export const esquemaNombreTurno = z.enum(NOMBRES_TURNO);
export type NombreTurno = z.infer<typeof esquemaNombreTurno>;

const camposTurno = {
  id: esquemaUuid,
  nombre: esquemaNombreTurno,
  /** Fecha del turno (la noche que pasa de medianoche sigue siendo del día que abrió). */
  fecha: esquemaFecha,
  abiertoEn: esquemaFechaHora,
};

/**
 * Caja de otra PC copiada a mano en la caja global desde su reporte impreso:
 * lo esperado por medio de pago (cobrado ± movimientos). Puede ser negativo si hubo más egresos.
 */
export const esquemaCajaOtraPc = z.strictObject({
  puesto: esquemaCodigoPuesto,
  montos: z.record(esquemaId, esquemaPesos),
});
export type CajaOtraPc = z.infer<typeof esquemaCajaOtraPc>;

/**
 * Lo que se guarda al cerrar: lo contado a mano por medio, el detalle del conteo y, en la caja
 * global, las cajas copiadas de las otras PCs.
 */
export const esquemaCierreTurno = z.strictObject({
  reales: z.record(esquemaId, esquemaPrecio),
  conteos: z.record(esquemaId, esquemaConteo),
  otras: z.array(esquemaCajaOtraPc).default([]),
});

/** Turno de caja (Mediodía o Noche). Arranca en cero: no hay monto inicial. */
export const esquemaTurno = z.discriminatedUnion('estado', [
  z.strictObject({
    ...camposTurno,
    estado: z.literal('abierto'),
    /** Lo que se va contando antes de cerrar (queda guardado aunque se cambie de pantalla). */
    borrador: esquemaCierreTurno.optional(),
  }),
  z.strictObject({
    ...camposTurno,
    estado: z.literal('cerrado'),
    cerradoEn: esquemaFechaHora,
    cierre: esquemaCierreTurno,
  }),
]);

export type Turno = z.infer<typeof esquemaTurno>;
