import { describe, expect, it } from 'vitest';

import { hashDeSeccion, pedidoDeHash, seccionDeHash } from './navegacion.js';

describe('navegación', () => {
  it('lee la sección de la dirección', () => {
    expect(seccionDeHash('#/caja')).toBe('caja');
    expect(seccionDeHash('#ajustes')).toBe('ajustes');
  });

  it('cualquier otra cosa lleva a Pedidos', () => {
    expect(seccionDeHash('')).toBe('pedidos');
    expect(seccionDeHash('#/no-existe')).toBe('pedidos');
  });

  it('arma la dirección de una sección', () => {
    expect(hashDeSeccion('caja')).toBe('#/caja');
  });
});

describe('pedido abierto', () => {
  it('lee el pedido de la dirección', () => {
    expect(pedidoDeHash('#/pedidos/abc-1')).toBe('abc-1');
    expect(pedidoDeHash('#/pedidos/')).toBeNull();
    expect(pedidoDeHash('#/pedidos')).toBeNull();
    expect(seccionDeHash('#/pedidos/abc-1')).toBe('pedidos');
  });
});
