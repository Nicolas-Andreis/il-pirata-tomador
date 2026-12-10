import { DENOMINACIONES_POR_DEFECTO, esquemaConteo, totalBilletes, totalTickets } from '@pirata/dominio';
import { X } from 'lucide-react';
import { useState } from 'react';

import { formatoNumero, formatoPesos, numeroEscrito } from '../../../lib/formato.js';
import { Boton, Modal } from '../../../ui/index.js';

import { Diferencia } from './Diferencia.js';

import type { Conteo, MedioPago } from '@pirata/dominio';

const VACIO = { billetes: {}, otros: 0, tickets: [] };

interface PropsConteo {
  medio: MedioPago;
  conteo: Conteo | undefined;
  esperado: number;
  /** Guarda el conteo y su total (que pasa a la columna Contado). */
  alGuardar: (conteo: Conteo, total: number) => void;
  alCerrar: () => void;
}

/** Conteo de un medio: billetes por denominación (efectivo) o el monto de cada cupón (posnet). */
export function VentanaConteo({ medio, conteo, esperado, alGuardar, alCerrar }: PropsConteo) {
  const [actual, setActual] = useState<Conteo>(() => conteo ?? esquemaConteo.parse(VACIO));
  const [monto, setMonto] = useState('');
  const billetes = medio.conteo === 'billetes';
  const total = billetes ? totalBilletes(actual) : totalTickets(actual);
  const armar = (cambios: Partial<Conteo>) => esquemaConteo.parse({ ...actual, ...cambios });
  const cerrar = () => {
    alGuardar(actual, total);
    alCerrar();
  };
  const agregarTicket = () => {
    const valor = numeroEscrito(monto);
    if (valor === null || valor === 0) return;
    setActual(armar({ tickets: [...actual.tickets, valor] as Conteo['tickets'] }));
    setMonto('');
  };
  return (
    <Modal
      abierto
      alCambiar={(abierto) => {
        if (!abierto) cerrar();
      }}
      titulo={billetes ? `Billetes · ${medio.nombre}` : `Tickets de posnet · ${medio.nombre}`}
      acciones={
        <>
          <Boton
            className="mr-auto"
            onClick={() => {
              setActual(esquemaConteo.parse(VACIO));
            }}
          >
            Limpiar
          </Boton>
          <Boton variante="principal" onClick={cerrar}>
            Listo
          </Boton>
        </>
      }
    >
      {billetes ? (
        // Se lee de arriba a abajo y sigue en la segunda columna (de mayor a menor).
        <div
          className="grid grid-flow-col gap-x-6 gap-y-2"
          style={{
            gridTemplateRows: `repeat(${String(Math.ceil(DENOMINACIONES_POR_DEFECTO.length / 2))}, auto)`,
          }}
        >
          {DENOMINACIONES_POR_DEFECTO.map((denominacion) => {
            const cantidad = actual.billetes[String(denominacion)] ?? 0;
            return (
              <label key={denominacion} className="flex items-center justify-between gap-3">
                <span className="font-semibold tabular-nums">{formatoPesos(denominacion)}</span>
                <input
                  aria-label={`Billetes de ${formatoPesos(denominacion)}`}
                  inputMode="numeric"
                  placeholder="0"
                  value={cantidad === 0 ? '' : String(cantidad)}
                  onChange={(evento) => {
                    const { [String(denominacion)]: _sacado, ...resto } = actual.billetes;
                    const nueva = numeroEscrito(evento.target.value) ?? 0;
                    setActual(
                      armar({ billetes: nueva === 0 ? resto : { ...resto, [String(denominacion)]: nueva } }),
                    );
                  }}
                  className="min-h-10 w-20 rounded-lg border border-borde-2 px-3 text-right tabular-nums"
                />
              </label>
            );
          })}
        </div>
      ) : null}
      {billetes ? null : (
        <div className="flex flex-col gap-3">
          <div className="flex gap-2">
            <input
              aria-label="Monto del ticket"
              inputMode="numeric"
              placeholder="$ monto del ticket"
              value={monto}
              autoFocus
              onChange={(evento) => {
                const valor = numeroEscrito(evento.target.value);
                setMonto(valor === null ? '' : formatoNumero(valor));
              }}
              onKeyDown={(evento) => {
                if (evento.key === 'Enter') agregarTicket();
              }}
              className="min-h-10 flex-1 rounded-lg border border-borde-2 px-3 tabular-nums"
            />
            <Boton variante="oscuro" onClick={agregarTicket}>
              Agregar
            </Boton>
          </div>
          {actual.tickets.length === 0 ? (
            <p className="py-2 text-sm text-texto-3">Todavía no cargaste tickets.</p>
          ) : (
            <ol aria-label="Tickets cargados" className="flex max-h-60 flex-col overflow-auto">
              {actual.tickets.map((ticket, indice) => (
                // Los cupones pueden repetir monto: la clave es el lugar en la lista.
                <li key={indice} className="flex items-center gap-3 border-b border-borde py-1.5">
                  <span className="w-8 text-texto-3">#{indice + 1}</span>
                  <b className="flex-1 tabular-nums">{formatoPesos(ticket)}</b>
                  <Boton
                    variante="fantasma"
                    tamano="icono"
                    aria-label={`Quitar ticket ${String(indice + 1)}`}
                    onClick={() => {
                      setActual(armar({ tickets: actual.tickets.filter((_, otro) => otro !== indice) }));
                    }}
                  >
                    <X size={16} />
                  </Boton>
                </li>
              ))}
            </ol>
          )}
        </div>
      )}
      <div className="mt-4 flex items-baseline justify-between border-t border-borde pt-3 text-2xl font-extrabold">
        <span>
          {billetes
            ? 'Total contado'
            : `${String(actual.tickets.length)} ${actual.tickets.length === 1 ? 'ticket' : 'tickets'}`}
        </span>
        <span aria-label="Total contado" className="tabular-nums">
          {formatoPesos(total)}
        </span>
      </div>
      <div className="mt-1 flex justify-between text-sm">
        <span className="text-texto-3">Esperado {formatoPesos(esperado)}</span>
        <Diferencia monto={total - esperado} />
      </div>
    </Modal>
  );
}
