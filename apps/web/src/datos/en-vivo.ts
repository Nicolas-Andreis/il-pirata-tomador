import { liveQuery } from 'dexie';
import { useEffect, useState } from 'react';

import { useBase } from './contexto.js';
import { listarTurnos, movimientosDelTurno, pedidosDelTurno, todosLosMovimientos, todosLosPedidos } from './registros.js';

import type { BasePirata } from './base.js';
import type { Movimiento, Pedido, Turno } from '@pirata/dominio';

/**
 * Una lectura de la PC que se actualiza sola cuando se guarda algo (un pedido, un cobro, un movimiento).
 * `clave` identifica la lectura: si cambia, se vuelve a leer. `null` mientras se lee; con clave `null`, `vacio`.
 */
function useEnVivo<T>(clave: string | null, leer: (base: BasePirata) => Promise<T>, vacio: T): T | null {
  const base = useBase();
  const [leido, setLeido] = useState<{ clave: string; valor: T } | null>(null);
  useEffect(() => {
    if (clave === null) return;
    const suscripcion = liveQuery(() => leer(base)).subscribe({
      next: (valor) => {
        setLeido({ clave, valor });
      },
      error: () => {
        setLeido({ clave, valor: vacio });
      },
    });
    return () => {
      suscripcion.unsubscribe();
    };
    // `leer` y `vacio` dependen solo de la clave.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base, clave]);
  if (clave === null) return vacio;
  return leido?.clave === clave ? leido.valor : null;
}

const SIN_PEDIDOS: Pedido[] = [];
const SIN_MOVIMIENTOS: Movimiento[] = [];

/** Pedidos del turno, al día. `null` mientras se leen. */
export function usePedidosDelTurno(turnoId: string | null): Pedido[] | null {
  return useEnVivo(turnoId, (base) => pedidosDelTurno(base, turnoId ?? ''), SIN_PEDIDOS);
}

/** Movimientos de caja del turno, al día. */
export function useMovimientosDelTurno(turnoId: string | null): Movimiento[] | null {
  return useEnVivo(turnoId, (base) => movimientosDelTurno(base, turnoId ?? ''), SIN_MOVIMIENTOS);
}

export interface TodoLoGuardado {
  turnos: Turno[];
  pedidos: Pedido[];
  movimientos: Movimiento[];
}

/** Turnos (del más nuevo al más viejo), pedidos y movimientos de la PC, para los turnos anteriores. */
export function useTodoLoGuardado(): TodoLoGuardado | null {
  return useEnVivo(
    'todo',
    async (base) => ({
      turnos: await listarTurnos(base),
      pedidos: await todosLosPedidos(base),
      movimientos: await todosLosMovimientos(base),
    }),
    { turnos: [], pedidos: [], movimientos: [] },
  );
}
