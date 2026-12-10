import { describe, expect, it } from 'vitest';

import { item } from '../pruebas/ejemplos.js';

import { esquemaReglaDescuento } from './descuento.js';
import { descuentoElegido, eleccionDelPedido, NOMBRE_DESCUENTO_MANUAL } from './elegir-descuento.js';

const LUNES = 1;
const JUEVES = 4;
const empleados = esquemaReglaDescuento.parse({
  id: 'empleados',
  nombre: 'Empleados',
  tipo: 'porcentaje',
  valor: 25,
  alcance: [],
  dias: [],
  automatico: false,
  activo: true,
});
const lunesPizzas = esquemaReglaDescuento.parse({
  ...empleados,
  id: 'lunes-pizzas',
  nombre: 'Lunes y martes · pizzas',
  alcance: ['pizzas'],
  dias: [1, 2],
  automatico: true,
});
const reglas = [empleados, lunesPizzas];
const items = [item()];

describe('descuentoElegido', () => {
  it('automático: el de lunes y martes solo ese día', () => {
    expect(descuentoElegido({ tipo: 'automatico' }, reglas, items, LUNES)).toMatchObject({
      reglaId: 'lunes-pizzas',
    });
    expect(descuentoElegido({ tipo: 'automatico' }, reglas, items, JUEVES)).toEqual({ tipo: 'ninguno' });
  });

  it('ninguno saca el descuento', () => {
    expect(descuentoElegido({ tipo: 'ninguno' }, reglas, items, LUNES)).toEqual({ tipo: 'ninguno' });
  });

  it('una regla que vale hoy se copia; si no vale hoy, nada', () => {
    expect(descuentoElegido({ tipo: 'regla', reglaId: 'empleados' }, reglas, items, JUEVES)).toEqual({
      tipo: 'porcentaje',
      valor: 25,
      alcance: [],
      nombre: 'Empleados',
      reglaId: 'empleados',
    });
    expect(descuentoElegido({ tipo: 'regla', reglaId: 'lunes-pizzas' }, reglas, items, JUEVES)).toEqual({
      tipo: 'ninguno',
    });
  });

  it('a mano: % entero de 1 a 100 o $ entero positivo; lo demás no descuenta', () => {
    expect(descuentoElegido({ tipo: 'manual', modo: 'porcentaje', valor: 10 }, reglas, items, LUNES)).toEqual(
      {
        tipo: 'porcentaje',
        valor: 10,
        alcance: [],
        nombre: NOMBRE_DESCUENTO_MANUAL,
      },
    );
    expect(
      descuentoElegido({ tipo: 'manual', modo: 'monto', valor: 2000 }, reglas, items, LUNES),
    ).toMatchObject({
      tipo: 'monto',
      valor: 2000,
    });
    expect(descuentoElegido({ tipo: 'manual', modo: 'monto', valor: -5 }, reglas, items, LUNES)).toEqual({
      tipo: 'ninguno',
    });
    for (const valor of [null, 0, 101, 2.5]) {
      expect(descuentoElegido({ tipo: 'manual', modo: 'porcentaje', valor }, reglas, items, LUNES)).toEqual({
        tipo: 'ninguno',
      });
    }
  });
});

describe('eleccionDelPedido', () => {
  it('al editar, lo de una regla queda congelado y lo manual se puede seguir tocando', () => {
    const deRegla = {
      tipo: 'porcentaje',
      valor: 25,
      alcance: ['pizzas'],
      nombre: 'Lunes',
      reglaId: 'lunes',
    } as const;
    const congelado = descuentoElegido(eleccionDelPedido(deRegla as never), [], [], 4);
    expect(congelado).toEqual(deRegla);
    expect(eleccionDelPedido({ tipo: 'ninguno' })).toEqual({ tipo: 'ninguno' });
    expect(
      eleccionDelPedido({
        tipo: 'monto',
        valor: 1000 as never,
        alcance: [],
        nombre: NOMBRE_DESCUENTO_MANUAL,
      }),
    ).toEqual({ tipo: 'manual', modo: 'monto', valor: 1000 });
  });
});
