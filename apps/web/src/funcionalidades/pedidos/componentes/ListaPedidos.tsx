import {
  faltaCobrar,
  horaDelComentario,
  separarPorEntrega,
  NOMBRE_ESTADO,
  siguienteEstado,
  totalPedido,
} from '@pirata/dominio';
import { numeroDePedido } from '@pirata/tickets';
import { Clock } from 'lucide-react';

import { clases } from '../../../lib/clases.js';
import { formatoPesos } from '../../../lib/formato.js';
import { Boton, Chip, Tabla } from '../../../ui/index.js';

import { ChipEstado, ChipPago, HoraYReloj } from './Marcas.js';

import type { Columna } from '../../../ui/index.js';
import type { MedioPago, Pedido, TipoPedido } from '@pirata/dominio';
import type { ReactNode } from 'react';

interface PropsLista {
  pedidos: readonly Pedido[];
  tipo: TipoPedido;
  medios: readonly MedioPago[];
  ahora: Date;
  vacio: string;
  alAvanzar: (pedido: Pedido) => void;
  alAbrir: (pedido: Pedido) => void;
  alCobrar: (pedido: Pedido) => void;
}

/** Tabla de pedidos de una pestaña: sin productos (se ven al abrir el pedido). */
export function ListaPedidos({
  pedidos,
  tipo,
  medios,
  ahora,
  vacio,
  alAvanzar,
  alAbrir,
  alCobrar,
}: PropsLista) {
  const nombreMedio = (id: string) => medios.find((medio) => medio.id === id)?.nombre ?? id;
  const columnas: Columna<Pedido>[] = [
    {
      titulo: 'Pedido',
      celda: (pedido) => <b className="text-base">{numeroDePedido(pedido.puesto, pedido.numero)}</b>,
    },
    {
      titulo: tipo === 'delivery' ? 'Dirección / teléfono' : 'Cliente',
      celda: (pedido) => <Cliente pedido={pedido} />,
    },
    {
      titulo: 'Estado',
      celda: (pedido) => <ChipEstado pedido={pedido} />,
    },
    { titulo: 'Pago', celda: (pedido) => <ChipPago pedido={pedido} nombreMedio={nombreMedio} /> },
    { titulo: 'Hora · hace', celda: (pedido) => <HoraYReloj pedido={pedido} ahora={ahora} /> },
    {
      titulo: 'Total',
      alinear: 'der',
      celda: (pedido) => (
        <b className={clases('tabular-nums', pedido.cancelado !== undefined && 'text-texto-3 line-through')}>
          {formatoPesos(totalPedido(pedido))}
        </b>
      ),
    },
    {
      titulo: 'Acciones',
      alinear: 'der',
      celda: (pedido) => (
        <span className="flex items-center justify-end gap-2">
          <BotonCobrar pedido={pedido} alCobrar={alCobrar} />
          <EstadoRapido pedido={pedido} alAvanzar={alAvanzar} />
        </span>
      ),
    },
  ];
  const { enCurso, entregados, cancelados } = separarPorEntrega(pedidos);
  const tabla = (filas: readonly Pedido[], textoVacio: string) => (
    <Tabla
      columnas={columnas}
      filas={filas}
      clave={(pedido) => pedido.id}
      alTocarFila={alAbrir}
      nombreFila={(pedido) => `Abrir ${numeroDePedido(pedido.puesto, pedido.numero)}`}
      vacio={
        <p className="rounded-caja border border-dashed border-borde-2 bg-superficie py-10 text-center text-texto-2">
          {textoVacio}
        </p>
      }
    />
  );
  const hayOtros = entregados.length + cancelados.length > 0;
  return (
    <div className="flex flex-col gap-3">
      {(enCurso.length > 0 || !hayOtros) && tabla(enCurso, vacio)}
      <EnGris titulo="Entregados" cantidad={entregados.length}>
        {tabla(entregados, '')}
      </EnGris>
      <EnGris titulo="Cancelados" cantidad={cancelados.length}>
        {tabla(cancelados, '')}
      </EnGris>
    </div>
  );
}

/** Lo que ya no hay que atender: abajo, con subtítulo y en escala de grises para que no distraiga. */
export function EnGris({
  titulo,
  cantidad,
  children,
}: {
  titulo: string;
  cantidad: number;
  children: ReactNode;
}) {
  if (cantidad === 0) return null;
  return (
    <section aria-label={titulo} className="mt-3 flex flex-col gap-2 opacity-70 grayscale">
      <h3 className="text-sm font-semibold uppercase tracking-wide text-texto-2">
        {titulo} ({cantidad})
      </h3>
      {children}
    </section>
  );
}

function Cliente({ pedido }: { pedido: Pedido }) {
  const hora = horaDelComentario(pedido.cliente.comentario);
  return (
    <div className="flex flex-col gap-0.5">
      <b>{pedido.tipo === 'delivery' ? pedido.cliente.direccion : pedido.cliente.nombre}</b>
      {(pedido.tipo === 'delivery' || hora !== null) && (
        <span className="flex items-center gap-2 text-sm text-texto-2">
          {pedido.tipo === 'delivery' && pedido.cliente.telefono}
          {pedido.posnet && <Chip tono="oscuro">POSNET</Chip>}
          {hora !== null && (
            <Chip tono="azul">
              <Clock size={13} aria-hidden />
              {hora}
            </Chip>
          )}
        </span>
      )}
    </div>
  );
}

function EstadoRapido({ pedido, alAvanzar }: { pedido: Pedido; alAvanzar: (pedido: Pedido) => void }) {
  const siguiente = siguienteEstado(pedido);
  if (siguiente === null) return null;
  return (
    <Boton
      variante="oscuro"
      className="min-h-9 px-3"
      aria-label={`Pasar ${numeroDePedido(pedido.puesto, pedido.numero)} a ${NOMBRE_ESTADO[siguiente]}`}
      onClick={(evento) => {
        evento.stopPropagation();
        alAvanzar(pedido);
      }}
    >
      → {NOMBRE_ESTADO[siguiente]}
    </Boton>
  );
}

/** Cobrar desde la fila, mientras falte cobrar. No abre el detalle. */
function BotonCobrar({ pedido, alCobrar }: { pedido: Pedido; alCobrar: (pedido: Pedido) => void }) {
  if (!faltaCobrar(pedido)) return null;
  return (
    <Boton
      variante="principal"
      className="min-h-9 px-3"
      aria-label={`Cobrar ${numeroDePedido(pedido.puesto, pedido.numero)}`}
      onClick={(evento) => {
        evento.stopPropagation();
        alCobrar(pedido);
      }}
    >
      Cobrar
    </Boton>
  );
}
