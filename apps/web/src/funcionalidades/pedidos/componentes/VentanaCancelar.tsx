import { cancelarPedido, totalPagado } from '@pirata/dominio';
import { numeroDePedido } from '@pirata/tickets';
import { useState } from 'react';

import { guardarPedido, useBase } from '../../../datos/index.js';
import { formatoPesos } from '../../../lib/formato.js';
import { Boton, CampoTexto, Modal, useAvisos } from '../../../ui/index.js';

import type { Pedido } from '@pirata/dominio';

/** Pregunta antes de cancelar. El pedido no se borra: queda tachado, con el motivo. */
export function VentanaCancelar({ pedido, alTerminar }: { pedido: Pedido; alTerminar: () => void }) {
  const base = useBase();
  const { avisar } = useAvisos();
  const [motivo, setMotivo] = useState('');
  const [guardando, setGuardando] = useState(false);
  const numero = numeroDePedido(pedido.puesto, pedido.numero);
  const cobrado = totalPagado(pedido.pagos);

  const cancelar = async () => {
    setGuardando(true);
    try {
      await guardarPedido(base, cancelarPedido(pedido, motivo, new Date()));
      avisar(`Pedido ${numero} cancelado`);
      alTerminar();
    } catch {
      avisar('No se pudo cancelar el pedido. Probá de nuevo.', 'error');
      setGuardando(false);
    }
  };

  return (
    <Modal
      abierto
      alCambiar={(abierto) => {
        if (!abierto) alTerminar();
      }}
      titulo={`¿Desea cancelar el pedido ${numero}?`}
      acciones={
        <>
          <Boton onClick={alTerminar}>No, volver</Boton>
          <Boton variante="principal" disabled={guardando} onClick={() => void cancelar()}>
            Sí, cancelar pedido
          </Boton>
        </>
      }
    >
      <div className="flex flex-col gap-3">
        {cobrado > 0 && (
          <p role="alert" className="rounded-lg bg-rojo-fondo px-3 py-2 font-semibold text-rojo-texto">
            Ya se cobraron {formatoPesos(cobrado)}: hay que devolverlos.
          </p>
        )}
        <CampoTexto
          etiqueta="Motivo (opcional)"
          value={motivo}
          autoComplete="off"
          onChange={(evento) => {
            setMotivo(evento.target.value);
          }}
        />
      </div>
    </Modal>
  );
}
