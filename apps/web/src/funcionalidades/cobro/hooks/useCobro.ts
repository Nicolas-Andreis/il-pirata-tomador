import {
  calcularVuelto,
  efectivoDelCobro,
  montosPagaConSugeridos,
  pesos,
  totalPedido,
} from '@pirata/dominio';
import { useMemo, useState } from 'react';

import type { MedioPago, Pedido } from '@pirata/dominio';

/** Un medio elegido y su monto (vacío mientras se escribe). */
export interface PagoEnCarga {
  medioId: string;
  monto: number | null;
}

/** Estado de la ventana de cobro: medios elegidos, montos, "paga con" y lo que falta o sobra. */
export function useCobro(pedido: Pedido, medios: readonly MedioPago[]) {
  const [pagos, setPagos] = useState<PagoEnCarga[]>([]);
  const [pagaCon, setPagaCon] = useState<number | null>(null);

  return useMemo(() => {
    const total = totalPedido(pedido);
    const cargado = pagos.reduce((suma, pago) => suma + (pago.monto ?? 0), 0);
    const completos = pagos.flatMap((pago) =>
      pago.monto === null || pago.monto <= 0 ? [] : [{ medioId: pago.medioId, monto: pago.monto }],
    );
    const efectivo = efectivoDelCobro(completos, medios);
    return {
      total,
      pagos,
      /** Positivo = falta cobrar; negativo = sobra. */
      diferencia: total - cargado,
      listo: pagos.length > 0 && completos.length === pagos.length && cargado === total,
      completos,
      efectivo,
      pagaCon,
      vuelto: efectivo > 0 && pagaCon !== null ? calcularVuelto(pesos(pagaCon), efectivo) : null,
      sugeridos: efectivo > 0 ? montosPagaConSugeridos(efectivo) : [],
      /** Tocar un medio: lo suma con lo que falta cobrar; tocarlo de nuevo lo saca. */
      alternarMedio: (medioId: string) => {
        if (pagos.some((pago) => pago.medioId === medioId)) {
          setPagos(pagos.filter((pago) => pago.medioId !== medioId));
          return;
        }
        const falta = total - cargado;
        setPagos([...pagos, { medioId, monto: falta > 0 ? falta : null }]);
      },
      /** Con dos medios, el otro se ajusta solo para que siempre sumen el total (pago combinado). */
      cambiarMonto: (medioId: string, monto: number | null) => {
        const resto = total - (monto ?? 0);
        setPagos(
          pagos.map((pago) => {
            if (pago.medioId === medioId) return { ...pago, monto };
            if (pagos.length === 2) return { ...pago, monto: resto > 0 ? resto : null };
            return pago;
          }),
        );
      },
      cambiarPagaCon: setPagaCon,
    };
  }, [pedido, medios, pagos, pagaCon]);
}

export type Cobro = ReturnType<typeof useCobro>;
