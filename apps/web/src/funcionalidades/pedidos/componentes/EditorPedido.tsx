import { numeroDePedido } from '@pirata/tickets';
import { Plus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { Boton } from '../../../ui/index.js';
import { useCargaPedido } from '../hooks/useCargaPedido.js';
import { useClientePedido } from '../hooks/useClientePedido.js';
import { useConfirmarPedido } from '../hooks/useConfirmarPedido.js';
import { useImprimirPedido } from '../hooks/useImprimirPedido.js';
import { useTotalesPedido } from '../hooks/useTotalesPedido.js';

import { Catalogo } from './Catalogo.js';
import { ColumnaPedido } from './ColumnaPedido.js';
import { PedidoGuardado } from './PedidoGuardado.js';

import type { ArchivoPrecios, Pedido, TipoPedido } from '@pirata/dominio';

/** Pantalla de carga: catálogo a la izquierda, pedido a la derecha (540 px). */
interface PropsEditor {
  precios: ArchivoPrecios;
  tipoInicial: TipoPedido;
  /** Pedido guardado (al editar, o recién confirmado); sin él, es un pedido nuevo. */
  pedido?: Pedido | undefined;
  /** Salir del editor (al pedido que estaba abierto o a la lista). */
  alSalir: () => void;
  alNuevo: () => void;
  alConfirmar: (pedido: Pedido) => void;
  alCobrar: (pedido: Pedido) => void;
}

export function EditorPedido({
  precios,
  tipoInicial,
  pedido,
  alSalir,
  alNuevo,
  alConfirmar,
  alCobrar,
}: PropsEditor) {
  const carga = useCargaPedido(precios, pedido?.items);
  const cliente = useClientePedido(tipoInicial, pedido);
  const totales = useTotalesPedido(precios, carga.items, cliente.tipo, pedido);
  const { imprimir, imprimirSiFalta } = useImprimirPedido();
  /** Pedido guardado desde este editor: si se sale sin imprimirlo, se imprime solo. */
  const guardadoAca = useRef<string | null>(null);
  const [confirmadoAca, setConfirmadoAca] = useState(false);
  const alSalirSinImprimir = useRef(imprimirSiFalta);
  useEffect(() => {
    alSalirSinImprimir.current = imprimirSiFalta;
  }, [imprimirSiFalta]);
  useEffect(
    () => () => {
      if (guardadoAca.current !== null) void alSalirSinImprimir.current(guardadoAca.current);
    },
    [],
  );
  const confirmacion = useConfirmarPedido({
    carga,
    cliente,
    totales,
    editando: pedido,
    alConfirmar: (guardado) => {
      guardadoAca.current = guardado.id;
      setConfirmadoAca(true);
      alConfirmar(guardado);
    },
  });
  const listo = pedido !== undefined && !confirmacion.pendiente;
  const numero = pedido === undefined ? null : numeroDePedido(pedido.puesto, pedido.numero);
  const titulo =
    numero === null ? 'Nuevo pedido' : listo && confirmadoAca ? `Pedido ${numero}` : `Editar ${numero}`;
  return (
    <div className="grid h-full min-h-0 grid-cols-[1fr_540px] gap-5">
      <Catalogo precios={precios} carga={carga} />
      <ColumnaPedido
        precios={precios}
        carga={carga}
        cliente={cliente}
        totales={totales}
        confirmacion={confirmacion}
        titulo={titulo}
        acciones={
          <>
            {listo && confirmadoAca && (
              <Boton variante="fantasma" onClick={alNuevo}>
                <Plus size={18} aria-hidden />
                Nuevo pedido
              </Boton>
            )}
            <Boton variante="fantasma" onClick={alSalir}>
              {listo ? 'Cerrar' : 'Cancelar'}
            </Boton>
          </>
        }
        pie={
          listo ? (
            <PedidoGuardado
              pedido={pedido}
              alCobrar={alCobrar}
              alImprimir={(guardado) => {
                void imprimir(guardado);
              }}
            />
          ) : undefined
        }
      />
    </div>
  );
}
