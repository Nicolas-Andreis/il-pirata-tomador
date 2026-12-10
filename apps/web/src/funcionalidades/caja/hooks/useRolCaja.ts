import { rolDeCaja } from '@pirata/dominio';

import { usePuesto } from '../../../datos/index.js';

import type { RolCaja } from '@pirata/dominio';

/** Si esta PC hace la caja global, pasa su caja a la global o hace la suya (según el archivo de precios). */
export function useRolCaja(): RolCaja {
  const { puesto, puestos } = usePuesto();
  return rolDeCaja(puestos, puesto?.codigo ?? null);
}
