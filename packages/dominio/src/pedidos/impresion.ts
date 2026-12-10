import { esquemaPedido } from './pedido.js';

import type { Pedido } from './pedido.js';

/** Hay que imprimir el ticket: nunca se imprimió, o se editó después de la última impresión. */
export function faltaImprimir(pedido: Pedido): boolean {
  if (pedido.cancelado !== undefined) return false;
  if (pedido.impresoEn === undefined) return true;
  return pedido.modificadoEn !== undefined && Date.parse(pedido.modificadoEn) > Date.parse(pedido.impresoEn);
}

/** Anota que se imprimió (o reimprimió) el ticket, con la hora, también en el historial. */
export function registrarImpresion(pedido: Pedido, ahora: Date): Pedido {
  const en = ahora.toISOString();
  return esquemaPedido.parse({
    ...pedido,
    impresoEn: en,
    historial: [
      ...pedido.historial,
      { en, texto: pedido.impresoEn === undefined ? 'Ticket impreso' : 'Ticket reimpreso' },
    ],
  });
}
