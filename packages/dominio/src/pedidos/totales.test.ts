import { describe, expect, it } from 'vitest';

import { pesos } from '../plata/pesos.js';
import { item, pedido, pedidoDelivery } from '../pruebas/ejemplos.js';

import { esquemaPedido } from './pedido.js';
import { baseDescuento, envioCobrado, montoDescuento, subtotal, totalItem, totalPedido } from './totales.js';

import type { DescuentoPedido } from './descuento-pedido.js';

const panceta = { productoId: 'adicionales-adic-panceta', nombre: 'Adic. Panceta', precio: 5600 };
const coca = {
  uid: 'i2',
  productoId: 'coca',
  nombre: 'Coca Cola 500 cc',
  categoriaId: 'gaseosas',
  presentacion: undefined,
};

describe('totalItem', () => {
  it('multiplica precio más adicionales por la cantidad', () => {
    expect(totalItem(item({ cantidad: 2, adicionales: [panceta] }))).toBe((25200 + 5600) * 2);
  });

  it('un regalo suma $ 0', () => {
    expect(totalItem(item({ precioUnitario: 0, regalo: { promoId: 'p', promoNombre: 'Promo' } }))).toBe(0);
  });
});

describe('subtotal y base del descuento', () => {
  const items = [item(), item({ ...coca, precioUnitario: 3200, cantidad: 2 })];

  it('suma todos los renglones', () => {
    expect(subtotal(items)).toBe(25200 + 6400);
    expect(subtotal([])).toBe(0);
  });

  it('con alcance vacío toma todo el pedido y con categorías solo esas', () => {
    expect(baseDescuento(items, [])).toBe(31600);
    expect(baseDescuento(items, ['pizzas'])).toBe(25200);
    expect(baseDescuento(items, ['postres'])).toBe(0);
  });
});

describe('montoDescuento', () => {
  const items = [item(), item({ ...coca, precioUnitario: 3200 })];

  it('sin descuento es 0', () => {
    expect(montoDescuento({ tipo: 'ninguno' }, items)).toBe(0);
  });

  it('aplica 25 % solo sobre las pizzas', () => {
    const lunes: DescuentoPedido = { tipo: 'porcentaje', valor: 25, alcance: ['pizzas'], nombre: 'Lunes' };
    expect(montoDescuento(lunes, items)).toBe(6300);
  });

  it('redondea el porcentaje al peso', () => {
    const diezPorCiento: DescuentoPedido = { tipo: 'porcentaje', valor: 10, alcance: [], nombre: 'Manual' };
    // 10 % de 3.205 = 320,5 → 321
    expect(montoDescuento(diezPorCiento, [item({ precioUnitario: 3205 })])).toBe(321);
    // 10 % de 3.204 = 320,4 → 320
    expect(montoDescuento(diezPorCiento, [item({ precioUnitario: 3204 })])).toBe(320);
  });

  it('un monto fijo nunca descuenta más que la base', () => {
    const fijo: DescuentoPedido = { tipo: 'monto', valor: pesos(50000), alcance: [], nombre: 'Manual' };
    expect(montoDescuento(fijo, items)).toBe(28400);
    const chico: DescuentoPedido = { tipo: 'monto', valor: pesos(1000), alcance: [], nombre: 'Manual' };
    expect(montoDescuento(chico, items)).toBe(1000);
  });
});

describe('envío y total', () => {
  it('el envío se cobra solo en delivery', () => {
    expect(envioCobrado({ tipo: 'delivery', envio: pesos(1600) })).toBe(1600);
    expect(envioCobrado({ tipo: 'mostrador', envio: pesos(1600) })).toBe(0);
  });

  it('total = subtotal − descuento + envío, y el descuento nunca toca el envío', () => {
    const delivery = esquemaPedido.parse(
      pedidoDelivery({
        descuento: { tipo: 'porcentaje', valor: 25, alcance: [], nombre: 'Empleados', reglaId: 'e' },
      }),
    );
    expect(totalPedido(delivery)).toBe(25200 - 6300 + 1600);
  });

  it('en mostrador el total es el subtotal', () => {
    expect(totalPedido(pedido())).toBe(25200);
  });
});
