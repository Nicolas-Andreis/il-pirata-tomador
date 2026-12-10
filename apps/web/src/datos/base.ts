import { Dexie } from 'dexie';

import type { EntityTable } from 'dexie';

/** Un registro tal como está en disco: se valida con Zod cada vez que se lee (ver `validar.ts`). */
export type Guardado = Record<string, unknown> & { id: string };

/** Un valor de configuración de la PC (letra, últimos precios buenos…). */
export interface ValorConfig {
  clave: string;
  valor: unknown;
}

export const NOMBRE_BASE = 'il-pirata-pedidos';

/**
 * Base de datos de esta PC (IndexedDB, en el disco; nunca sale de la PC).
 * Cada cambio de formato es una versión nueva con su migración: nunca se edita una versión ya publicada.
 */
export class BasePirata extends Dexie {
  turnos!: EntityTable<Guardado, 'id'>;
  pedidos!: EntityTable<Guardado, 'id'>;
  movimientos!: EntityTable<Guardado, 'id'>;
  config!: EntityTable<ValorConfig, 'clave'>;

  constructor(nombre: string = NOMBRE_BASE) {
    super(nombre);
    this.version(1).stores({
      turnos: 'id, estado, abiertoEn',
      pedidos: 'id, turnoId, &[turnoId+numero]',
      movimientos: 'id, turnoId',
      config: 'clave',
    });
  }
}
