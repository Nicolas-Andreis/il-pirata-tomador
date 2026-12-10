import { estadoPago } from './cobro.js';
import { esquemaPedido } from './pedido.js';
import { totalPedido } from './totales.js';

import type { EstadoPedido, Pedido, TipoPedido } from './pedido.js';

/** Cómo se lee cada estado en pantalla. */
export const NOMBRE_ESTADO: Record<EstadoPedido, string> = {
  en_cocina: 'En cocina',
  listo: 'Listo',
  en_camino: 'En camino',
  entregado: 'Entregado',
};

const RECORRIDO: Record<TipoPedido, readonly EstadoPedido[]> = {
  mostrador: ['en_cocina', 'listo', 'entregado'],
  delivery: ['en_cocina', 'listo', 'en_camino', 'entregado'],
};

/** El estado que sigue (para el botón de estado rápido); `null` si ya se entregó o se canceló. */
export function siguienteEstado(pedido: Pick<Pedido, 'tipo' | 'estado' | 'cancelado'>): EstadoPedido | null {
  if (pedido.cancelado !== undefined) return null;
  const recorrido = RECORRIDO[pedido.tipo];
  return recorrido[recorrido.indexOf(pedido.estado) + 1] ?? null;
}

/** Pasa el pedido al estado siguiente; al entregarse guarda la hora (el reloj se apaga). */
export function avanzarEstado(pedido: Pedido, ahora: Date): Pedido {
  const siguiente = siguienteEstado(pedido);
  if (siguiente === null) return pedido;
  const en = ahora.toISOString();
  return esquemaPedido.parse({
    ...pedido,
    estado: siguiente,
    ...(siguiente === 'entregado' ? { entregadoEn: en } : {}),
    historial: [...pedido.historial, { en, texto: NOMBRE_ESTADO[siguiente] }],
  });
}

export const FILTROS_PEDIDOS = ['todos', 'sin_entregar', 'sin_pago'] as const;
export type FiltroPedidos = (typeof FILTROS_PEDIDOS)[number];

export const NOMBRE_FILTRO: Record<FiltroPedidos, string> = {
  todos: 'Todos',
  sin_entregar: 'Sin entregar',
  sin_pago: 'Sin pago',
};

/** Sin cobrar del todo (los cancelados no cuentan). */
export function faltaCobrar(pedido: Pedido): boolean {
  return pedido.cancelado === undefined && estadoPago(totalPedido(pedido), pedido.pagos) !== 'pagado';
}

/** Pedidos de una pestaña con su subfiltro, del más nuevo al más viejo. Los cancelados solo salen en "Todos". */
export function filtrarPedidos(
  pedidos: readonly Pedido[],
  tipo: TipoPedido,
  filtro: FiltroPedidos,
): Pedido[] {
  const cumple: Record<FiltroPedidos, (pedido: Pedido) => boolean> = {
    todos: () => true,
    sin_entregar: (pedido) => pedido.cancelado === undefined && pedido.estado !== 'entregado',
    sin_pago: faltaCobrar,
  };
  return pedidos
    .filter((pedido) => pedido.tipo === tipo && cumple[filtro](pedido))
    .sort((a, b) => b.creadoEn.localeCompare(a.creadoEn) || b.numero - a.numero);
}

/**
 * La lista se parte en tres: lo que está en curso arriba; abajo, en gris, los entregados
 * y los cancelados (así no distraen). Cada parte mantiene el orden recibido.
 */
export function separarPorEntrega(pedidos: readonly Pedido[]): {
  enCurso: Pedido[];
  entregados: Pedido[];
  cancelados: Pedido[];
} {
  return {
    enCurso: pedidos.filter((pedido) => pedido.cancelado === undefined && pedido.estado !== 'entregado'),
    entregados: pedidos.filter((pedido) => pedido.cancelado === undefined && pedido.estado === 'entregado'),
    cancelados: pedidos.filter((pedido) => pedido.cancelado !== undefined),
  };
}

export class PedidoYaCanceladoError extends Error {
  constructor() {
    super('El pedido ya está cancelado');
    this.name = 'PedidoYaCanceladoError';
  }
}

/**
 * Cancela el pedido: no se borra, queda visible con el motivo y deja de sumar.
 * Los pagos quedan registrados (si se cobró, se devuelve a mano).
 */
export function cancelarPedido(pedido: Pedido, motivo: string, ahora: Date): Pedido {
  if (pedido.cancelado !== undefined) throw new PedidoYaCanceladoError();
  const limpio = motivo.trim();
  const en = ahora.toISOString();
  return esquemaPedido.parse({
    ...pedido,
    cancelado: { en, ...(limpio === '' ? {} : { motivo: limpio }) },
    historial: [...pedido.historial, { en, texto: limpio === '' ? 'Cancelado' : `Cancelado: ${limpio}` }],
  });
}
