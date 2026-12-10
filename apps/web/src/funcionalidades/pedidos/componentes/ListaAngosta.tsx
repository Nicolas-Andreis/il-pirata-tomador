import { separarPorEntrega, totalPedido } from '@pirata/dominio';
import { numeroDePedido } from '@pirata/tickets';

import { clases } from '../../../lib/clases.js';
import { formatoPesos } from '../../../lib/formato.js';

import { EnGris } from './ListaPedidos.js';
import { ChipEstado, ChipPago, HoraYReloj } from './Marcas.js';

import type { MedioPago, Pedido } from '@pirata/dominio';

interface PropsAngosta {
  pedidos: readonly Pedido[];
  abierto: string;
  medios: readonly MedioPago[];
  ahora: Date;
  vacio: string;
  alTocar: (pedido: Pedido) => void;
}

/** La lista achicada al costado del detalle. Tocar el pedido abierto lo cierra. */
export function ListaAngosta({ pedidos, abierto, medios, ahora, vacio, alTocar }: PropsAngosta) {
  const nombreMedio = (id: string) => medios.find((medio) => medio.id === id)?.nombre ?? id;
  if (pedidos.length === 0) return <p className="py-8 text-center text-texto-2">{vacio}</p>;
  const { enCurso, entregados, cancelados } = separarPorEntrega(pedidos);
  const lista = (filas: readonly Pedido[], nombre: string) => (
    <ul aria-label={nombre} className="flex flex-col gap-1.5">
      {filas.map((pedido) => (
        <Tarjeta
          key={pedido.id}
          pedido={pedido}
          abierto={abierto}
          ahora={ahora}
          nombreMedio={nombreMedio}
          alTocar={alTocar}
        />
      ))}
    </ul>
  );
  return (
    <div className="flex flex-col gap-1.5">
      {lista(enCurso, 'Pedidos')}
      <EnGris titulo="Entregados" cantidad={entregados.length}>
        {lista(entregados, 'Pedidos entregados')}
      </EnGris>
      <EnGris titulo="Cancelados" cantidad={cancelados.length}>
        {lista(cancelados, 'Pedidos cancelados')}
      </EnGris>
    </div>
  );
}

interface PropsTarjeta {
  pedido: Pedido;
  abierto: string;
  ahora: Date;
  nombreMedio: (id: string) => string;
  alTocar: (pedido: Pedido) => void;
}

function Tarjeta({ pedido, abierto, ahora, nombreMedio, alTocar }: PropsTarjeta) {
  const numero = numeroDePedido(pedido.puesto, pedido.numero);
  return (
    <li>
      <button
        type="button"
        aria-pressed={pedido.id === abierto}
        aria-label={`Abrir ${numero}`}
        onClick={() => {
          alTocar(pedido);
        }}
        className={clases(
          'flex w-full flex-col gap-1.5 rounded-lg border border-borde bg-superficie px-3 py-2 text-left',
          pedido.id === abierto && 'border-oscuro ring-2 ring-oscuro',
        )}
      >
        <span className="flex items-center gap-2">
          <b>{numero}</b>
          <span className="min-w-0 flex-1 truncate">
            {pedido.tipo === 'delivery' ? pedido.cliente.direccion : pedido.cliente.nombre}
          </span>
          <b className="tabular-nums">{formatoPesos(totalPedido(pedido))}</b>
        </span>
        <span className="flex flex-wrap items-center gap-2 text-sm">
          <HoraYReloj pedido={pedido} ahora={ahora} />
          <ChipEstado pedido={pedido} />
          <ChipPago pedido={pedido} nombreMedio={nombreMedio} />
        </span>
      </button>
    </li>
  );
}
