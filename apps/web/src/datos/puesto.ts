import { esquemaCodigoPuesto } from '@pirata/dominio';

import type { BasePirata } from './base.js';

const CLAVE_PUESTO = 'puesto';

/** Código del puesto de esta PC (M1, PY…), con el que se numeran sus pedidos. `null` si todavía no se eligió. */
export async function leerPuesto(base: BasePirata): Promise<string | null> {
  const guardado = await base.config.get(CLAVE_PUESTO);
  const resultado = esquemaCodigoPuesto.safeParse(guardado?.valor);
  return resultado.success ? resultado.data : null;
}

export async function guardarPuesto(base: BasePirata, codigo: string): Promise<void> {
  await base.config.put({ clave: CLAVE_PUESTO, valor: esquemaCodigoPuesto.parse(codigo) });
}
