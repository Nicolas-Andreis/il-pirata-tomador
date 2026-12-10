import { describe, expect, it, vi } from 'vitest';

import {
  baseDePrueba,
  movimientoDePrueba,
  pedidoDePrueba,
  turnoCerrado,
  turnoDePrueba,
} from '../pruebas/ejemplos.js';

import {
  abrirTurno,
  borrarTodo,
  borrarTurnosVencidos,
  DatoGuardadoInvalidoError,
  guardarPuesto,
  guardarMovimiento,
  guardarPedido,
  guardarPedidoNuevo,
  guardarTurno,
  leerPuesto,
  listarTurnos,
  movimientosDelTurno,
  pedidosDelTurno,
  protegerAlmacenamiento,
  turnoAbierto,
} from './index.js';

describe('turnos', () => {
  it('guarda, lista del más nuevo al más viejo y encuentra el abierto', async () => {
    const base = baseDePrueba();
    expect(await turnoAbierto(base)).toBeNull();
    const viejo = turnoCerrado('2026-12-08T23:50:00-03:00');
    const actual = turnoDePrueba({ abiertoEn: '2026-12-09T19:00:00-03:00' });
    await guardarTurno(base, { ...viejo, abiertoEn: '2026-12-08T19:00:00-03:00' });
    await guardarTurno(base, actual);
    expect((await listarTurnos(base)).map((turno) => turno.id)).toEqual([actual.id, viejo.id]);
    expect(await turnoAbierto(base)).toEqual(actual);
  });
});

describe('pedidos y movimientos', () => {
  it('guarda y lee los del turno, ordenados', async () => {
    const base = baseDePrueba();
    const turno = turnoDePrueba();
    const segundo = pedidoDePrueba(turno.id, 2);
    const primero = pedidoDePrueba(turno.id, 1);
    await guardarPedido(base, segundo);
    await guardarPedido(base, primero);
    await guardarPedido(base, pedidoDePrueba(turnoDePrueba().id, 1));
    expect((await pedidosDelTurno(base, turno.id)).map((pedido) => pedido.numero)).toEqual([1, 2]);

    const movimiento = movimientoDePrueba(turno.id);
    await guardarMovimiento(base, movimiento);
    expect(await movimientosDelTurno(base, turno.id)).toEqual([movimiento]);
  });

  it('no deja repetir el número en el mismo turno', async () => {
    const base = baseDePrueba();
    const turno = turnoDePrueba();
    await guardarPedido(base, pedidoDePrueba(turno.id, 1));
    await expect(guardarPedido(base, pedidoDePrueba(turno.id, 1))).rejects.toThrow();
  });

  it('no guarda un pedido que no cumple las reglas', async () => {
    const base = baseDePrueba();
    const roto = { ...pedidoDePrueba(turnoDePrueba().id, 1), cliente: {} };
    await expect(guardarPedido(base, roto)).rejects.toBeInstanceOf(DatoGuardadoInvalidoError);
  });

  it('si un dato guardado se rompió, avisa en vez de mostrarlo', async () => {
    const base = baseDePrueba();
    const turno = turnoDePrueba();
    await base.pedidos.put({ id: 'roto', turnoId: turno.id, numero: 1 });
    await expect(pedidosDelTurno(base, turno.id)).rejects.toThrow('Hay un dato guardado que no se puede leer (pedido).');
  });
});

describe('borrado', () => {
  const AHORA = new Date('2026-12-09T23:00:00-03:00');

  it('borra solos los turnos de más de 7 días con sus pedidos y movimientos', async () => {
    const base = baseDePrueba();
    const viejo = turnoCerrado('2026-12-01T23:30:00-03:00');
    const reciente = turnoCerrado('2026-12-08T23:30:00-03:00');
    for (const turno of [viejo, reciente]) {
      await guardarTurno(base, turno);
      await guardarPedido(base, pedidoDePrueba(turno.id, 1));
      await guardarMovimiento(base, movimientoDePrueba(turno.id));
    }
    expect(await borrarTurnosVencidos(base, AHORA)).toBe(1);
    expect((await listarTurnos(base)).map((turno) => turno.id)).toEqual([reciente.id]);
    expect(await pedidosDelTurno(base, viejo.id)).toEqual([]);
    expect(await movimientosDelTurno(base, viejo.id)).toEqual([]);
    expect(await pedidosDelTurno(base, reciente.id)).toHaveLength(1);
  });

  it('si no hay nada vencido no toca nada', async () => {
    const base = baseDePrueba();
    await guardarTurno(base, turnoDePrueba());
    expect(await borrarTurnosVencidos(base, AHORA)).toBe(0);
    expect(await listarTurnos(base)).toHaveLength(1);
  });

  it('"Borrar datos de esta PC" deja todo vacío', async () => {
    const base = baseDePrueba();
    const turno = turnoDePrueba();
    await guardarTurno(base, turno);
    await guardarPedido(base, pedidoDePrueba(turno.id, 1));
    await base.config.put({ clave: 'letra', valor: 'A' });
    await borrarTodo(base);
    expect(await listarTurnos(base)).toEqual([]);
    expect(await pedidosDelTurno(base, turno.id)).toEqual([]);
    expect(await base.config.count()).toBe(0);
  });
});

describe('protegerAlmacenamiento', () => {
  const almacen = (persisted: boolean, persist: boolean) => {
    const pedir = vi.fn(() => Promise.resolve(persist));
    return { persisted: () => Promise.resolve(persisted), persist: pedir, pedir };
  };

  it('si ya estaba protegido no vuelve a pedir', async () => {
    const yaProtegido = almacen(true, false);
    expect(await protegerAlmacenamiento(yaProtegido)).toBe('protegido');
    expect(yaProtegido.pedir).not.toHaveBeenCalled();
  });

  it('lo pide y devuelve lo que contestó Chrome', async () => {
    expect(await protegerAlmacenamiento(almacen(false, true))).toBe('protegido');
    expect(await protegerAlmacenamiento(almacen(false, false))).toBe('sin_proteger');
  });

  it('en un navegador sin esta función lo dice', async () => {
    expect(await protegerAlmacenamiento({})).toBe('no_disponible');
  });
});

describe('puesto de la PC', () => {
  it('guarda y lee el código; sin elegir es null', async () => {
    const base = baseDePrueba();
    expect(await leerPuesto(base)).toBeNull();
    await guardarPuesto(base, 'PY');
    expect(await leerPuesto(base)).toBe('PY');
  });

  it('no acepta un código inválido', async () => {
    const base = baseDePrueba();
    await expect(guardarPuesto(base, 'm1')).rejects.toThrow();
    await base.config.put({ clave: 'puesto', valor: 'Mostrador 1' });
    expect(await leerPuesto(base)).toBeNull();
  });
});

describe('abrir turno y pedidos nuevos', () => {
  it('abre un turno solo si no hay otro abierto', async () => {
    const base = baseDePrueba();
    const primero = await abrirTurno(base, 'noche', new Date('2026-12-09T19:00:00-03:00'));
    const segundo = await abrirTurno(base, 'mediodia', new Date('2026-12-09T20:00:00-03:00'));
    expect(segundo).toEqual(primero);
    expect(await listarTurnos(base)).toHaveLength(1);
  });

  it('numera desde 1 dentro de cada turno', async () => {
    const base = baseDePrueba();
    const turno = turnoDePrueba();
    const otro = turnoDePrueba();
    await guardarPedido(base, pedidoDePrueba(otro.id, 7));
    const armar = (turnoId: string) => (numero: number) => pedidoDePrueba(turnoId, numero);
    expect((await guardarPedidoNuevo(base, turno.id, armar(turno.id))).numero).toBe(1);
    expect((await guardarPedidoNuevo(base, turno.id, armar(turno.id))).numero).toBe(2);
    expect((await guardarPedidoNuevo(base, otro.id, armar(otro.id))).numero).toBe(8);
  });
});
