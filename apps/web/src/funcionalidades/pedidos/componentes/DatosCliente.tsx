import { horaDelComentario } from '@pirata/dominio';
import { Bike, Clock, MapPin, Pencil, ShoppingBag } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { clases } from '../../../lib/clases.js';
import { Boton, CampoTexto, Chip } from '../../../ui/index.js';

import type { ClientePedido } from '../hooks/useClientePedido.js';
import type { TipoPedido } from '@pirata/dominio';

const TIPOS: { tipo: TipoPedido; nombre: string; icono: typeof Bike }[] = [
  { tipo: 'mostrador', nombre: 'Mostrador', icono: ShoppingBag },
  { tipo: 'delivery', nombre: 'Delivery', icono: Bike },
];

/**
 * Tipo de pedido y datos del cliente. Con productos cargados y los datos completos
 * se achican a una línea; "Datos" los vuelve a abrir.
 */
export function DatosCliente({ cliente, hayProductos }: { cliente: ClientePedido; hayProductos: boolean }) {
  const [abiertos, setAbiertos] = useState(false);
  const primerCampo = useRef<HTMLInputElement>(null);
  const { tipo, datos } = cliente;
  const achicados = hayProductos && cliente.completos && !abiertos;

  useEffect(() => {
    primerCampo.current?.focus();
  }, [tipo]);

  return (
    <div className="flex flex-col gap-3 border-b border-borde px-4 py-3">
      <div
        role="radiogroup"
        aria-label="Tipo de pedido"
        className="grid grid-cols-2 gap-1 rounded-[10px] bg-fondo p-1"
      >
        {TIPOS.map(({ tipo: opcion, nombre, icono: Icono }) => (
          <button
            key={opcion}
            type="button"
            role="radio"
            aria-checked={tipo === opcion}
            onClick={() => {
              cliente.cambiarTipo(opcion);
            }}
            className={clases(
              'flex min-h-10 items-center justify-center gap-2 rounded-lg font-semibold text-texto-2',
              tipo === opcion && 'bg-superficie text-texto shadow-suave',
            )}
          >
            <Icono size={18} aria-hidden />
            {nombre}
          </button>
        ))}
      </div>

      {achicados ? (
        <Resumen
          cliente={cliente}
          alEditar={() => {
            setAbiertos(true);
          }}
        />
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-2">
          {tipo === 'mostrador' ? (
            <>
              <CampoTexto
                ref={primerCampo}
                className="col-span-2"
                etiqueta="Nombre"
                obligatorio
                placeholder="¿A nombre de quién?"
                value={datos.nombre}
                onChange={(evento) => {
                  cliente.cambiar('nombre', evento.target.value);
                }}
              />
              <CampoTexto
                className="col-span-2"
                etiqueta="Comentario"
                placeholder="Horario, aclaraciones…"
                value={datos.comentario}
                onChange={(evento) => {
                  cliente.cambiar('comentario', evento.target.value);
                }}
              />
            </>
          ) : (
            <>
              <CampoTexto
                ref={primerCampo}
                className="col-span-2"
                etiqueta="Dirección"
                obligatorio
                placeholder="Calle y número"
                value={datos.direccion}
                onChange={(evento) => {
                  cliente.cambiar('direccion', evento.target.value);
                }}
              />
              <CampoTexto
                etiqueta="Teléfono"
                obligatorio
                inputMode="tel"
                placeholder="291 …"
                value={datos.telefono}
                onChange={(evento) => {
                  cliente.cambiar('telefono', evento.target.value);
                }}
              />
              <CampoTexto
                etiqueta="Comentario"
                placeholder="Timbre, horario…"
                value={datos.comentario}
                onChange={(evento) => {
                  cliente.cambiar('comentario', evento.target.value);
                }}
              />
              <label className="col-span-2 flex items-center gap-2 font-semibold">
                <input
                  type="checkbox"
                  className="size-5 accent-oscuro"
                  checked={cliente.posnet}
                  onChange={(evento) => {
                    cliente.cambiarPosnet(evento.target.checked);
                  }}
                />
                Posnet
              </label>
            </>
          )}
          {hayProductos && cliente.completos && (
            <Boton
              variante="fantasma"
              className="col-span-2 justify-self-end"
              onClick={() => {
                setAbiertos(false);
              }}
            >
              Listo
            </Boton>
          )}
        </div>
      )}
    </div>
  );
}

/** Los datos achicados: nombre (mostrador) o dirección (delivery) y, abajo, teléfono y comentario. */
function Resumen({ cliente, alEditar }: { cliente: ClientePedido; alEditar: () => void }) {
  const { tipo, datos } = cliente;
  const hora = horaDelComentario(datos.comentario);
  const Icono = tipo === 'delivery' ? MapPin : ShoppingBag;
  const abajo = [tipo === 'delivery' ? datos.telefono : '', datos.comentario]
    .map((texto) => texto.trim())
    .filter((texto) => texto !== '')
    .join(' · ');
  return (
    <div aria-label="Datos del cliente" role="group" className="flex items-center gap-3">
      <Icono size={18} className="shrink-0 text-texto-3" aria-hidden />
      <div className="min-w-0 flex-1">
        <b className="block truncate">{tipo === 'mostrador' ? datos.nombre : datos.direccion}</b>
        {abajo !== '' && <p className="truncate text-sm text-texto-2">{abajo}</p>}
      </div>
      {hora !== null && (
        <Chip tono="azul">
          <Clock size={14} aria-hidden />
          {hora}
        </Chip>
      )}
      {cliente.posnet && <Chip tono="oscuro">POSNET</Chip>}
      <Boton onClick={alEditar}>
        <Pencil size={15} aria-hidden />
        Datos
      </Boton>
    </div>
  );
}
