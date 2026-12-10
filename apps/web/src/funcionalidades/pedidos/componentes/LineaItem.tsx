import { aceptaAdicionales, nombreDelItem, totalItem } from '@pirata/dominio';
import { MessageSquare, Minus, Plus, Trash2, X } from 'lucide-react';
import { useState } from 'react';

import { formatoPesos } from '../../../lib/formato.js';
import { Boton } from '../../../ui/index.js';

import { SelectorAdicionales } from './SelectorAdicionales.js';

import type { CargaPedido } from '../hooks/useCargaPedido.js';
import type { Item, Producto } from '@pirata/dominio';

interface PropsLinea {
  item: Item;
  adicionales: readonly Extract<Producto, { precio: unknown }>[];
  carga: CargaPedido;
}

const ADICIONAL_SIN_NOMBRE = /^(1\/2 )?adicional$/i;

/** Un renglón del pedido: cantidad −/+, nombre, adicionales, precio y quitar. */
export function LineaItem({ item, adicionales, carga }: PropsLinea) {
  const [eligiendo, setEligiendo] = useState(false);
  const [anotando, setAnotando] = useState(false);
  const nombre = nombreDelItem(item);
  return (
    <li className="flex items-start gap-3 border-b border-borde py-2.5">
      <div className="flex items-center rounded-lg border border-borde-2">
        <button
          type="button"
          className="grid size-9 place-items-center text-texto-2 hover:bg-fondo"
          aria-label={`Uno menos de ${nombre}`}
          onClick={() => {
            carga.cambiarCantidad(item.uid, -1);
          }}
        >
          <Minus size={16} aria-hidden />
        </button>
        <span className="w-7 text-center font-bold tabular-nums">{item.cantidad}</span>
        <button
          type="button"
          className="grid size-9 place-items-center text-texto-2 hover:bg-fondo"
          aria-label={`Uno más de ${nombre}`}
          onClick={() => {
            carga.cambiarCantidad(item.uid, 1);
          }}
        >
          <Plus size={16} aria-hidden />
        </button>
      </div>
      <div className="min-w-0 flex-1 pt-1.5">
        <p className="font-semibold">{nombre}</p>
        {item.adicionales.map((adicional, posicion) => (
          <p
            key={`${adicional.productoId}-${String(posicion)}`}
            className="flex items-center gap-1 text-sm text-texto-2"
          >
            + {adicional.nombre} {formatoPesos(adicional.precio)}
            <button
              type="button"
              className="grid size-6 place-items-center rounded hover:bg-fondo"
              aria-label={`Quitar ${adicional.nombre}`}
              onClick={() => {
                carga.quitarAdicional(item.uid, posicion);
              }}
            >
              <X size={14} aria-hidden />
            </button>
          </p>
        ))}
        {anotando ? (
          <NotaEnCarga
            nombre={nombre}
            nota={item.nota ?? ''}
            alTerminar={(nota) => {
              carga.cambiarNota(item.uid, nota);
              setAnotando(false);
            }}
          />
        ) : (
          item.nota !== undefined && (
            <button
              type="button"
              aria-label={`Cambiar nota de ${nombre}`}
              className="flex items-center gap-1 text-left text-sm font-semibold text-ambar hover:underline"
              onClick={() => {
                setAnotando(true);
              }}
            >
              <MessageSquare size={14} aria-hidden /> {item.nota}
            </button>
          )
        )}
        <div className="flex gap-4">
          {aceptaAdicionales(item) &&
            (eligiendo ? (
              <SelectorAdicionales
                adicionales={adicionales}
                alElegir={(adicional) => {
                  carga.agregarAdicional(item.uid, adicional);
                  setEligiendo(false);
                  // "Adicional" a secas no dice de qué: se pide la nota enseguida.
                  if (ADICIONAL_SIN_NOMBRE.test(adicional.nombre)) setAnotando(true);
                }}
                alCerrar={() => {
                  setEligiendo(false);
                }}
              />
            ) : (
              <button
                type="button"
                className="text-sm font-semibold text-azul hover:underline"
                onClick={() => {
                  setEligiendo(true);
                }}
              >
                + Adicional
              </button>
            ))}
          {!anotando && item.nota === undefined && (
            <button
              type="button"
              aria-label={`Nota para ${nombre}`}
              className="text-sm font-semibold text-azul hover:underline"
              onClick={() => {
                setAnotando(true);
              }}
            >
              + Nota
            </button>
          )}
        </div>
      </div>
      <span className="pt-1.5 font-semibold tabular-nums">{formatoPesos(totalItem(item))}</span>
      <Boton
        variante="fantasma"
        tamano="icono"
        aria-label={`Quitar ${nombre}`}
        onClick={() => {
          carga.quitar(item.uid);
        }}
      >
        <Trash2 size={18} aria-hidden />
      </Boton>
    </li>
  );
}

/** Campo de la nota: Enter o salir del campo la guarda; vacía la saca; Esc deja la que estaba. */
function NotaEnCarga({
  nombre,
  nota,
  alTerminar,
}: {
  nombre: string;
  nota: string;
  alTerminar: (nota: string) => void;
}) {
  const [texto, setTexto] = useState(nota);
  return (
    <input
      autoFocus
      aria-label={`Nota para ${nombre}`}
      placeholder="Ej.: adicional jamón, sin aceitunas"
      autoComplete="off"
      className="my-1 min-h-9 w-full rounded-lg border border-borde-2 px-2 text-sm outline-none focus:ring-2 focus:ring-foco"
      value={texto}
      onChange={(evento) => {
        setTexto(evento.target.value);
      }}
      onBlur={() => {
        alTerminar(texto);
      }}
      onKeyDown={(evento) => {
        if (evento.key === 'Enter') alTerminar(texto);
        if (evento.key === 'Escape') alTerminar(nota);
      }}
    />
  );
}
