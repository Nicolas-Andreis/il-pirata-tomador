import { describe, expect, it } from 'vitest';

import { item } from '../pruebas/ejemplos.js';

import { descuentoAutomatico, descuentosQueAplican, diaDeLaSemana } from './aplicar-descuento.js';
import { esquemaReglaDescuento } from './descuento.js';

const LUNES = 1;
const MIERCOLES = 3;

const lunesYMartes = esquemaReglaDescuento.parse({
  id: 'lunes-martes-pizzas',
  nombre: 'Lunes y martes · pizzas',
  tipo: 'porcentaje',
  valor: 25,
  alcance: ['pizzas'],
  dias: [1, 2],
  automatico: true,
  activo: true,
});
const empleados = esquemaReglaDescuento.parse({
  ...lunesYMartes,
  id: 'empleados',
  nombre: 'Empleados',
  alcance: [],
  dias: [],
  automatico: false,
});

describe('diaDeLaSemana', () => {
  it('usa la hora del local: el martes 00:30 en Argentina sigue siendo martes aunque en UTC sea otra hora', () => {
    expect(diaDeLaSemana(new Date('2026-12-08T00:30:00-03:00'))).toBe(2);
    // Lunes 23:30 en Argentina = martes 02:30 en UTC: tiene que dar lunes.
    expect(diaDeLaSemana(new Date('2026-12-08T02:30:00Z'))).toBe(1);
    expect(diaDeLaSemana(new Date('2026-12-06T12:00:00-03:00'))).toBe(0);
  });
});

describe('descuentosQueAplican', () => {
  it('trae las reglas activas del día y las de todos los días', () => {
    expect(descuentosQueAplican([lunesYMartes, empleados], LUNES)).toEqual([lunesYMartes, empleados]);
    expect(descuentosQueAplican([lunesYMartes, empleados], MIERCOLES)).toEqual([empleados]);
  });

  it('no trae las inactivas', () => {
    expect(descuentosQueAplican([{ ...lunesYMartes, activo: false }], LUNES)).toEqual([]);
  });
});

describe('descuentoAutomatico', () => {
  const items = [item()];

  it('el lunes pone solo el 25 % en pizzas, como copia congelada de la regla', () => {
    expect(descuentoAutomatico([lunesYMartes, empleados], items, LUNES)).toEqual({
      tipo: 'porcentaje',
      valor: 25,
      alcance: ['pizzas'],
      nombre: 'Lunes y martes · pizzas',
      reglaId: 'lunes-martes-pizzas',
    });
  });

  it('el miércoles no pone nada (Empleados es manual)', () => {
    expect(descuentoAutomatico([lunesYMartes, empleados], items, MIERCOLES)).toEqual({ tipo: 'ninguno' });
  });

  it('si aplican varios, elige el que más descuenta', () => {
    const fijo = esquemaReglaDescuento.parse({
      ...lunesYMartes,
      id: 'fijo',
      tipo: 'monto',
      valor: 9000,
      alcance: [],
    });
    expect(descuentoAutomatico([lunesYMartes, fijo], items, LUNES)).toMatchObject({ reglaId: 'fijo' });
    expect(descuentoAutomatico([fijo, lunesYMartes], [item({ precioUnitario: 13200 })], LUNES)).toMatchObject(
      {
        reglaId: 'fijo',
      },
    );
  });

  it('si la regla no alcanza a ningún ítem, no la pone', () => {
    const empanadas = [
      item({ categoriaId: 'empanadas-clasicas', presentacion: undefined, precioUnitario: 3100 }),
    ];
    expect(descuentoAutomatico([lunesYMartes], empanadas, LUNES)).toEqual({ tipo: 'ninguno' });
  });
});
