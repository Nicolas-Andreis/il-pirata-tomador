import { armarPedido, editarPedido, faltaParaConfirmar, resumenCambios } from '@pirata/dominio';
import { numeroDePedido } from '@pirata/tickets';
import { useState } from 'react';

import { guardarPedido, guardarPedidoNuevo, useBase, usePuesto, useTurno } from '../../../datos/index.js';
import { useAvisos } from '../../../ui/index.js';

import type { CargaPedido } from './useCargaPedido.js';
import type { ClientePedido } from './useClientePedido.js';
import type { TotalesPedido } from './useTotalesPedido.js';
import type { EdicionPedido, NombreTurno, Pedido, Turno } from '@pirata/dominio';

interface Partes {
  carga: CargaPedido;
  cliente: ClientePedido;
  totales: TotalesPedido;
  /** Al editar: el pedido como estaba guardado. */
  editando?: Pedido | undefined;
  /** Pedido guardado: el editor sigue abierto, con Cobrar e Imprimir pedido. */
  alConfirmar: (pedido: Pedido) => void;
}

/**
 * Confirmar: revisa que no falte nada, pide abrir el turno si no hay uno abierto
 * y guarda el pedido en la PC con el próximo número del puesto. Al editar, guarda los cambios con el mismo número.
 */
export function useConfirmarPedido({ carga, cliente, totales, editando, alConfirmar }: Partes) {
  const base = useBase();
  const { puesto } = usePuesto();
  const { turno, abrir } = useTurno();
  const { avisar } = useAvisos();
  const [intentado, setIntentado] = useState(false);
  const [pidiendoTurno, setPidiendoTurno] = useState(false);
  const [guardando, setGuardando] = useState(false);

  const faltan = [
    ...faltaParaConfirmar(cliente.tipo, cliente.datos, carga.items),
    ...(puesto === null && editando === undefined ? ['Elegí el puesto de esta PC en Ajustes'] : []),
  ];

  const edicion: EdicionPedido = {
    tipo: cliente.tipo,
    cliente: cliente.datos,
    posnet: cliente.posnet,
    items: carga.items,
    descuento: totales.descuento,
    envio: totales.envio,
  };
  /** Hay algo sin guardar: un pedido nuevo, o cambios sobre el guardado. */
  const pendiente = editando === undefined || resumenCambios(editando, edicion).length > 0;

  const guardar = async (enTurno: Turno) => {
    if (puesto === null) return;
    setGuardando(true);
    try {
      const pedido = await guardarPedidoNuevo(base, enTurno.id, (numero) =>
        armarPedido({
          id: crypto.randomUUID(),
          turnoId: enTurno.id,
          numero,
          puesto: puesto.codigo,
          tipo: cliente.tipo,
          cliente: cliente.datos,
          posnet: cliente.posnet,
          items: carga.items,
          descuento: totales.descuento,
          envio: totales.envio,
          ahora: new Date(),
        }),
      );
      avisar(`Pedido ${numeroDePedido(pedido.puesto, pedido.numero)} guardado`);
      alConfirmar(pedido);
    } catch {
      avisar('No se pudo guardar el pedido. Probá de nuevo.', 'error');
    }
    setGuardando(false);
  };

  const guardarCambios = async (original: Pedido) => {
    const numero = numeroDePedido(original.puesto, original.numero);
    const editado = editarPedido(original, edicion, new Date());
    if (editado === null) return;
    setGuardando(true);
    try {
      await guardarPedido(base, editado);
      avisar(`Pedido ${numero} modificado`);
      alConfirmar(editado);
    } catch {
      avisar('No se pudieron guardar los cambios. Probá de nuevo.', 'error');
    }
    setGuardando(false);
  };

  return {
    editando: editando !== undefined,
    pendiente,
    /** Lo que falta, solo después de intentar confirmar (no se marca nada mientras se carga). */
    faltan: intentado ? faltan : [],
    guardando,
    pidiendoTurno,
    confirmar: () => {
      setIntentado(true);
      if (!pendiente) return;
      if (faltan.length > 0 || guardando) return;
      if (editando !== undefined) {
        void guardarCambios(editando);
        return;
      }
      if (turno === null) setPidiendoTurno(true);
      else void guardar(turno);
    },
    abrirTurnoYGuardar: async (nombre: NombreTurno) => {
      setPidiendoTurno(false);
      await guardar(await abrir(nombre));
    },
    dejarDePedirTurno: () => {
      setPidiendoTurno(false);
    },
  };
}

export type ConfirmacionPedido = ReturnType<typeof useConfirmarPedido>;
