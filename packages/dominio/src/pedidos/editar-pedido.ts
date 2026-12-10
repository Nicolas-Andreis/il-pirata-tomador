import { clienteLimpio } from './armar-pedido.js';
import { cambiosItems } from './cambios-cocina.js';
import { nombreDelItem } from './cargar-items.js';
import { esquemaDescuentoPedido } from './descuento-pedido.js';
import { esquemaPedido } from './pedido.js';
import { totalPedido } from './totales.js';

import type { DescuentoPedido } from './descuento-pedido.js';
import type { Item } from './item.js';
import type { Cliente, Pedido, TipoPedido } from './pedido.js';

/** Lo que se puede cambiar al editar un pedido. El número, los pagos y el estado no se tocan acá. */
export interface EdicionPedido {
  tipo: TipoPedido;
  cliente: Cliente;
  posnet: boolean;
  items: readonly Item[];
  descuento: DescuentoPedido;
  envio: number;
}

export class PedidoCanceladoError extends Error {
  constructor() {
    super('Un pedido cancelado no se puede editar');
    this.name = 'PedidoCanceladoError';
  }
}

function textoItem(item: Item, signo: '+' | '−'): string {
  const partes = [
    `${signo}${String(item.cantidad)} ${nombreDelItem(item)}`,
    ...item.adicionales.map((a) => a.nombre),
  ];
  return partes.join(' + ') + (item.nota === undefined ? '' : ` (${item.nota})`);
}

const mismos = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

function clienteIgual(antes: Cliente, despues: Cliente): boolean {
  const campos = ['nombre', 'direccion', 'telefono', 'comentario'] as const;
  return campos.every((campo) => antes[campo] === despues[campo]);
}

/**
 * Qué cambió, en palabras para el historial: "+1 Media Fugazza", "−1 Coca-Cola", "Datos del cliente"…
 * Vacío = no hay cambios.
 */
export function resumenCambios(pedido: Pedido, edicion: EdicionPedido): string[] {
  const tipo = edicion.tipo;
  const { agregados, sacados } = cambiosItems(pedido.items, edicion.items);
  const envio = tipo === 'delivery' ? edicion.envio : 0;
  return [
    ...(tipo === pedido.tipo ? [] : [tipo === 'delivery' ? 'Pasó a delivery' : 'Pasó a mostrador']),
    ...agregados.map((item) => textoItem(item, '+')),
    ...sacados.map((item) => textoItem(item, '−')),
    ...(clienteIgual(pedido.cliente, clienteLimpio(edicion.cliente)) ? [] : ['Datos del cliente']),
    ...(tipo === 'delivery' && pedido.tipo === 'delivery' && pedido.posnet !== edicion.posnet
      ? [edicion.posnet ? 'Llevar posnet' : 'Sin posnet']
      : []),
    ...(mismos(
      esquemaDescuentoPedido.parse(pedido.descuento),
      esquemaDescuentoPedido.parse(edicion.descuento),
    )
      ? []
      : ['Descuento']),
    ...(tipo === 'delivery' && pedido.tipo === 'delivery' && pedido.envio !== envio
      ? [envio === 0 ? 'Sin envío' : 'Con envío']
      : []),
  ];
}

/**
 * Pedido editado: mismo número, mismos pagos y estado, con lo nuevo y "Modificado: …" en el historial.
 * Los precios de lo que ya estaba quedan congelados (vienen en cada renglón). `null` si no cambió nada.
 * Si cambió el total, el "paga con" deja de valer (se vuelve a cobrar).
 */
export function editarPedido(pedido: Pedido, edicion: EdicionPedido, ahora: Date): Pedido | null {
  if (pedido.cancelado !== undefined) throw new PedidoCanceladoError();
  const cambios = resumenCambios(pedido, edicion);
  if (cambios.length === 0) return null;
  const delivery = edicion.tipo === 'delivery';
  const { pagaCon, ...resto } = pedido;
  const editado = {
    ...resto,
    tipo: edicion.tipo,
    cliente: clienteLimpio(edicion.cliente),
    posnet: delivery && edicion.posnet,
    items: [...edicion.items],
    descuento: edicion.descuento,
    envio: delivery ? edicion.envio : 0,
    estado: !delivery && pedido.estado === 'en_camino' ? 'listo' : pedido.estado,
    modificadoEn: ahora.toISOString(),
    historial: [...pedido.historial, { en: ahora.toISOString(), texto: `Modificado: ${cambios.join(', ')}` }],
  };
  const mismoTotal = totalPedido(esquemaPedido.parse(editado)) === totalPedido(pedido);
  return esquemaPedido.parse({ ...editado, ...(mismoTotal && pagaCon !== undefined ? { pagaCon } : {}) });
}
