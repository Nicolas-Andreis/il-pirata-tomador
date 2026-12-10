import { describe, expect, it } from 'vitest';

import { mensajesDeError } from '../pruebas/mensajes.js';

import { esquemaReglaDescuento } from './descuento.js';

const lunesYMartes = {
  id: 'lunes-martes-pizzas',
  nombre: 'Lunes y martes · pizzas',
  tipo: 'porcentaje',
  valor: 25,
  alcance: ['pizzas'],
  dias: [1, 2],
  automatico: true,
  activo: true,
};

describe('esquemaReglaDescuento', () => {
  it('acepta las reglas cargadas en los precios', () => {
    const empleados = {
      ...lunesYMartes,
      id: 'empleados',
      nombre: 'Empleados',
      alcance: [],
      dias: [],
      automatico: false,
    };
    expect(esquemaReglaDescuento.safeParse(lunesYMartes).success).toBe(true);
    expect(esquemaReglaDescuento.safeParse(empleados).success).toBe(true);
  });

  it('acepta un descuento fijo en pesos', () => {
    expect(esquemaReglaDescuento.safeParse({ ...lunesYMartes, tipo: 'monto', valor: 2000 }).success).toBe(
      true,
    );
  });

  it('rechaza días repetidos o fuera de 0 (domingo) a 6 (sábado)', () => {
    expect(mensajesDeError(esquemaReglaDescuento.safeParse({ ...lunesYMartes, dias: [1, 1] }))).toEqual([
      'Hay días repetidos',
    ]);
    expect(esquemaReglaDescuento.safeParse({ ...lunesYMartes, dias: [7] }).success).toBe(false);
  });
});
