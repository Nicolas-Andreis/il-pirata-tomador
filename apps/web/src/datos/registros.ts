import { esquemaMovimiento, esquemaPedido, esquemaTurno, nuevoTurno, siguienteNumero } from '@pirata/dominio';

import { validar } from './validar.js';

import type { BasePirata } from './base.js';
import type { Movimiento, NombreTurno, Pedido, Turno, Respaldo } from '@pirata/dominio';


// Todo se valida al guardar y al leer: lo que entra y sale del disco siempre cumple el esquema del dominio.

export async function guardarTurno(base: BasePirata, turno: Turno): Promise<void> {
  await base.turnos.put(validar(esquemaTurno, turno, 'turno'));
}

export async function listarTurnos(base: BasePirata): Promise<Turno[]> {
  const guardados = await base.turnos.orderBy('abiertoEn').reverse().toArray();
  return guardados.map((guardado) => validar(esquemaTurno, guardado, 'turno'));
}

/** El turno abierto de esta PC, o `null` si no hay ninguno. */
export async function turnoAbierto(base: BasePirata): Promise<Turno | null> {
  const guardado = await base.turnos.where('estado').equals('abierto').first();
  return guardado === undefined ? null : validar(esquemaTurno, guardado, 'turno');
}

export async function guardarPedido(base: BasePirata, pedido: Pedido): Promise<void> {
  await base.pedidos.put(validar(esquemaPedido, pedido, 'pedido'));
}

/** El pedido como está guardado ahora, o `null` si no existe. */
export async function leerPedido(base: BasePirata, id: string): Promise<Pedido | null> {
  const guardado = await base.pedidos.get(id);
  return guardado === undefined ? null : validar(esquemaPedido, guardado, 'pedido');
}

export async function pedidosDelTurno(base: BasePirata, turnoId: string): Promise<Pedido[]> {
  const guardados = await base.pedidos.where('turnoId').equals(turnoId).sortBy('numero');
  return guardados.map((guardado) => validar(esquemaPedido, guardado, 'pedido'));
}

export async function guardarMovimiento(base: BasePirata, movimiento: Movimiento): Promise<void> {
  await base.movimientos.put(validar(esquemaMovimiento, movimiento, 'movimiento'));
}

export async function movimientosDelTurno(base: BasePirata, turnoId: string): Promise<Movimiento[]> {
  const guardados = await base.movimientos.where('turnoId').equals(turnoId).sortBy('creadoEn');
  return guardados.map((guardado) => validar(esquemaMovimiento, guardado, 'movimiento'));
}

/** Abre un turno si no hay uno abierto; si ya hay, devuelve ese (nunca dos abiertos). */
export async function abrirTurno(base: BasePirata, nombre: NombreTurno, ahora: Date): Promise<Turno> {
  return base.transaction('rw', base.turnos, async () => {
    const abierto = await turnoAbierto(base);
    if (abierto !== null) return abierto;
    const turno = nuevoTurno(crypto.randomUUID(), nombre, ahora);
    await guardarTurno(base, turno);
    return turno;
  });
}

/** Guarda un pedido nuevo con el próximo número del turno (lectura y escritura juntas, sin repetir número). */
export async function guardarPedidoNuevo(
  base: BasePirata,
  turnoId: string,
  armar: (numero: number) => Pedido,
): Promise<Pedido> {
  return base.transaction('rw', base.pedidos, async () => {
    const delTurno = await pedidosDelTurno(base, turnoId);
    const pedido = armar(siguienteNumero(delTurno.map((anterior) => anterior.numero)));
    await base.pedidos.add(validar(esquemaPedido, pedido, 'pedido'));
    return pedido;
  });
}

/** Todos los pedidos guardados en la PC (como mucho, los de los últimos 7 días). */
export async function todosLosPedidos(base: BasePirata): Promise<Pedido[]> {
  const guardados = await base.pedidos.toArray();
  return guardados.map((guardado) => validar(esquemaPedido, guardado, 'pedido'));
}

export async function todosLosMovimientos(base: BasePirata): Promise<Movimiento[]> {
  const guardados = await base.movimientos.toArray();
  return guardados.map((guardado) => validar(esquemaMovimiento, guardado, 'movimiento'));
}

/** Vuelve a cargar un turno cerrado desde su respaldo. Si ya estaba en la PC, lo reemplaza. Todo junto o nada. */
export async function importarRespaldo(base: BasePirata, respaldo: Respaldo): Promise<void> {
  await base.transaction('rw', [base.turnos, base.pedidos, base.movimientos], async () => {
    await guardarTurno(base, respaldo.turno);
    await base.pedidos.bulkPut(respaldo.pedidos.map((pedido) => validar(esquemaPedido, pedido, 'pedido')));
    await base.movimientos.bulkPut(
      respaldo.movimientos.map((movimiento) => validar(esquemaMovimiento, movimiento, 'movimiento')),
    );
  });
}
