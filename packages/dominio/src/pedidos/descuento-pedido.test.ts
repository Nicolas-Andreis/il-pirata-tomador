import { describe, expect, it } from 'vitest';

import { esquemaDescuentoPedido, esquemaPorcentaje } from './descuento-pedido.js';

describe('esquemaDescuentoPedido', () => {
  it('acepta sin descuento, porcentaje y monto', () => {
    expect(esquemaDescuentoPedido.safeParse({ tipo: 'ninguno' }).success).toBe(true);
    expect(
      esquemaDescuentoPedido.safeParse({
        tipo: 'porcentaje',
        valor: 25,
        alcance: ['pizzas'],
        nombre: 'Lunes y martes · pizzas',
        reglaId: 'lunes-martes-pizzas',
      }).success,
    ).toBe(true);
    expect(
      esquemaDescuentoPedido.safeParse({ tipo: 'monto', valor: 2000, alcance: [], nombre: 'Manual' }).success,
    ).toBe(true);
  });

  it('rechaza un tipo desconocido', () => {
    expect(esquemaDescuentoPedido.safeParse({ tipo: 'regalo' }).success).toBe(false);
  });
});

describe('esquemaPorcentaje', () => {
  it('acepta de 1 a 100 sin decimales', () => {
    expect(esquemaPorcentaje.safeParse(1).success).toBe(true);
    expect(esquemaPorcentaje.safeParse(100).success).toBe(true);
    expect(esquemaPorcentaje.safeParse(0).success).toBe(false);
    expect(esquemaPorcentaje.safeParse(101).success).toBe(false);
    expect(esquemaPorcentaje.safeParse(12.5).success).toBe(false);
  });
});
