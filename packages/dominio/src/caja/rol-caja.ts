import type { Puesto } from '../pedidos/pedido.js';

/**
 * Qué caja hace esta PC:
 * - `global`: suma lo copiado de las otras PCs y hace el único conteo (Mostrador 1).
 * - `parcial`: solo informa lo del sistema e imprime el reporte para pasar a la global.
 * - `propia`: ningún puesto hace la caja global; cada PC cuenta la suya.
 */
export type RolCaja =
  { tipo: 'global'; otros: readonly Puesto[] } | { tipo: 'parcial'; global: Puesto } | { tipo: 'propia' };

export function rolDeCaja(puestos: readonly Puesto[], codigo: string | null): RolCaja {
  const global = puestos.find((puesto) => puesto.cajaGlobal === true);
  if (global === undefined) return { tipo: 'propia' };
  if (global.codigo === codigo) {
    return { tipo: 'global', otros: puestos.filter((puesto) => puesto.codigo !== codigo) };
  }
  return { tipo: 'parcial', global };
}
