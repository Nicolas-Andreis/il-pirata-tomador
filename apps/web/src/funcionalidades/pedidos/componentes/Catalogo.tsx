import { pestanasDelCatalogo } from '@pirata/dominio';
import { useMemo, useState } from 'react';

import { clases } from '../../../lib/clases.js';
import { formatoPesos } from '../../../lib/formato.js';

import { TarjetaProducto } from './TarjetaProducto.js';

import type { CargaPedido } from '../hooks/useCargaPedido.js';
import type { ArchivoPrecios, Categoria, Producto } from '@pirata/dominio';

interface Bloque {
  /** Subtítulo de una categoría dentro de un grupo ("Clásicas $ 3.100 c/u"). */
  subtitulo?: string;
  productos: Producto[];
}

function bloquesDe(
  categorias: readonly Categoria[],
  productos: readonly Producto[],
  ids: readonly string[],
): Bloque[] {
  return ids.map((id) => {
    const categoria = categorias.find((opcion) => opcion.id === id);
    const deLaCategoria = productos.filter((producto) => producto.categoria === id);
    const primero = deLaCategoria[0];
    if (categoria?.grupo === undefined || primero === undefined || !('precio' in primero)) {
      return { productos: deLaCategoria };
    }
    const nombre = categoria.nombre.replace(new RegExp(`^${categoria.grupoNombre ?? ''}\\s*`, 'i'), '');
    const titulo = nombre.charAt(0).toUpperCase() + nombre.slice(1);
    return { subtitulo: `${titulo} ${formatoPesos(primero.precio)} c/u`, productos: deLaCategoria };
  });
}

/** Columna izquierda: pestañas de categorías y productos con sus botones de precio. */
export function Catalogo({ precios, carga }: { precios: ArchivoPrecios; carga: CargaPedido }) {
  const pestanas = useMemo(() => pestanasDelCatalogo(precios.categorias), [precios]);
  const [activa, setActiva] = useState(pestanas[0]?.id);
  const pestana = pestanas.find((opcion) => opcion.id === activa) ?? pestanas[0];
  const bloques =
    pestana === undefined ? [] : bloquesDe(precios.categorias, precios.productos, pestana.categorias);

  return (
    <section aria-label="Catálogo" className="flex min-h-0 flex-col gap-3">
      <div role="tablist" className="flex flex-wrap gap-1.5">
        {pestanas.map((opcion) => (
          <button
            key={opcion.id}
            type="button"
            role="tab"
            aria-selected={opcion.id === pestana?.id}
            className={clases(
              'min-h-10 rounded-lg border px-3 text-sm font-semibold',
              opcion.id === pestana?.id
                ? 'border-oscuro bg-oscuro text-white'
                : 'border-borde bg-superficie text-texto-2 hover:bg-superficie-2',
            )}
            onClick={() => {
              setActiva(opcion.id);
            }}
          >
            {opcion.nombre}
          </button>
        ))}
      </div>

      {/* Se lee por columnas: de arriba a abajo y después la columna siguiente (1 a 19, 20 a 38). */}
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-auto pb-4">
        {bloques.map((bloque, indice) => (
          <div key={bloque.subtitulo ?? String(indice)} className="flex flex-col gap-2">
            {bloque.subtitulo !== undefined && (
              <h3 className="mt-1 font-bold text-texto-2">{bloque.subtitulo}</h3>
            )}
            <div className="columns-[330px] gap-2">
              {bloque.productos.map((producto) => (
                <div key={producto.id} className="mb-2 break-inside-avoid">
                  <TarjetaProducto
                    producto={producto}
                    nombre={
                      bloque.subtitulo === undefined
                        ? producto.nombre
                        : producto.nombre.replace(/^Emp.s*/, '')
                    }
                    carga={carga}
                  />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
