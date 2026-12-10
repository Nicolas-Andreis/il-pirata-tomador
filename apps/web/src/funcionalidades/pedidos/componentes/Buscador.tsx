import { buscarProductos, presentacionBuscada } from '@pirata/dominio';
import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

import { TarjetaProducto } from './TarjetaProducto.js';

import type { CargaPedido } from '../hooks/useCargaPedido.js';
import type { Producto } from '@pirata/dominio';

const MAXIMO_RESULTADOS = 8;

/**
 * Buscador de la columna del pedido: por número de pizza o por palabras.
 * Enter agrega el primero; al elegir se limpia. Esc o tocar afuera cierran los resultados.
 */
export function Buscador({ productos, carga }: { productos: readonly Producto[]; carga: CargaPedido }) {
  const [consulta, setConsulta] = useState('');
  const [abierto, setAbierto] = useState(false);
  const caja = useRef<HTMLDivElement>(null);
  const entrada = useRef<HTMLInputElement>(null);
  const resultados = abierto ? buscarProductos(productos, consulta).slice(0, MAXIMO_RESULTADOS) : [];

  useEffect(() => {
    if (!abierto) return;
    const afuera = (evento: PointerEvent) => {
      if (!caja.current?.contains(evento.target as Node)) setAbierto(false);
    };
    document.addEventListener('pointerdown', afuera);
    return () => {
      document.removeEventListener('pointerdown', afuera);
    };
  }, [abierto]);

  const limpiar = () => {
    setConsulta('');
    setAbierto(false);
    entrada.current?.focus();
  };

  /** Enter: agrega el primero si se puede agregar directo (los productos con gustos se eligen con clic). */
  const agregarPrimero = () => {
    const [primero] = resultados;
    if (primero === undefined) return;
    if ('presentaciones' in primero) {
      carga.agregar(primero, { presentacion: presentacionBuscada(consulta) });
    } else if (primero.variantes === undefined) {
      carga.agregar(primero);
    } else {
      return;
    }
    limpiar();
  };

  return (
    <div ref={caja} className="relative px-4 pt-3">
      <label className="flex items-center gap-2 rounded-lg border border-borde-2 bg-superficie px-3 focus-within:ring-2 focus-within:ring-foco">
        <Search size={18} className="text-texto-3" aria-hidden />
        <input
          ref={entrada}
          type="search"
          aria-label="Buscar producto"
          placeholder="Buscar producto o número de pizza…"
          autoComplete="off"
          className="min-h-11 flex-1 bg-transparent outline-none"
          value={consulta}
          onChange={(evento) => {
            setConsulta(evento.target.value);
            setAbierto(true);
          }}
          onKeyDown={(evento) => {
            if (evento.key === 'Enter') {
              evento.preventDefault();
              agregarPrimero();
            } else if (evento.key === 'Escape') {
              setAbierto(false);
            }
          }}
        />
      </label>
      {abierto && consulta.trim() !== '' && (
        <div role="region" aria-label="Resultados de la búsqueda" className="mt-2 flex flex-col gap-1.5">
          {resultados.length === 0 ? (
            <p className="px-1 py-1.5 text-sm text-texto-2">Sin resultados para “{consulta.trim()}”.</p>
          ) : (
            resultados.map((producto, indice) => (
              <TarjetaProducto
                key={producto.id}
                producto={producto}
                nombre={producto.nombre}
                carga={carga}
                resaltado={indice === 0}
                alElegir={limpiar}
              />
            ))
          )}
        </div>
      )}
    </div>
  );
}
