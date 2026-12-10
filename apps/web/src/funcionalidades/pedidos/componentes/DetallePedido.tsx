import {
  calcularVuelto,
  efectivoDelCobro,
  envioCobrado,
  estadoPago,
  montoDescuento,
  NOMBRE_ESTADO,
  nombreDelItem,
  pendienteDeCobro,
  siguienteEstado,
  subtotal,
  totalItem,
  totalPedido,
} from '@pirata/dominio';
import { numeroDePedido } from '@pirata/tickets';
import { Bike, Pencil, Printer, ShoppingBag, Trash2, X } from 'lucide-react';

import { clases } from '../../../lib/clases.js';
import { formatoHora, formatoPesos } from '../../../lib/formato.js';
import { Boton, Chip } from '../../../ui/index.js';

import { ChipEstado, HoraYReloj } from './Marcas.js';

import type { MedioPago, Pedido } from '@pirata/dominio';
import type { ReactNode } from 'react';

interface PropsDetalle {
  pedido: Pedido;
  medios: readonly MedioPago[];
  ahora: Date;
  alCerrar: () => void;
  alAvanzar: (pedido: Pedido) => void;
  alCobrar: (pedido: Pedido) => void;
  alEditar: (pedido: Pedido) => void;
  alCancelar: (pedido: Pedido) => void;
  alImprimir: (pedido: Pedido) => void;
}

/** Todo el pedido: cliente, productos, totales, pago e historial. */
export function DetallePedido({
  pedido,
  medios,
  ahora,
  alCerrar,
  alAvanzar,
  alCobrar,
  alEditar,
  alCancelar,
  alImprimir,
}: PropsDetalle) {
  const numero = numeroDePedido(pedido.puesto, pedido.numero);
  const cancelado = pedido.cancelado !== undefined;
  const siguiente = siguienteEstado(pedido);
  return (
    <article
      aria-label={`Pedido ${numero}`}
      className="flex flex-col gap-4 rounded-caja border border-borde bg-superficie p-5"
    >
      <header className="flex items-center gap-3">
        <h2 className="text-2xl font-bold">{numero}</h2>
        {pedido.tipo === 'delivery' ? (
          <Chip tono="ambar">
            <Bike size={14} aria-hidden /> Delivery
          </Chip>
        ) : (
          <Chip tono="azul">
            <ShoppingBag size={14} aria-hidden /> Mostrador
          </Chip>
        )}
        <ChipEstado pedido={pedido} />
        {pedido.modificadoEn !== undefined && <Chip tono="oscuro">Modificado</Chip>}
        <span className="ml-auto">
          <HoraYReloj pedido={pedido} ahora={ahora} />
        </span>
        {!cancelado && (
          <>
            <Boton
              variante="fantasma"
              tamano="icono"
              aria-label={`Reimprimir ${numero}`}
              onClick={() => {
                alImprimir(pedido);
              }}
            >
              <Printer size={18} />
            </Boton>
            <Boton
              variante="fantasma"
              tamano="icono"
              aria-label={`Editar ${numero}`}
              onClick={() => {
                alEditar(pedido);
              }}
            >
              <Pencil size={18} />
            </Boton>
            <Boton
              variante="peligro"
              tamano="icono"
              aria-label={`Cancelar ${numero}`}
              onClick={() => {
                alCancelar(pedido);
              }}
            >
              <Trash2 size={18} />
            </Boton>
          </>
        )}
        <Boton variante="fantasma" tamano="icono" aria-label="Cerrar detalle" onClick={alCerrar}>
          <X size={18} />
        </Boton>
      </header>

      {pedido.cancelado !== undefined && (
        <p role="alert" className="rounded-lg bg-rojo-fondo px-3 py-2 font-semibold text-rojo-texto">
          Cancelado{pedido.cancelado.motivo ? `: ${pedido.cancelado.motivo}` : ''}. No suma en la caja.
        </p>
      )}

      <Bloque titulo="Cliente">
        <dl className="grid grid-cols-[110px_1fr] gap-x-3 gap-y-1">
          {pedido.tipo === 'delivery' ? (
            <>
              <Dato nombre="Dirección" valor={pedido.cliente.direccion} />
              <Dato nombre="Teléfono" valor={pedido.cliente.telefono} />
            </>
          ) : (
            <Dato nombre="Nombre" valor={pedido.cliente.nombre} />
          )}
          <Dato nombre="Comentario" valor={pedido.cliente.comentario} />
          {pedido.posnet && <Dato nombre="Posnet" valor="Llevar posnet" />}
        </dl>
      </Bloque>

      <Bloque titulo="Productos">
        <ul aria-label="Productos" className="flex flex-col gap-1.5">
          {pedido.items.map((item) => (
            <li key={item.uid} className="flex gap-3">
              <span className="w-8 font-bold tabular-nums">{item.cantidad}×</span>
              <span className="flex-1">
                {nombreDelItem(item)}
                {item.nota !== undefined && (
                  <span className="block text-sm font-semibold text-ambar">{item.nota}</span>
                )}
                {item.adicionales.map((adicional, posicion) => (
                  <span
                    key={`${adicional.productoId}-${String(posicion)}`}
                    className="block text-sm text-texto-2"
                  >
                    + {adicional.nombre} ({formatoPesos(adicional.precio)})
                  </span>
                ))}
              </span>
              <span className="tabular-nums">{formatoPesos(totalItem(item))}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 flex flex-col gap-1 border-t border-borde pt-2">
          <Renglon nombre="Subtotal" monto={subtotal(pedido.items)} />
          {pedido.descuento.tipo !== 'ninguno' && (
            <Renglon
              nombre={`Descuento ${pedido.descuento.nombre}${pedido.descuento.tipo === 'porcentaje' ? ` ${String(pedido.descuento.valor)} %` : ''}`}
              monto={montoDescuento(pedido.descuento, pedido.items)}
              restar
            />
          )}
          {pedido.tipo === 'delivery' && (
            <Renglon
              nombre="Envío"
              monto={envioCobrado(pedido)}
              texto={pedido.envio === 0 ? 'Sin cargo' : undefined}
            />
          )}
          <Renglon nombre="Total" monto={totalPedido(pedido)} grande />
        </dl>
      </Bloque>

      {!cancelado && <Pago pedido={pedido} medios={medios} alCobrar={alCobrar} />}

      {siguiente !== null && (
        <Boton
          variante="oscuro"
          className="self-start"
          onClick={() => {
            alAvanzar(pedido);
          }}
        >
          Marcar como {NOMBRE_ESTADO[siguiente].toLowerCase()} →
        </Boton>
      )}

      <details className="rounded-lg border border-borde px-3 py-2">
        <summary className="cursor-pointer font-semibold">Historial ({pedido.historial.length})</summary>
        <ol className="mt-2 flex flex-col gap-1">
          {pedido.historial.map((entrada, posicion) => (
            <li key={`${entrada.en}-${String(posicion)}`} className="flex gap-3 text-sm">
              <span className="tabular-nums text-texto-2">{formatoHora(entrada.en)}</span>
              {entrada.texto}
            </li>
          ))}
        </ol>
      </details>
    </article>
  );
}

function Pago({
  pedido,
  medios,
  alCobrar,
}: {
  pedido: Pedido;
  medios: readonly MedioPago[];
  alCobrar: (pedido: Pedido) => void;
}) {
  const total = totalPedido(pedido);
  const estado = estadoPago(total, pedido.pagos);
  const nombre = (id: string) => medios.find((medio) => medio.id === id)?.nombre ?? id;
  const efectivo = efectivoDelCobro(pedido.pagos, medios);
  const vuelto =
    pedido.pagaCon !== undefined && efectivo > 0 ? calcularVuelto(pedido.pagaCon, efectivo) : null;
  return (
    <Bloque titulo="Pago">
      {estado === 'sin_pago' ? (
        <Chip tono="ambar">A COBRAR</Chip>
      ) : (
        <dl className="flex flex-col gap-1">
          {pedido.pagos.map((pago) => (
            <Renglon key={pago.medioId} nombre={nombre(pago.medioId)} monto={pago.monto} />
          ))}
          {vuelto?.tipo === 'vuelto' && pedido.pagaCon !== undefined && (
            <>
              <Renglon nombre="Paga con" monto={pedido.pagaCon} />
              <Renglon nombre="Vuelto" monto={vuelto.monto} />
            </>
          )}
          {estado === 'incompleto' && (
            <Renglon nombre="Falta cobrar" monto={pendienteDeCobro(total, pedido.pagos)} />
          )}
        </dl>
      )}
      <Boton
        className="mt-3"
        variante={estado === 'pagado' ? 'normal' : 'principal'}
        onClick={() => {
          alCobrar(pedido);
        }}
      >
        {estado === 'pagado' ? 'Cambiar cobro' : 'Cobrar'}
      </Boton>
    </Bloque>
  );
}

function Bloque({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section aria-label={titulo} className="border-t border-borde pt-3">
      <h3 className="mb-2 text-sm font-semibold uppercase tracking-wide text-texto-3">{titulo}</h3>
      {children}
    </section>
  );
}

function Dato({ nombre, valor }: { nombre: string; valor: string | undefined }) {
  if (valor === undefined || valor === '') return null;
  return (
    <>
      <dt className="text-texto-2">{nombre}</dt>
      <dd className="font-semibold">{valor}</dd>
    </>
  );
}

function Renglon({
  nombre,
  monto,
  texto,
  restar = false,
  grande = false,
}: {
  nombre: string;
  monto: number;
  texto?: string | undefined;
  restar?: boolean;
  grande?: boolean;
}) {
  return (
    <div className={clases('flex justify-between', grande && 'text-xl font-bold')}>
      <dt>{nombre}</dt>
      <dd className="tabular-nums">{texto ?? `${restar ? '− ' : ''}${formatoPesos(monto)}`}</dd>
    </div>
  );
}
