import { z } from 'zod';

import { pesos } from '../plata/pesos.js';

import { estadoPago } from './cobro.js';
import { esquemaPago } from './pago.js';
import { esquemaPedido } from './pedido.js';
import { totalPedido } from './totales.js';

import type { MedioPago } from '../caja/medio-pago.js';
import type { Pesos } from '../plata/pesos.js';
import type { Pedido } from './pedido.js';

/** Un pago tal como lo carga la pantalla (monto como número común). */
export type EntradaPago = z.input<typeof esquemaPago>;

/** Error de programación: se intentó cobrar con pagos que no dan el total. */
export class CobroInvalidoError extends Error {
  override name = 'CobroInvalidoError';
}

/** Parte del cobro en medios que cuentan como efectivo: sobre eso se calcula el vuelto. */
export function efectivoDelCobro(pagos: readonly EntradaPago[], medios: readonly MedioPago[]): Pesos {
  const enEfectivo = new Set(medios.filter((medio) => medio.cuentaComoEfectivo).map((medio) => medio.id));
  return pesos(
    pagos.filter((pago) => enEfectivo.has(pago.medioId)).reduce((suma, pago) => suma + pago.monto, 0),
  );
}

/**
 * Deja el pedido cobrado. Los pagos tienen que sumar justo el total. "Paga con" se guarda
 * (para el vuelto del ticket) solo si hay efectivo y alcanza para pagarlo. Queda en el historial.
 */
export function registrarCobro(
  pedido: Pedido,
  entrada: readonly EntradaPago[],
  pagaCon: number | null,
  medios: readonly MedioPago[],
  ahora: Date,
): Pedido {
  const pagos = z.array(esquemaPago).parse(entrada);
  if (estadoPago(totalPedido(pedido), pagos) !== 'pagado') {
    throw new CobroInvalidoError('Los pagos no suman el total del pedido');
  }
  const efectivo = efectivoDelCobro(pagos, medios);
  const conVuelto = pagaCon !== null && efectivo > 0 && pagaCon >= efectivo;
  const { pagaCon: _anterior, ...resto } = pedido;
  return esquemaPedido.parse({
    ...resto,
    pagos,
    ...(conVuelto ? { pagaCon } : {}),
    historial: [
      ...pedido.historial,
      { en: ahora.toISOString(), texto: pedido.pagos.length === 0 ? 'Cobrado' : 'Cobro cambiado' },
    ],
  });
}
