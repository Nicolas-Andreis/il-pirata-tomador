import { describe, expect, it } from 'vitest';

import { item, pedido, pedidoDelivery } from '../pruebas/ejemplos.js';

import { esquemaDescuentoPedido } from './descuento-pedido.js';
import { editarPedido, PedidoCanceladoError, resumenCambios } from './editar-pedido.js';
import { esquemaPedido } from './pedido.js';

import type { EdicionPedido } from './editar-pedido.js';
import type { Pedido } from './pedido.js';

const AHORA = new Date('2026-12-09T21:20:00-03:00');

const comoEsta = (base: Pedido): EdicionPedido => ({
  tipo: base.tipo,
  cliente: base.cliente,
  posnet: base.posnet,
  items: base.items,
  descuento: base.descuento,
  envio: base.envio,
});

const fugazza = item({
  uid: 'i2',
  productoId: 'pizza-02-fugazza',
  nombre: 'Fugazza',
  presentacion: 'Media',
  precioUnitario: 14600,
});
const coca = item({
  uid: 'i3',
  productoId: 'coca',
  nombre: 'Coca-Cola 1,5 L',
  categoriaId: 'bebidas',
  presentacion: undefined,
  precioUnitario: 5500,
  vaACocina: false,
});

/** Edita y exige que haya habido cambios. */
/** Edita y exige que haya habido cambios. */
function editar(base: Pedido, edicion: EdicionPedido): Pedido {
  const editado = editarPedido(base, edicion, AHORA);
  if (editado === null) throw new Error('No hubo cambios');
  return editado;
}

describe('editarPedido', () => {
  it('sin cambios no guarda nada', () => {
    const base = pedido();
    expect(resumenCambios(base, comoEsta(base))).toEqual([]);
    expect(
      editarPedido(base, { ...comoEsta(base), cliente: { nombre: '  Juli ', comentario: '' } }, AHORA),
    ).toBeNull();
  });

  it('mismo número, precios congelados y "Modificado" en el historial', () => {
    const base = pedido({ items: [item(), coca] });
    const editado = editar(base, { ...comoEsta(base), items: [item({ cantidad: 2 }), fugazza] });
    expect(editado.numero).toBe(base.numero);
    expect(editado.items[0]?.precioUnitario).toBe(25200);
    expect(editado.modificadoEn).toBe(AHORA.toISOString());
    expect(editado.historial.at(-1)).toEqual({
      en: AHORA.toISOString(),
      texto: 'Modificado: +1 Muzzarella, +1 Media Fugazza, −1 Coca-Cola 1,5 L',
    });
  });

  it('nombra los adicionales, el cliente, el descuento, el posnet y el envío', () => {
    const base = esquemaPedido.parse(pedidoDelivery());
    const conJamon = item({
      adicionales: [{ productoId: 'adic-jamon', nombre: 'Adic. Jamón', precio: 4300 }],
      nota: 'bien cocida',
    });
    expect(
      resumenCambios(base, {
        ...comoEsta(base),
        items: [conJamon],
        cliente: { ...base.cliente, comentario: 'timbre 2' },
        posnet: true,
        envio: 0,
        descuento: esquemaDescuentoPedido.parse({
          tipo: 'monto',
          valor: 1000,
          alcance: [],
          nombre: 'Descuento',
        }),
      }),
    ).toEqual([
      '+1 Muzzarella + Adic. Jamón (bien cocida)',
      '−1 Muzzarella',
      'Datos del cliente',
      'Llevar posnet',
      'Descuento',
      'Sin envío',
    ]);
  });

  it('sacar el posnet y volver a cobrar el envío', () => {
    const base = esquemaPedido.parse(pedidoDelivery({ posnet: true, envio: 0 }));
    expect(resumenCambios(base, { ...comoEsta(base), posnet: false, envio: 1600 })).toEqual([
      'Sin posnet',
      'Con envío',
    ]);
  });

  it('pasar de delivery a mostrador saca envío y posnet; en camino vuelve a listo', () => {
    const base = esquemaPedido.parse(pedidoDelivery({ posnet: true, estado: 'en_camino' }));
    const mostrador = editar(base, { ...comoEsta(base), tipo: 'mostrador', cliente: { nombre: 'Juli' } });
    expect(mostrador).toMatchObject({ tipo: 'mostrador', envio: 0, posnet: false, estado: 'listo' });
    expect(mostrador.historial.at(-1)?.texto).toBe('Modificado: Pasó a mostrador, Datos del cliente');
    const otraVez = editar(mostrador, {
      ...comoEsta(mostrador),
      tipo: 'delivery',
      cliente: base.cliente,
      envio: 1600,
    });
    expect(otraVez.historial.at(-1)?.texto).toBe('Modificado: Pasó a delivery, Datos del cliente');
  });

  it('el paga con queda solo si no cambió el total; los pagos no se tocan', () => {
    const cobrado = pedido({ pagos: [{ medioId: 'efectivo', monto: 25200 }], pagaCon: 30000 });
    const mismoTotal = editar(cobrado, { ...comoEsta(cobrado), cliente: { nombre: 'Leo' } });
    expect(mismoTotal.pagaCon).toBe(30000);
    const masCaro = editar(cobrado, { ...comoEsta(cobrado), items: [...cobrado.items, fugazza] });
    expect(masCaro).not.toHaveProperty('pagaCon');
    expect(masCaro.pagos).toEqual(cobrado.pagos);
  });

  it('un pedido cancelado no se edita', () => {
    const cancelado = pedido({ cancelado: { en: '2026-12-09T21:10:00-03:00' } });
    expect(() => editarPedido(cancelado, comoEsta(cancelado), AHORA)).toThrow(PedidoCanceladoError);
  });
});
