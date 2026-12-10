import {
  avanzarEstado,
  demorado,
  filtrarPedidos,
  FILTROS_PEDIDOS,
  NOMBRE_FILTRO,
  TIPOS_PEDIDO,
} from '@pirata/dominio';
import { Bike, ClipboardList, Clock, Plus, ShoppingBag } from 'lucide-react';
import { useState } from 'react';

import { guardarPedido, useBase, usePedidosDelTurno, usePrecios, useTurno } from '../../datos/index.js';
import { useAhora } from '../../lib/ahora.js';
import { clases } from '../../lib/clases.js';
import { usePedidoAbierto } from '../../lib/navegacion.js';
import { Boton, EstadoVacio, useAvisos } from '../../ui/index.js';
import { VentanaCobro } from '../cobro/index.js';

import { DetallePedido } from './componentes/DetallePedido.js';
import { EditorPedido } from './componentes/EditorPedido.js';
import { ListaAngosta } from './componentes/ListaAngosta.js';
import { ListaPedidos } from './componentes/ListaPedidos.js';
import { VentanaCancelar } from './componentes/VentanaCancelar.js';
import { useImprimirPedido } from './hooks/useImprimirPedido.js';

import type { FiltroPedidos, Pedido, TipoPedido } from '@pirata/dominio';

const PESTANAS: Record<TipoPedido, { nombre: string; icono: typeof Bike }> = {
  mostrador: { nombre: 'Mostrador', icono: ShoppingBag },
  delivery: { nombre: 'Delivery', icono: Bike },
};

export default function PantallaPedidos() {
  const base = useBase();
  const { avisar } = useAvisos();
  const precios = usePrecios()?.precios ?? null;
  const { turno } = useTurno();
  const pedidos = usePedidosDelTurno(turno?.id ?? null) ?? [];
  const ahora = useAhora();
  const [tipo, setTipo] = useState<TipoPedido>('mostrador');
  const [filtro, setFiltro] = useState<FiltroPedidos>('todos');
  /**
   * Editor abierto, con el pedido que se edita o el recién confirmado (`null`: nuevo sin guardar).
   * `vez` cambia cada vez que se abre, para empezar de cero sin cerrar al confirmar.
   */
  const [editor, setEditor] = useState<{ vez: number; pedido: Pedido | null } | null>(null);
  const { imprimir } = useImprimirPedido();
  const [aCobrar, setACobrar] = useState<Pedido | null>(null);
  const [aCancelar, setACancelar] = useState<Pedido | null>(null);
  const [abiertoId, abrirPedido] = usePedidoAbierto();
  const abierto = pedidos.find((pedido) => pedido.id === abiertoId) ?? null;

  const editar = (pedido: Pedido | null) => {
    setEditor((antes) => ({ vez: (antes?.vez ?? 0) + 1, pedido }));
  };
  const ventanaCobro = aCobrar !== null && precios !== null && (
    <VentanaCobro
      pedido={aCobrar}
      medios={precios.mediosPago}
      alTerminar={() => {
        setACobrar(null);
      }}
    />
  );

  if (editor !== null && precios !== null) {
    const guardado = editor.pedido;
    // El pedido como está ahora (se actualiza al cobrar o imprimir).
    const actual =
      guardado === null ? undefined : (pedidos.find((pedido) => pedido.id === guardado.id) ?? guardado);
    return (
      <>
        <EditorPedido
          key={editor.vez}
          precios={precios}
          tipoInicial={tipo}
          pedido={actual}
          alSalir={() => {
            setEditor(null);
          }}
          alNuevo={() => {
            editar(null);
          }}
          alConfirmar={(pedido) => {
            setEditor((antes) => antes && { ...antes, pedido });
            setTipo(pedido.tipo);
          }}
          alCobrar={setACobrar}
        />
        {ventanaCobro}
      </>
    );
  }

  const avanzar = (pedido: Pedido) => {
    guardarPedido(base, avanzarEstado(pedido, new Date())).catch(() => {
      avisar('No se pudo cambiar el estado. Probá de nuevo.', 'error');
    });
  };
  const alternar = (pedido: Pedido) => {
    abrirPedido(pedido.id === abiertoId ? null : pedido.id);
  };
  const filtrados = filtrarPedidos(pedidos, tipo, filtro);
  const vacio = `No hay pedidos de ${PESTANAS[tipo].nombre.toLowerCase()} ${filtro === 'todos' ? 'todavía' : 'con este filtro'}.`;
  const validos = pedidos.filter((pedido) => pedido.cancelado === undefined);
  /** Pedidos de la pestaña (sin los cancelados), a la derecha de los filtros. */
  const cantidad = validos.filter((pedido) => pedido.tipo === tipo).length;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <div
          role="tablist"
          aria-label="Tipo de pedido"
          className="flex gap-1 rounded-[10px] bg-superficie-2 p-1"
        >
          {TIPOS_PEDIDO.map((opcion) => {
            const { nombre, icono: Icono } = PESTANAS[opcion];
            const delTipo = validos.filter((pedido) => pedido.tipo === opcion);
            const demorados = delTipo.filter((pedido) => demorado(pedido, ahora)).length;
            return (
              <button
                key={opcion}
                type="button"
                role="tab"
                aria-selected={tipo === opcion}
                onClick={() => {
                  setTipo(opcion);
                }}
                className={clases(
                  'flex min-h-11 items-center gap-2 rounded-lg px-4 font-semibold text-texto-2',
                  tipo === opcion && 'bg-superficie text-texto shadow-suave',
                )}
              >
                <Icono size={18} aria-hidden />
                {nombre}
                {demorados > 0 && (
                  <span
                    aria-label={`${String(demorados)} demorados`}
                    className="flex items-center gap-1 rounded-full bg-rojo px-2 text-sm text-white"
                  >
                    <Clock size={13} aria-hidden />
                    {demorados}
                  </span>
                )}
              </button>
            );
          })}
        </div>
        <Boton
          className="ml-auto"
          variante="principal"
          disabled={precios === null}
          onClick={() => {
            editar(null);
          }}
        >
          <Plus size={18} aria-hidden />
          Nuevo pedido
        </Boton>
      </div>

      {pedidos.length === 0 ? (
        <EstadoVacio icono={ClipboardList} titulo="Todavía no hay pedidos en este turno" />
      ) : (
        <>
          <div className="flex items-center gap-1.5">
            <div role="group" aria-label="Filtro" className="contents">
              {FILTROS_PEDIDOS.map((opcion) => (
                <button
                  key={opcion}
                  type="button"
                  aria-pressed={filtro === opcion}
                  onClick={() => {
                    setFiltro(opcion);
                  }}
                  className={clases(
                    'min-h-9 rounded-full border border-borde-2 px-4 text-sm font-semibold text-texto-2',
                    filtro === opcion && 'border-oscuro bg-oscuro text-white',
                  )}
                >
                  {NOMBRE_FILTRO[opcion]}
                </button>
              ))}
            </div>
            <span className="ml-auto text-sm font-semibold text-texto-2">
              {cantidad} {cantidad === 1 ? 'pedido' : 'pedidos'}
            </span>
          </div>
          {abierto === null ? (
            <ListaPedidos
              pedidos={filtrados}
              tipo={tipo}
              medios={precios?.mediosPago ?? []}
              ahora={ahora}
              vacio={vacio}
              alAvanzar={avanzar}
              alAbrir={alternar}
              alCobrar={setACobrar}
            />
          ) : (
            <div className="grid grid-cols-[400px_1fr] items-start gap-5">
              <ListaAngosta
                pedidos={filtrados}
                abierto={abierto.id}
                medios={precios?.mediosPago ?? []}
                ahora={ahora}
                vacio={vacio}
                alTocar={alternar}
              />
              <DetallePedido
                pedido={abierto}
                medios={precios?.mediosPago ?? []}
                ahora={ahora}
                alCerrar={() => {
                  abrirPedido(null);
                }}
                alAvanzar={avanzar}
                alCobrar={setACobrar}
                alEditar={editar}
                alCancelar={setACancelar}
                alImprimir={(pedido) => {
                  void imprimir(pedido);
                }}
              />
            </div>
          )}
        </>
      )}

      {aCancelar !== null && (
        <VentanaCancelar
          pedido={aCancelar}
          alTerminar={() => {
            setACancelar(null);
          }}
        />
      )}

      {ventanaCobro}
    </div>
  );
}
