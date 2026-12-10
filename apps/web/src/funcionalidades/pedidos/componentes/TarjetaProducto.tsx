import { clases } from '../../../lib/clases.js';
import { formatoNumero, formatoPesos } from '../../../lib/formato.js';

import type { CargaPedido } from '../hooks/useCargaPedido.js';
import type { Producto } from '@pirata/dominio';

const estiloOpcion =
  'flex min-h-10 min-w-[72px] flex-col items-center justify-center rounded-lg border border-borde-2 bg-superficie px-2 text-xs font-semibold text-texto-2 hover:border-rojo hover:bg-rojo-fondo';

interface PropsTarjeta {
  producto: Producto;
  /** Nombre a mostrar (en Empanadas va sin el "Emp." porque ya está el subtítulo). */
  nombre: string;
  carga: CargaPedido;
  /** El primer resultado del buscador (Enter lo agrega). */
  resaltado?: boolean;
  /** Después de agregar algo (el buscador se limpia). */
  alElegir?: () => void;
}

/** Un producto del catálogo con sus botones: Entera/Media, gustos o Agregar. */
export function TarjetaProducto({ producto, nombre, carga, resaltado = false, alElegir }: PropsTarjeta) {
  // Con gustos, los botones van debajo del nombre para que no lo aprieten.
  const conGustos = 'precio' in producto && producto.variantes !== undefined;
  return (
    <div
      className={clases(
        'flex min-h-[52px] gap-3 rounded-[10px] border border-borde bg-superficie py-1.5 pr-2 pl-3',
        conGustos ? 'flex-col py-2.5' : 'items-center',
        resaltado && 'border-foco ring-2 ring-foco',
      )}
    >
      {producto.numero !== undefined && (
        <span className="w-6 text-center text-sm font-bold text-texto-3 tabular-nums">{producto.numero}</span>
      )}
      <div className="min-w-0 flex-1 font-semibold">
        {nombre}
        {'precio' in producto && producto.variantes !== undefined && (
          <span className="ml-2 text-sm font-normal text-texto-2">{formatoPesos(producto.precio)}</span>
        )}
      </div>
      <div className={clases('flex flex-wrap gap-1.5', !conGustos && 'justify-end')}>
        {'presentaciones' in producto ? (
          producto.presentaciones.map((opcion) => (
            <button
              key={opcion.nombre}
              type="button"
              className={estiloOpcion}
              aria-label={`${opcion.nombre} ${producto.nombre}`}
              onClick={() => {
                carga.agregar(producto, { presentacion: opcion.nombre });
                alElegir?.();
              }}
            >
              {opcion.nombre}
              <b className="text-sm text-texto">{formatoNumero(opcion.precio)}</b>
            </button>
          ))
        ) : producto.variantes !== undefined ? (
          producto.variantes.map((variante) => (
            <button
              key={variante}
              type="button"
              className={`${estiloOpcion} min-w-0 text-texto`}
              aria-label={`${producto.nombre} ${variante}`}
              onClick={() => {
                carga.agregar(producto, { variante });
                alElegir?.();
              }}
            >
              {variante}
            </button>
          ))
        ) : (
          <button
            type="button"
            className={estiloOpcion}
            aria-label={`Agregar ${producto.nombre}`}
            onClick={() => {
              carga.agregar(producto);
              alElegir?.();
            }}
          >
            Agregar
            <b className="text-sm text-texto">{formatoNumero(producto.precio)}</b>
          </button>
        )}
      </div>
    </div>
  );
}
