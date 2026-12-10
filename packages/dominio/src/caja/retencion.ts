import type { Turno } from './turno.js';

/** Días que un turno cerrado queda guardado en la PC (después queda solo su archivo de respaldo). */
export const DIAS_DE_RETENCION = 7;

const MS_POR_DIA = 24 * 60 * 60 * 1000;

/**
 * Turnos que ya se pueden borrar de la PC: cerrados hace más de `dias` días.
 * Un turno abierto nunca se borra, aunque sea viejo (todavía no tiene respaldo).
 */
export function turnosVencidos(
  turnos: readonly Turno[],
  ahora: Date,
  dias: number = DIAS_DE_RETENCION,
): Turno[] {
  const limite = ahora.getTime() - dias * MS_POR_DIA;
  return turnos.filter((turno) => turno.estado === 'cerrado' && new Date(turno.cerradoEn).getTime() < limite);
}
