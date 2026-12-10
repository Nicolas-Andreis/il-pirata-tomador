import {
  agregarAdicional,
  agregarItem,
  cambiarCantidad,
  cambiarNota,
  itemDeProducto,
  quitarAdicional,
  quitarItem,
} from '@pirata/dominio';
import { useCallback, useMemo, useState } from 'react';

import type { ArchivoPrecios, Item, Presentacion, Producto } from '@pirata/dominio';

const nuevoUid = () => crypto.randomUUID();

/** El pedido mientras se carga. Toda la lógica de los renglones vive en el dominio. */
export function useCargaPedido(precios: ArchivoPrecios, itemsIniciales: readonly Item[] = []) {
  const [items, setItems] = useState<Item[]>(() => [...itemsIniciales]);

  const categoriaDe = useCallback(
    (producto: Producto) => {
      const categoria = precios.categorias.find((opcion) => opcion.id === producto.categoria);
      if (categoria === undefined) throw new Error(`Sin categoría: ${producto.categoria}`);
      return categoria;
    },
    [precios],
  );

  const cambiarItems = useCallback((cambio: (anteriores: Item[]) => Item[]) => {
    setItems(cambio);
  }, []);

  return useMemo(
    () => ({
      items,
      agregar: (producto: Producto, opciones: { presentacion?: Presentacion; variante?: string } = {}) => {
        cambiarItems((anteriores) =>
          agregarItem(
            anteriores,
            itemDeProducto(producto, categoriaDe(producto), { uid: nuevoUid(), ...opciones }),
          ),
        );
      },
      cambiarCantidad: (uid: string, diferencia: number) => {
        cambiarItems((anteriores) => cambiarCantidad(anteriores, uid, diferencia));
      },
      quitar: (uid: string) => {
        cambiarItems((anteriores) => quitarItem(anteriores, uid));
      },
      agregarAdicional: (uid: string, adicional: Extract<Producto, { precio: unknown }>) => {
        cambiarItems((anteriores) => agregarAdicional(anteriores, uid, adicional));
      },
      cambiarNota: (uid: string, nota: string) => {
        cambiarItems((anteriores) => cambiarNota(anteriores, uid, nota));
      },
      quitarAdicional: (uid: string, posicion: number) => {
        cambiarItems((anteriores) => quitarAdicional(anteriores, uid, posicion));
      },
    }),
    [items, cambiarItems, categoriaDe],
  );
}

export type CargaPedido = ReturnType<typeof useCargaPedido>;
