import { faltaImprimir, registrarImpresion } from '@pirata/dominio';
import { armarTicketCliente, numeroDePedido } from '@pirata/tickets';
import { useCallback } from 'react';

import { guardarPedido, leerPedido, useBase, usePrecios } from '../../../datos/index.js';
import { impresora, ticketHtml } from '../../../lib/impresion.js';
import logo from '../../../recursos/logo-il-pirata.png';
import { useAvisos } from '../../../ui/index.js';

import type { Pedido } from '@pirata/dominio';

/** Línea debajo del logo en el ticket. */
const LOCAL = 'Lamadrid 360 · Bahía Blanca';

/**
 * Imprime el ticket del cliente con lo que está guardado en ese momento (así sale PAGADO
 * si ya se cobró) y anota en el pedido que se imprimió. Si se editó después de imprimirlo,
 * sale marcado MODIFICADO.
 */
export function useImprimirPedido() {
  const base = useBase();
  const precios = usePrecios()?.precios ?? null;
  const { avisar } = useAvisos();

  const imprimirGuardado = useCallback(
    async (id: string, soloSiFalta: boolean) => {
      try {
        const pedido = await leerPedido(base, id);
        if (pedido === null || (soloSiFalta && !faltaImprimir(pedido))) return;
        const numero = numeroDePedido(pedido.puesto, pedido.numero);
        const renglones = armarTicketCliente(pedido, {
          medios: precios?.mediosPago ?? [],
          local: LOCAL,
          puesto: precios?.puestos.find((puesto) => puesto.codigo === pedido.puesto)?.nombre ?? pedido.puesto,
          modificado: pedido.modificadoEn !== undefined && pedido.impresoEn !== undefined,
        });
        impresora.imprimir(ticketHtml(renglones, `Ticket ${numero}`, logo));
        await guardarPedido(base, registrarImpresion(pedido, new Date()));
        avisar(`Ticket ${numero} impreso`);
      } catch {
        avisar('No se pudo imprimir el ticket. Probá con Reimprimir.', 'error');
      }
    },
    [base, precios, avisar],
  );

  return {
    /** Botón Imprimir pedido o Reimprimir. */
    imprimir: useCallback((pedido: Pedido) => imprimirGuardado(pedido.id, false), [imprimirGuardado]),
    /** Al salir del pedido: solo si todavía no se imprimió (o se editó después). */
    imprimirSiFalta: useCallback((id: string) => imprimirGuardado(id, true), [imprimirGuardado]),
  };
}
