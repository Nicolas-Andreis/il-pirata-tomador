import { describe, expect, it } from 'vitest';

import { pedido } from '../pruebas/ejemplos.js';

import {
  avanzarEstado,
  cancelarPedido,
  faltaCobrar,
  filtrarPedidos,
  PedidoYaCanceladoError,
  separarPorEntrega,
  siguienteEstado,
} from './estados.js';

const AHORA = new Date('2026-12-09T21:30:00-03:00');
const delivery = (cambios: Parameters<typeof pedido>[0] = {}) =>
  pedido({ tipo: 'delivery', cliente: { direccion: 'Lamadrid 360', telefono: '291' }, envio: 0, ...cambios });

describe('estados', () => {
  it('mostrador: en cocina → listo → entregado', () => {
    let actual = pedido();
    const recorrido = [];
    while (siguienteEstado(actual) !== null) {
      actual = avanzarEstado(actual, AHORA);
      recorrido.push(actual.estado);
    }
    expect(recorrido).toEqual(['listo', 'entregado']);
    expect(actual.entregadoEn).toBe(AHORA.toISOString());
    expect(actual.historial.map((entrada) => entrada.texto)).toEqual(['Tomado', 'Listo', 'Entregado']);
    expect(avanzarEstado(actual, AHORA)).toBe(actual);
  });

  it('delivery suma "en camino"', () => {
    expect(siguienteEstado(delivery({ estado: 'listo' }))).toBe('en_camino');
    expect(siguienteEstado(delivery({ estado: 'en_camino' }))).toBe('entregado');
  });

  it('un cancelado no avanza', () => {
    expect(siguienteEstado(pedido({ cancelado: { en: AHORA.toISOString() } }))).toBeNull();
  });
});

describe('filtrarPedidos', () => {
  const pagado = pedido({ numero: 1, pagos: [{ medioId: 'efectivo', monto: 25200 }] });
  const sinPago = pedido({ numero: 2, creadoEn: '2026-12-09T21:10:00-03:00' });
  const entregado = pedido({
    numero: 3,
    estado: 'entregado',
    entregadoEn: '2026-12-09T21:20:00-03:00',
    creadoEn: '2026-12-09T21:15:00-03:00',
  });
  const cancelado = pedido({
    numero: 4,
    cancelado: { en: '2026-12-09T21:30:00-03:00' },
    creadoEn: '2026-12-09T21:20:00-03:00',
  });
  const otro = delivery({ numero: 5 });
  const todos = [pagado, sinPago, entregado, cancelado, otro];
  const numeros = (filtro: Parameters<typeof filtrarPedidos>[2]) =>
    filtrarPedidos(todos, 'mostrador', filtro).map((encontrado) => encontrado.numero);

  it('por pestaña, del más nuevo al más viejo', () => {
    expect(numeros('todos')).toEqual([4, 3, 2, 1]);
    expect(filtrarPedidos(todos, 'delivery', 'todos')).toEqual([otro]);
  });

  it('sin entregar y sin pago dejan afuera los cancelados', () => {
    expect(numeros('sin_entregar')).toEqual([2, 1]);
    expect(numeros('sin_pago')).toEqual([3, 2]);
    expect(faltaCobrar(cancelado)).toBe(false);
  });
});

describe('cancelarPedido', () => {
  it('queda con el motivo y en el historial; los pagos no se tocan', () => {
    const cobrado = pedido({ pagos: [{ medioId: 'efectivo', monto: 25200 }] });
    const cancelado = cancelarPedido(cobrado, '  Se arrepintió ', AHORA);
    expect(cancelado.cancelado).toEqual({ en: AHORA.toISOString(), motivo: 'Se arrepintió' });
    expect(cancelado.historial.at(-1)).toEqual({
      en: AHORA.toISOString(),
      texto: 'Cancelado: Se arrepintió',
    });
    expect(cancelado.pagos).toEqual(cobrado.pagos);
    expect(siguienteEstado(cancelado)).toBeNull();
    expect(faltaCobrar(cancelado)).toBe(false);
  });

  it('sin motivo; y no se cancela dos veces', () => {
    const cancelado = cancelarPedido(pedido(), '   ', AHORA);
    expect(cancelado.cancelado).toEqual({ en: AHORA.toISOString() });
    expect(cancelado.historial.at(-1)?.texto).toBe('Cancelado');
    expect(() => cancelarPedido(cancelado, '', AHORA)).toThrow(PedidoYaCanceladoError);
  });
});

describe('separarPorEntrega', () => {
  it('en curso, entregados y cancelados, cada uno en su orden', () => {
    const p1 = pedido({ numero: 1 });
    const p2 = pedido({ numero: 2, estado: 'entregado', entregadoEn: '2026-12-09T21:20:00-03:00' });
    const p3 = pedido({ numero: 3, cancelado: { en: '2026-12-09T21:10:00-03:00' } });
    const p4 = pedido({ numero: 4, estado: 'listo' });
    const partes = separarPorEntrega([p4, p3, p2, p1]);
    expect(partes.enCurso.map((p) => p.numero)).toEqual([4, 1]);
    expect(partes.entregados.map((p) => p.numero)).toEqual([2]);
    expect(partes.cancelados.map((p) => p.numero)).toEqual([3]);
  });
});
