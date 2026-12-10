import { pesos } from '../plata/pesos.js';

import type { Pesos } from '../plata/pesos.js';
import type { DescuentoPedido } from './descuento-pedido.js';
import type { Item } from './item.js';
import type { Pedido } from './pedido.js';

/** Lo mínimo para calcular el total: sirve también para un pedido que todavía se está cargando. */
export type DatosTotales = Pick<Pedido, 'tipo' | 'items' | 'descuento' | 'envio'>;

/** Total de un renglón: (precio + adicionales) × cantidad. */
export function totalItem(item: Pick<Item, 'precioUnitario' | 'cantidad' | 'adicionales'>): Pesos {
  const adicionales = item.adicionales.reduce((suma, adicional) => suma + adicional.precio, 0);
  return pesos((item.precioUnitario + adicionales) * item.cantidad);
}

/** Suma de todos los renglones, sin descuento ni envío. */
export function subtotal(items: readonly Item[]): Pesos {
  return pesos(items.reduce((suma, item) => suma + totalItem(item), 0));
}

/** Suma de los renglones alcanzados por el descuento. Alcance vacío = todo el pedido (nunca el envío). */
export function baseDescuento(items: readonly Item[], alcance: readonly string[]): Pesos {
  const alcanzados =
    alcance.length === 0 ? items : items.filter((item) => alcance.includes(item.categoriaId));
  return subtotal(alcanzados);
}

/**
 * Cuánto se descuenta. El porcentaje se redondea al peso; un monto fijo nunca
 * descuenta más que la base (el total no puede quedar negativo por el descuento).
 */
export function montoDescuento(descuento: DescuentoPedido, items: readonly Item[]): Pesos {
  switch (descuento.tipo) {
    case 'ninguno':
      return pesos(0);
    case 'porcentaje':
      return pesos(Math.round((baseDescuento(items, descuento.alcance) * descuento.valor) / 100));
    case 'monto':
      return pesos(Math.min(descuento.valor, baseDescuento(items, descuento.alcance)));
  }
}

/** Envío que se cobra: solo en delivery (en mostrador siempre 0). */
export function envioCobrado(pedido: Pick<DatosTotales, 'tipo' | 'envio'>): Pesos {
  return pesos(pedido.tipo === 'delivery' ? pedido.envio : 0);
}

/** Total a cobrar: subtotal − descuento + envío. */
export function totalPedido(pedido: DatosTotales): Pesos {
  return pesos(
    subtotal(pedido.items) - montoDescuento(pedido.descuento, pedido.items) + envioCobrado(pedido),
  );
}
