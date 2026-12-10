import { registrarCobro, totalPedido } from '@pirata/dominio';
import { numeroDePedido } from '@pirata/tickets';
import { useState } from 'react';

import { guardarPedido, useBase } from '../../../datos/index.js';
import { clases } from '../../../lib/clases.js';
import { formatoPesos, numeroEscrito } from '../../../lib/formato.js';
import { Boton, Modal, useAvisos } from '../../../ui/index.js';
import { useCobro } from '../hooks/useCobro.js';

import { PagaCon } from './PagaCon.js';

import type { Cobro } from '../hooks/useCobro.js';
import type { MedioPago, Pedido } from '@pirata/dominio';

interface PropsCobro {
  pedido: Pedido;
  medios: readonly MedioPago[];
  /** Al cobrar o al elegir "Cobrar después". */
  alTerminar: () => void;
}

/** Cobro del pedido recién confirmado: medios (pago combinado), "paga con" y vuelto. */
export function VentanaCobro({ pedido, medios, alTerminar }: PropsCobro) {
  const base = useBase();
  const { avisar } = useAvisos();
  const activos = [...medios].filter((medio) => medio.activo).sort((a, b) => a.orden - b.orden);
  const cobro = useCobro(pedido, activos);
  const [guardando, setGuardando] = useState(false);
  const numero = numeroDePedido(pedido.puesto, pedido.numero);

  const cobrar = async () => {
    setGuardando(true);
    try {
      await guardarPedido(base, registrarCobro(pedido, cobro.completos, cobro.pagaCon, activos, new Date()));
      avisar(`Pedido ${numero} cobrado`);
      alTerminar();
    } catch {
      avisar('No se pudo guardar el cobro. Probá de nuevo.', 'error');
      setGuardando(false);
    }
  };

  return (
    <Modal
      abierto
      obligatorio
      alCambiar={() => undefined}
      titulo={`Cobrar ${numero} · ${formatoPesos(totalPedido(pedido))}`}
      acciones={
        <>
          <Boton tamano="grande" onClick={alTerminar}>
            Cobrar después
          </Boton>
          <Boton
            variante="principal"
            tamano="grande"
            disabled={!cobro.listo || guardando}
            onClick={() => void cobrar()}
          >
            Cobrar
          </Boton>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <Medios
          titulo="Medios de pago"
          medios={activos.filter((medio) => !medio.consumoInterno)}
          cobro={cobro}
        />
        <Medios
          titulo="Consumo interno"
          medios={activos.filter((medio) => medio.consumoInterno)}
          cobro={cobro}
          chicos
        />
        {cobro.pagos.length > 0 && <Montos cobro={cobro} activos={activos} />}
        {cobro.efectivo > 0 && <PagaCon cobro={cobro} />}
      </div>
    </Modal>
  );
}

function Medios({
  titulo,
  medios,
  cobro,
  chicos = false,
}: {
  titulo: string;
  medios: readonly MedioPago[];
  cobro: Cobro;
  chicos?: boolean;
}) {
  if (medios.length === 0) return null;
  return (
    <div role="group" aria-label={titulo} className="flex flex-col gap-1.5">
      <span className="text-sm font-semibold text-texto-2">{titulo}</span>
      <div className={clases('grid gap-2', chicos ? 'grid-cols-4' : 'grid-cols-3')}>
        {medios.map((medio) => {
          const elegido = cobro.pagos.some((pago) => pago.medioId === medio.id);
          return (
            <button
              key={medio.id}
              type="button"
              aria-pressed={elegido}
              onClick={() => {
                cobro.alternarMedio(medio.id);
              }}
              className={clases(
                'rounded-lg border border-borde-2 px-2 font-semibold leading-tight',
                chicos ? 'min-h-9 text-sm' : 'min-h-12',
                elegido && 'border-oscuro bg-oscuro text-white',
              )}
            >
              {medio.nombre}
            </button>
          );
        })}
      </div>
    </div>
  );
}

/** Monto de cada medio elegido y lo que falta o sobra. */
function Montos({ cobro, activos }: { cobro: Cobro; activos: readonly MedioPago[] }) {
  const nombre = (medioId: string) => activos.find((medio) => medio.id === medioId)?.nombre ?? medioId;
  return (
    <div className="flex flex-col gap-2 rounded-lg bg-superficie-2 p-3">
      {cobro.pagos.map((pago) => (
        <label key={pago.medioId} className="flex items-center justify-between gap-3">
          <span className="font-semibold">{nombre(pago.medioId)}</span>
          <input
            aria-label={`Monto en ${nombre(pago.medioId)}`}
            inputMode="numeric"
            autoComplete="off"
            className="min-h-10 w-36 rounded-lg border border-borde-2 bg-superficie px-3 text-right tabular-nums outline-none focus:ring-2 focus:ring-foco"
            value={pago.monto ?? ''}
            onChange={(evento) => {
              cobro.cambiarMonto(pago.medioId, numeroEscrito(evento.target.value));
            }}
          />
        </label>
      ))}
      <p
        role="status"
        className={clases('text-right font-bold', cobro.diferencia === 0 ? 'text-verde' : 'text-rojo-texto')}
      >
        {cobro.diferencia === 0
          ? 'Completo'
          : cobro.diferencia > 0
            ? `Falta ${formatoPesos(cobro.diferencia)}`
            : `Sobra ${formatoPesos(-cobro.diferencia)}`}
      </p>
    </div>
  );
}
