import { pesos } from '../plata/pesos.js';

import type { Pesos } from '../plata/pesos.js';
import type { Pago } from './pago.js';

/** Suma de lo pagado (con pago combinado, la suma de todos los medios). */
export function totalPagado(pagos: readonly Pago[]): Pesos {
  return pesos(pagos.reduce((suma, pago) => suma + pago.monto, 0));
}

/**
 * Estado del cobro. `excedido` aparece si los pagos suman más que el total
 * (por ejemplo, un error al cargar un pago combinado): hay que corregirlo.
 */
export type EstadoPago = 'sin_pago' | 'pagado' | 'incompleto' | 'excedido';

export function estadoPago(total: Pesos, pagos: readonly Pago[]): EstadoPago {
  if (pagos.length === 0) return 'sin_pago';
  const pagado = totalPagado(pagos);
  if (pagado === total) return 'pagado';
  return pagado < total ? 'incompleto' : 'excedido';
}

/** Lo que falta cobrar (0 si ya está pagado o excedido). */
export function pendienteDeCobro(total: Pesos, pagos: readonly Pago[]): Pesos {
  return pesos(Math.max(0, total - totalPagado(pagos)));
}

/** Resultado de "Paga con": el vuelto a dar o, si no alcanza, cuánto falta. */
export type ResultadoVuelto = { tipo: 'vuelto'; monto: Pesos } | { tipo: 'falta'; monto: Pesos };

/** Vuelto a dar cuando el cliente paga en efectivo con un billete más grande. */
export function calcularVuelto(pagaCon: Pesos, aCobrar: Pesos): ResultadoVuelto {
  const diferencia = pagaCon - aCobrar;
  return diferencia >= 0
    ? { tipo: 'vuelto', monto: pesos(diferencia) }
    : { tipo: 'falta', monto: pesos(-diferencia) };
}

/** Billetes con los que suelen pagar: se usan para armar los botones de montos redondos. */
export const REDONDEOS_PAGA_CON = [1000, 2000, 10000, 20000] as const;

const CANTIDAD_SUGERENCIAS = 4;

/**
 * Montos redondos para los botones de "Paga con": el billete habitual siguiente al monto
 * (pagar justo no necesita botón), sin repetir y de menor a mayor.
 */
export function montosPagaConSugeridos(aCobrar: Pesos): Pesos[] {
  const sugeridos = REDONDEOS_PAGA_CON.map((billete) => (Math.floor(aCobrar / billete) + 1) * billete);
  const distintos = [...new Set(sugeridos)].sort((a, b) => a - b);
  return distintos.slice(0, CANTIDAD_SUGERENCIAS).map((monto) => pesos(monto));
}
