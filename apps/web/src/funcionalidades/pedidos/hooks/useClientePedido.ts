import { datosFaltantes } from '@pirata/dominio';
import { useMemo, useState } from 'react';

import type { Pedido, TipoPedido } from '@pirata/dominio';

export interface DatosDelCliente {
  nombre: string;
  direccion: string;
  telefono: string;
  comentario: string;
}

/** Tipo de pedido y datos del cliente mientras se carga. Posnet solo existe en delivery. */
export function useClientePedido(tipoInicial: TipoPedido = 'mostrador', guardado?: Pedido) {
  const [tipo, setTipo] = useState<TipoPedido>(guardado?.tipo ?? tipoInicial);
  const [datos, setDatos] = useState<DatosDelCliente>(() => ({
    nombre: guardado?.cliente.nombre ?? '',
    direccion: guardado?.cliente.direccion ?? '',
    telefono: guardado?.cliente.telefono ?? '',
    comentario: guardado?.cliente.comentario ?? '',
  }));
  const [posnet, setPosnet] = useState(guardado?.posnet ?? false);

  return useMemo(
    () => ({
      tipo,
      datos,
      posnet: tipo === 'delivery' && posnet,
      completos: datosFaltantes(tipo, datos).length === 0,
      cambiarTipo: setTipo,
      cambiar: (campo: keyof DatosDelCliente, valor: string) => {
        setDatos((anteriores) => ({ ...anteriores, [campo]: valor }));
      },
      cambiarPosnet: setPosnet,
    }),
    [tipo, datos, posnet],
  );
}

export type ClientePedido = ReturnType<typeof useClientePedido>;
