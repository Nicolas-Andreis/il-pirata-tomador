import { describe, expect, it } from 'vitest';

import { item } from '../pruebas/ejemplos.js';

import { armarPedido, faltaParaConfirmar, siguienteNumero } from './armar-pedido.js';

const datos = {
  id: '0b6f1c1e-6a39-4c51-9a2b-000000000001',
  turnoId: '0b6f1c1e-6a39-4c51-9a2b-000000000002',
  numero: 3,
  puesto: 'M1',
  tipo: 'mostrador' as const,
  cliente: { nombre: ' Juli ', direccion: '', telefono: '  ', comentario: 'para las 21:30' },
  posnet: true,
  items: [item()],
  descuento: { tipo: 'ninguno' as const },
  envio: 1600,
  ahora: new Date('2026-12-09T21:05:00-03:00'),
};

describe('faltaParaConfirmar', () => {
  it('pide productos y los datos del tipo de pedido', () => {
    expect(faltaParaConfirmar('delivery', {}, [])).toEqual([
      'Agregá al menos un producto',
      'Falta la dirección',
      'Falta el teléfono',
    ]);
    expect(faltaParaConfirmar('mostrador', { nombre: 'Juli' }, [item()])).toEqual([]);
  });
});

describe('siguienteNumero', () => {
  it('arranca en 1 y sigue al mayor', () => {
    expect(siguienteNumero([])).toBe(1);
    expect(siguienteNumero([1, 4, 2])).toBe(5);
  });
});

describe('armarPedido', () => {
  it('mostrador: en cocina, sin cobrar, sin envío ni posnet y sin campos vacíos', () => {
    const pedido = armarPedido(datos);
    expect(pedido).toMatchObject({
      numero: 3,
      puesto: 'M1',
      estado: 'en_cocina',
      pagos: [],
      envio: 0,
      posnet: false,
      cliente: { nombre: 'Juli', comentario: 'para las 21:30' },
      creadoEn: '2026-12-10T00:05:00.000Z',
      historial: [{ en: '2026-12-10T00:05:00.000Z', texto: 'Tomado' }],
    });
    expect(pedido.cliente).not.toHaveProperty('telefono');
  });

  it('delivery guarda el envío y el posnet', () => {
    const pedido = armarPedido({
      ...datos,
      tipo: 'delivery',
      cliente: { direccion: 'Lamadrid 360', telefono: '291 555' },
    });
    expect(pedido).toMatchObject({ envio: 1600, posnet: true });
  });

  it('sin los datos obligatorios no arma nada', () => {
    expect(() => armarPedido({ ...datos, cliente: {} })).toThrow('Falta el nombre del cliente');
  });
});
