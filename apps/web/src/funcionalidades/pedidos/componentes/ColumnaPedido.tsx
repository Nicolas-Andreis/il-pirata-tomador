import { CATEGORIA_ADICIONALES } from '@pirata/dominio';
import { useMemo } from 'react';

import { Buscador } from './Buscador.js';
import { ConfirmarPedido } from './ConfirmarPedido.js';
import { DatosCliente } from './DatosCliente.js';
import { LineaItem } from './LineaItem.js';
import { ResumenPedido } from './ResumenPedido.js';

import type { CargaPedido } from '../hooks/useCargaPedido.js';
import type { ClientePedido } from '../hooks/useClientePedido.js';
import type { ConfirmacionPedido } from '../hooks/useConfirmarPedido.js';
import type { TotalesPedido } from '../hooks/useTotalesPedido.js';
import type { ArchivoPrecios, Producto } from '@pirata/dominio';
import type { ReactNode } from 'react';

interface PropsColumna {
  precios: ArchivoPrecios;
  carga: CargaPedido;
  cliente: ClientePedido;
  totales: TotalesPedido;
  confirmacion: ConfirmacionPedido;
  titulo: string;
  /** Botones a la derecha del título (Cancelar, Cerrar, Nuevo pedido). */
  acciones: ReactNode;
  /** Pie que reemplaza a Confirmar cuando el pedido ya está guardado sin cambios. */
  pie?: ReactNode;
}

/** Columna derecha (540 px): tipo y datos del cliente, buscador, lo cargado y los totales. */
export function ColumnaPedido({
  precios,
  carga,
  cliente,
  totales,
  confirmacion,
  titulo,
  acciones,
  pie,
}: PropsColumna) {
  const adicionales = useMemo(
    () =>
      precios.productos.filter(
        (producto): producto is Extract<Producto, { precio: unknown }> =>
          producto.categoria === CATEGORIA_ADICIONALES && 'precio' in producto,
      ),
    [precios],
  );
  return (
    <section
      aria-label="Pedido"
      className="flex min-h-0 flex-col rounded-caja border border-borde bg-superficie shadow-suave"
    >
      <header className="flex items-center justify-between border-b border-borde px-4 py-3">
        <h2 className="text-xl font-bold">{titulo}</h2>
        <div className="flex items-center gap-1">{acciones}</div>
      </header>
      <DatosCliente cliente={cliente} hayProductos={carga.items.length > 0} />
      <Buscador productos={precios.productos} carga={carga} />
      <div className="min-h-0 flex-1 overflow-auto px-4">
        {carga.items.length === 0 ? (
          <p className="py-10 text-center text-texto-2">Todavía no hay productos.</p>
        ) : (
          <ul aria-label="Productos del pedido">
            {carga.items.map((item) => (
              <LineaItem key={item.uid} item={item} adicionales={adicionales} carga={carga} />
            ))}
          </ul>
        )}
      </div>
      <ResumenPedido totales={totales} tipo={cliente.tipo} />
      {pie ?? <ConfirmarPedido confirmacion={confirmacion} total={totales.total} />}
    </section>
  );
}
