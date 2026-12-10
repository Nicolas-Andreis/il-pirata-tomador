import {
  colorReloj,
  estadoPago,
  minutosDesde,
  muestraReloj,
  NOMBRE_ESTADO,
  pendienteDeCobro,
  totalPedido,
} from '@pirata/dominio';
import { Clock } from 'lucide-react';

import { clases } from '../../../lib/clases.js';
import { formatoHora, formatoPesos } from '../../../lib/formato.js';
import { Chip } from '../../../ui/index.js';

import type { TonoChip } from '../../../ui/index.js';
import type { EstadoPedido, Pedido } from '@pirata/dominio';

const TONO_ESTADO: Record<EstadoPedido, TonoChip> = {
  en_cocina: 'ambar',
  listo: 'azul',
  en_camino: 'azul',
  entregado: 'verde',
};

const COLOR_RELOJ = { gris: 'text-texto-3', ambar: 'text-ambar', rojo: 'text-rojo-texto' } as const;

/** Estado del pedido (o Cancelado). */
export function ChipEstado({ pedido }: { pedido: Pedido }) {
  return pedido.cancelado === undefined ? (
    <Chip tono={TONO_ESTADO[pedido.estado]}>{NOMBRE_ESTADO[pedido.estado]}</Chip>
  ) : (
    <Chip tono="rojo">Cancelado</Chip>
  );
}

/** A COBRAR, los medios con que se pagó o lo que falta. */
export function ChipPago({ pedido, nombreMedio }: { pedido: Pedido; nombreMedio: (id: string) => string }) {
  if (pedido.cancelado !== undefined) return <span className="text-texto-3">—</span>;
  const total = totalPedido(pedido);
  switch (estadoPago(total, pedido.pagos)) {
    case 'pagado':
      return <Chip tono="verde">{pedido.pagos.map((pago) => nombreMedio(pago.medioId)).join(' + ')}</Chip>;
    case 'sin_pago':
      return <Chip tono="ambar">A COBRAR</Chip>;
    case 'incompleto':
      return <Chip tono="rojo">Falta {formatoPesos(pendienteDeCobro(total, pedido.pagos))}</Chip>;
    case 'excedido':
      return <Chip tono="rojo">Pago de más</Chip>;
  }
}

/** Hora en que se tomó y "15 min" con el color del reloj (sin reloj si se entregó o se canceló). */
export function HoraYReloj({ pedido, ahora }: { pedido: Pedido; ahora: Date }) {
  const minutos = minutosDesde(pedido.creadoEn, ahora);
  return (
    <span className="flex items-center gap-2 tabular-nums">
      <span className="text-texto-2">{formatoHora(pedido.creadoEn)}</span>
      {muestraReloj(pedido) && (
        <span className={clases('flex items-center gap-1 font-semibold', COLOR_RELOJ[colorReloj(minutos)])}>
          <Clock size={14} aria-hidden />
          {minutos} min
        </span>
      )}
    </span>
  );
}
