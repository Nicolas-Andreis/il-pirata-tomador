import { ZONA_HORARIA_LOCAL } from '../reglas/aplicar-descuento.js';

import { esquemaTurno } from './turno.js';

import type { NombreTurno, Turno } from './turno.js';

/** Cómo se lee cada turno en pantalla y en los tickets. */
export const NOMBRE_VISIBLE_TURNO: Record<NombreTurno, string> = { mediodia: 'Mediodía', noche: 'Noche' };

/** Desde esta hora (del local) se sugiere el turno Noche. */
const HORA_TURNO_NOCHE = 17;

const hora = (fecha: Date) =>
  Number(
    new Intl.DateTimeFormat('en-US', {
      hour: 'numeric',
      hourCycle: 'h23',
      timeZone: ZONA_HORARIA_LOCAL,
    }).format(fecha),
  );

/** Fecha `AAAA-MM-DD` en hora del local, sin depender de la zona de la PC. */
export function fechaLocal(fecha: Date): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: ZONA_HORARIA_LOCAL }).format(fecha);
}

/** El turno que corresponde a esa hora: Mediodía antes de las 17, Noche después. */
export function turnoSugerido(ahora: Date): NombreTurno {
  return hora(ahora) >= HORA_TURNO_NOCHE ? 'noche' : 'mediodia';
}

/** Turno nuevo, abierto ahora. La fecha es la del día en que abre (aunque la noche pase de medianoche). */
export function nuevoTurno(id: string, nombre: NombreTurno, ahora: Date): Turno {
  return esquemaTurno.parse({
    id,
    nombre,
    fecha: fechaLocal(ahora),
    abiertoEn: ahora.toISOString(),
    estado: 'abierto',
  });
}
