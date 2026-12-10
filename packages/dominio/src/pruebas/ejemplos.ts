import { esquemaItem } from '../pedidos/item.js';
import { esquemaPedido } from '../pedidos/pedido.js';

import type { Item } from '../pedidos/item.js';
import type { Pedido } from '../pedidos/pedido.js';
import type { z } from 'zod';

/** Datos de ejemplo válidos para los tests. Cada test cambia solo lo que prueba. */

export const UUID_TURNO = '0b6f1c1e-6a39-4c51-9a2b-3f0c8a1d2e01';
export const UUID_PEDIDO = '0b6f1c1e-6a39-4c51-9a2b-3f0c8a1d2e02';
export const UUID_MOVIMIENTO = '0b6f1c1e-6a39-4c51-9a2b-3f0c8a1d2e04';
export const HORA_TOMADO = '2026-12-09T21:00:00-03:00';
export const HORA_ENTREGADO = '2026-12-09T21:35:00-03:00';

export function itemMuzzarella(
  cambios: Partial<z.input<typeof esquemaItem>> = {},
): z.input<typeof esquemaItem> {
  return {
    uid: 'i1',
    productoId: 'pizza-01-muzzarella',
    nombre: 'Muzzarella',
    categoriaId: 'pizzas',
    presentacion: 'Entera',
    precioUnitario: 25200,
    cantidad: 1,
    adicionales: [],
    vaACocina: true,
    ...cambios,
  };
}

export function pedidoMostrador(
  cambios: Partial<z.input<typeof esquemaPedido>> = {},
): z.input<typeof esquemaPedido> {
  return {
    id: UUID_PEDIDO,
    turnoId: UUID_TURNO,
    numero: 1,
    tipo: 'mostrador',
    puesto: 'M1',
    cliente: { nombre: 'Juli' },
    items: [itemMuzzarella()],
    descuento: { tipo: 'ninguno' },
    envio: 0,
    posnet: false,
    pagos: [],
    estado: 'en_cocina',
    cargadoEnFudo: false,
    historial: [{ en: HORA_TOMADO, texto: 'Tomado' }],
    creadoEn: HORA_TOMADO,
    ...cambios,
  };
}

export function pedidoDelivery(
  cambios: Partial<z.input<typeof esquemaPedido>> = {},
): z.input<typeof esquemaPedido> {
  return pedidoMostrador({
    tipo: 'delivery',
    cliente: { direccion: 'Calle Prueba 123', telefono: '291 000-0000' },
    envio: 1600,
    ...cambios,
  });
}

/** Ítem ya validado (con montos en {@link Pesos}), listo para los cálculos. */
export function item(cambios: Partial<z.input<typeof esquemaItem>> = {}): Item {
  return esquemaItem.parse(itemMuzzarella(cambios));
}

/** Pedido ya validado, listo para los cálculos. */
export function pedido(cambios: Partial<z.input<typeof esquemaPedido>> = {}): Pedido {
  return esquemaPedido.parse(pedidoMostrador(cambios));
}
