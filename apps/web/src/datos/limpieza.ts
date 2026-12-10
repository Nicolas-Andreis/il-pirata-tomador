import { turnosVencidos } from '@pirata/dominio';

import { listarTurnos } from './registros.js';

import type { BasePirata } from './base.js';

/**
 * Borra de la PC los turnos cerrados hace más de 7 días, con sus pedidos y movimientos
 * (ya tienen su archivo de respaldo). Todo junto o nada. Devuelve cuántos turnos borró.
 */
export async function borrarTurnosVencidos(base: BasePirata, ahora: Date): Promise<number> {
  const ids = turnosVencidos(await listarTurnos(base), ahora).map((turno) => turno.id);
  if (ids.length === 0) return 0;
  await base.transaction('rw', [base.turnos, base.pedidos, base.movimientos], async () => {
    await base.pedidos.where('turnoId').anyOf(ids).delete();
    await base.movimientos.where('turnoId').anyOf(ids).delete();
    await base.turnos.bulkDelete(ids);
  });
  return ids.length;
}

/** "Borrar datos de esta PC": deja la base vacía, como recién instalada. */
export async function borrarTodo(base: BasePirata): Promise<void> {
  await base.transaction('rw', [base.turnos, base.pedidos, base.movimientos, base.config], async () => {
    await Promise.all([base.turnos.clear(), base.pedidos.clear(), base.movimientos.clear(), base.config.clear()]);
  });
}
