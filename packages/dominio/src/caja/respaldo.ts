import { z } from 'zod';

import { esquemaFechaHora } from '../comunes.js';
import { esquemaCodigoPuesto, esquemaPedido } from '../pedidos/pedido.js';

import { esquemaMovimiento } from './movimiento.js';
import { esquemaTurno } from './turno.js';

import type { Pedido } from '../pedidos/pedido.js';
import type { Movimiento } from './movimiento.js';
import type { Turno } from './turno.js';

/** Versión del archivo de respaldo: si cambia el formato, se sube y se sabe leer las anteriores. */
export const VERSION_RESPALDO = 1;

/**
 * Archivo de respaldo que se descarga al cerrar la caja: el turno cerrado con sus pedidos
 * y movimientos. Queda en la PC (nunca sale a internet) y se puede volver a importar.
 */
export const esquemaRespaldo = z.strictObject({
  app: z.literal('il-pirata-tomador'),
  version: z.literal(VERSION_RESPALDO),
  puesto: esquemaCodigoPuesto,
  creadoEn: esquemaFechaHora,
  turno: esquemaTurno.refine((turno) => turno.estado === 'cerrado', 'El respaldo es de un turno cerrado'),
  pedidos: z.array(esquemaPedido),
  movimientos: z.array(esquemaMovimiento),
});

export type Respaldo = z.infer<typeof esquemaRespaldo>;

export class RespaldoInvalidoError extends Error {
  override readonly name = 'RespaldoInvalidoError';

  constructor() {
    super('El archivo no es un respaldo de esta app o está dañado');
  }
}

export function armarRespaldo(datos: {
  puesto: string;
  turno: Turno;
  pedidos: readonly Pedido[];
  movimientos: readonly Movimiento[];
  ahora: Date;
}): Respaldo {
  return esquemaRespaldo.parse({
    app: 'il-pirata-tomador',
    version: VERSION_RESPALDO,
    puesto: datos.puesto,
    creadoEn: datos.ahora.toISOString(),
    turno: datos.turno,
    pedidos: datos.pedidos.filter((pedido) => pedido.turnoId === datos.turno.id),
    movimientos: datos.movimientos.filter((movimiento) => movimiento.turnoId === datos.turno.id),
  });
}

/** `respaldo-M1-2026-12-09-noche.json` */
export function nombreRespaldo(respaldo: Respaldo): string {
  return `respaldo-${respaldo.puesto}-${respaldo.turno.fecha}-${respaldo.turno.nombre}.json`;
}

/** Lee el texto de un archivo de respaldo. Todo lo de adentro se valida antes de guardarlo. */
export function leerRespaldo(texto: string): Respaldo {
  try {
    const leido = esquemaRespaldo.safeParse(JSON.parse(texto));
    if (leido.success) return leido.data;
  } catch {
    // JSON roto: mismo error que un archivo que no es respaldo.
  }
  throw new RespaldoInvalidoError();
}
