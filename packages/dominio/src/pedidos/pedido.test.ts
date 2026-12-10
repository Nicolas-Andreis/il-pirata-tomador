import { describe, expect, it } from 'vitest';

import { HORA_ENTREGADO, HORA_TOMADO, pedidoDelivery, pedidoMostrador } from '../pruebas/ejemplos.js';
import { mensajesDeError } from '../pruebas/mensajes.js';

import { esquemaCodigoPuesto, esquemaPedido, esquemaPuesto } from './pedido.js';

describe('esquemaPedido', () => {
  it('acepta un pedido de mostrador y uno de delivery completos', () => {
    expect(esquemaPedido.safeParse(pedidoMostrador()).success).toBe(true);
    expect(esquemaPedido.safeParse(pedidoDelivery({ posnet: true, estado: 'en_camino' })).success).toBe(true);
  });

  it('en mostrador exige el nombre del cliente', () => {
    const resultado = esquemaPedido.safeParse(pedidoMostrador({ cliente: { nombre: '  ' } }));
    expect(mensajesDeError(resultado)).toEqual(['Falta el nombre del cliente']);
  });

  it('en mostrador no hay envío, posnet ni "en camino"', () => {
    const resultado = esquemaPedido.safeParse(
      pedidoMostrador({ envio: 1600, posnet: true, estado: 'en_camino' }),
    );
    expect(mensajesDeError(resultado)).toEqual([
      'El envío solo se cobra en delivery',
      'Llevar posnet solo existe en delivery',
      'En camino solo existe en delivery',
    ]);
  });

  it('en delivery exige dirección y teléfono', () => {
    const resultado = esquemaPedido.safeParse(pedidoDelivery({ cliente: { comentario: 'timbre roto' } }));
    expect(mensajesDeError(resultado)).toEqual(['Falta la dirección', 'Falta el teléfono']);
  });

  it('en delivery se puede quitar el envío', () => {
    expect(esquemaPedido.safeParse(pedidoDelivery({ envio: 0 })).success).toBe(true);
  });

  it('exige al menos un producto', () => {
    expect(mensajesDeError(esquemaPedido.safeParse(pedidoMostrador({ items: [] })))).toEqual([
      'El pedido no tiene productos',
    ]);
  });

  it('la hora de entrega va solo, y siempre, en pedidos entregados', () => {
    const entregadoSinHora = pedidoMostrador({ estado: 'entregado' });
    const enCocinaConHora = pedidoMostrador({ entregadoEn: HORA_ENTREGADO });
    const entregado = pedidoMostrador({ estado: 'entregado', entregadoEn: HORA_ENTREGADO });
    const mensaje = ['La hora de entrega va solo en pedidos entregados'];
    expect(mensajesDeError(esquemaPedido.safeParse(entregadoSinHora))).toEqual(mensaje);
    expect(mensajesDeError(esquemaPedido.safeParse(enCocinaConHora))).toEqual(mensaje);
    expect(esquemaPedido.safeParse(entregado).success).toBe(true);
  });

  it('el descuento manual va sobre todo el pedido; el de una regla puede tener alcance', () => {
    const manualConAlcance = pedidoMostrador({
      descuento: { tipo: 'porcentaje', valor: 10, alcance: ['pizzas'], nombre: 'Manual' },
    });
    const reglaConAlcance = pedidoMostrador({
      descuento: { tipo: 'porcentaje', valor: 25, alcance: ['pizzas'], nombre: 'Lunes', reglaId: 'lunes' },
    });
    const manualSinAlcance = pedidoMostrador({
      descuento: { tipo: 'monto', valor: 1000, alcance: [], nombre: 'Manual' },
    });
    expect(mensajesDeError(esquemaPedido.safeParse(manualConAlcance))).toEqual([
      'El descuento manual se aplica sobre todo el pedido',
    ]);
    expect(esquemaPedido.safeParse(reglaConAlcance).success).toBe(true);
    expect(esquemaPedido.safeParse(manualSinAlcance).success).toBe(true);
  });

  it('un pedido cancelado guarda quién, cuándo y el motivo opcional', () => {
    const cancelado = pedidoMostrador({ cancelado: { en: HORA_TOMADO } });
    expect(esquemaPedido.safeParse(cancelado).success).toBe(true);
  });
});

describe('puesto', () => {
  it('acepta códigos cortos y rechaza los demás', () => {
    for (const codigo of ['M1', 'M2', 'PY', 'A'])
      expect(esquemaCodigoPuesto.safeParse(codigo).success).toBe(true);
    for (const codigo of ['m1', '1M', 'MOS', '', 'M-1'])
      expect(esquemaCodigoPuesto.safeParse(codigo).success).toBe(false);
  });

  it('tiene código y nombre', () => {
    expect(esquemaPuesto.parse({ codigo: 'PY', nombre: ' PC PeYa ' })).toEqual({
      codigo: 'PY',
      nombre: 'PC PeYa',
    });
    expect(esquemaPuesto.safeParse({ codigo: 'PY', nombre: ' ' }).success).toBe(false);
  });
});
