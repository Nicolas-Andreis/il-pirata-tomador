import type { Pedido } from './pedido.js';

/** Minutos para pasar a ámbar y a rojo (editables en Ajustes). */
export interface UmbralesReloj {
  ambar: number;
  rojo: number;
}

export const UMBRALES_RELOJ_POR_DEFECTO: UmbralesReloj = { ambar: 20, rojo: 40 };

export type ColorReloj = 'gris' | 'ambar' | 'rojo';

const MILISEGUNDOS_POR_MINUTO = 60_000;

/** Minutos enteros desde que se tomó el pedido. */
export function minutosDesde(desde: string, ahora: Date): number {
  return Math.max(0, Math.floor((ahora.getTime() - new Date(desde).getTime()) / MILISEGUNDOS_POR_MINUTO));
}

/** Los entregados y los cancelados no muestran reloj. */
export function muestraReloj(pedido: Pick<Pedido, 'estado' | 'cancelado'>): boolean {
  return pedido.estado !== 'entregado' && pedido.cancelado === undefined;
}

export function colorReloj(
  minutos: number,
  umbrales: UmbralesReloj = UMBRALES_RELOJ_POR_DEFECTO,
): ColorReloj {
  if (minutos >= umbrales.rojo) return 'rojo';
  return minutos >= umbrales.ambar ? 'ambar' : 'gris';
}

/** Pedido sin entregar (ni cancelado) con el reloj en rojo: cuenta para la alerta de demorados. */
export function demorado(
  pedido: Pick<Pedido, 'estado' | 'cancelado' | 'creadoEn'>,
  ahora: Date,
  umbrales: UmbralesReloj = UMBRALES_RELOJ_POR_DEFECTO,
): boolean {
  return muestraReloj(pedido) && minutosDesde(pedido.creadoEn, ahora) >= umbrales.rojo;
}
