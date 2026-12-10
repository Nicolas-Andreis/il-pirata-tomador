import { esquemaTurno } from './turno.js';

import type { Turno, esquemaCierreTurno } from './turno.js';
import type { z } from 'zod';

export type CierreTurno = z.infer<typeof esquemaCierreTurno>;

export const CIERRE_VACIO: CierreTurno = { reales: {}, conteos: {}, otras: [] };

export class TurnoYaCerradoError extends Error {
  override readonly name = 'TurnoYaCerradoError';

  constructor() {
    super('El turno ya está cerrado');
  }
}

/** Lo contado hasta ahora (real por medio y conteos), guardado en el turno abierto. */
export function guardarBorrador(turno: Turno, borrador: CierreTurno): Turno {
  if (turno.estado === 'cerrado') throw new TurnoYaCerradoError();
  return esquemaTurno.parse({ ...turno, borrador });
}

/** Cierra el turno con lo contado. Ya no se vuelve a abrir; sus pedidos quedan guardados. */
export function cerrarTurno(turno: Turno, ahora: Date): Turno {
  if (turno.estado === 'cerrado') throw new TurnoYaCerradoError();
  const { borrador, ...resto } = turno;
  return esquemaTurno.parse({
    ...resto,
    estado: 'cerrado',
    cerradoEn: ahora.toISOString(),
    cierre: borrador ?? CIERRE_VACIO,
  });
}

/** Lo contado de un turno: el borrador si está abierto, el cierre si ya se cerró. */
export function contadoDelTurno(turno: Turno): CierreTurno {
  return turno.estado === 'cerrado' ? turno.cierre : (turno.borrador ?? CIERRE_VACIO);
}
