import {
  descuentoElegido,
  descuentosQueAplican,
  diaDeLaSemana,
  eleccionDelPedido,
  montoDescuento,
  pesos,
  subtotal,
  totalPedido,
} from '@pirata/dominio';
import { useMemo, useState } from 'react';

import type { ArchivoPrecios, EleccionDescuento, Item, Pedido, TipoPedido } from '@pirata/dominio';

/** Descuento, envío y total del pedido que se está cargando. Las cuentas viven en el dominio. */
export function useTotalesPedido(
  precios: ArchivoPrecios,
  items: readonly Item[],
  tipo: TipoPedido,
  guardado?: Pedido,
) {
  const [dia] = useState(() => diaDeLaSemana(new Date()));
  const [eleccion, setEleccion] = useState<EleccionDescuento>(() =>
    guardado === undefined ? { tipo: 'automatico' } : eleccionDelPedido(guardado.descuento),
  );
  const [sinEnvio, setSinEnvio] = useState(guardado?.tipo === 'delivery' && guardado.envio === 0);
  /** Al editar, el envío que ya se cobró queda con su precio. */
  const precioEnvio = guardado !== undefined && guardado.envio > 0 ? guardado.envio : precios.envio.precio;

  return useMemo(() => {
    const descuento = descuentoElegido(eleccion, precios.descuentos, items, dia);
    const envio = pesos(tipo === 'delivery' && !sinEnvio ? precioEnvio : 0);
    return {
      eleccion,
      descuento,
      reglasDeHoy: descuentosQueAplican(precios.descuentos, dia),
      subtotal: subtotal(items),
      montoDescuento: montoDescuento(descuento, items),
      envio,
      precioEnvio,
      sinEnvio,
      total: totalPedido({ tipo, items: [...items], descuento, envio }),
      elegirDescuento: setEleccion,
      cambiarEnvio: (cobrar: boolean) => {
        setSinEnvio(!cobrar);
      },
    };
  }, [eleccion, sinEnvio, precios, items, tipo, dia, precioEnvio]);
}

export type TotalesPedido = ReturnType<typeof useTotalesPedido>;
