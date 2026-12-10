import type { Categoria } from '../catalogo/categoria.js';
import type { Presentacion, Producto } from '../catalogo/producto.js';
import type { Item } from './item.js';

/** Los adicionales son productos de esta categoría y se suman a una pizza. */
export const CATEGORIA_ADICIONALES = 'adicionales';

/** Producto que se carga tal cual, sin elegir presentación (empanadas, bebidas, postres, combos). */
type ConPrecio = Extract<Producto, { precio: unknown }>;

/** Error de programación: se pidió algo que el producto no tiene. */
export class ProductoInvalidoError extends Error {
  constructor(mensaje: string) {
    super(mensaje);
    this.name = 'ProductoInvalidoError';
  }
}

function precioDe(producto: Producto, presentacion?: Presentacion) {
  if ('precio' in producto) {
    if (presentacion !== undefined)
      throw new ProductoInvalidoError(`${producto.nombre} no tiene presentaciones`);
    return producto.precio;
  }
  const elegida = producto.presentaciones.find((opcion) => opcion.nombre === presentacion);
  if (elegida === undefined) {
    throw new ProductoInvalidoError(`${producto.nombre} no tiene la presentación ${String(presentacion)}`);
  }
  return elegida.precio;
}

interface OpcionesItem {
  uid: string;
  presentacion?: Presentacion;
  variante?: string;
}

/** Renglón nuevo con nombre y precio **congelados** (si después cambian los precios, el pedido no cambia). */
export function itemDeProducto(producto: Producto, categoria: Categoria, opciones: OpcionesItem): Item {
  if (opciones.variante !== undefined && producto.variantes?.includes(opciones.variante) !== true) {
    throw new ProductoInvalidoError(`${producto.nombre} no tiene el gusto ${opciones.variante}`);
  }
  return {
    uid: opciones.uid,
    productoId: producto.id,
    nombre: producto.nombre,
    categoriaId: categoria.id,
    ...(opciones.presentacion === undefined ? {} : { presentacion: opciones.presentacion }),
    ...(opciones.variante === undefined ? {} : { variante: opciones.variante }),
    precioUnitario: precioDe(producto, opciones.presentacion),
    cantidad: 1,
    adicionales: [],
    vaACocina: categoria.vaACocina,
  };
}

/** Dos renglones son "lo mismo" si se pueden sumar en uno solo (sin adicionales, regalos ni notas). */
function esIgual(a: Item, b: Item): boolean {
  const simple = (item: Item) =>
    item.adicionales.length === 0 && item.regalo === undefined && item.nota === undefined;
  return (
    simple(a) &&
    simple(b) &&
    a.productoId === b.productoId &&
    a.presentacion === b.presentacion &&
    a.variante === b.variante &&
    a.precioUnitario === b.precioUnitario
  );
}

/** Agrega un renglón; si ya hay uno igual, le suma la cantidad. */
export function agregarItem(items: readonly Item[], nuevo: Item): Item[] {
  const igual = items.find((item) => esIgual(item, nuevo));
  if (igual === undefined) return [...items, nuevo];
  return items.map((item) => (item === igual ? { ...item, cantidad: item.cantidad + nuevo.cantidad } : item));
}

/** Suma o resta unidades; si llega a 0, el renglón se quita. */
export function cambiarCantidad(items: readonly Item[], uid: string, diferencia: number): Item[] {
  return items.flatMap((item) => {
    if (item.uid !== uid) return [item];
    const cantidad = item.cantidad + diferencia;
    return cantidad > 0 ? [{ ...item, cantidad }] : [];
  });
}

export function quitarItem(items: readonly Item[], uid: string): Item[] {
  return items.filter((item) => item.uid !== uid);
}

/** Solo las pizzas (productos con presentación) llevan adicionales. */
export function aceptaAdicionales(item: Pick<Item, 'presentacion' | 'regalo'>): boolean {
  return item.presentacion !== undefined && item.regalo === undefined;
}

export function agregarAdicional(items: readonly Item[], uid: string, adicional: ConPrecio): Item[] {
  return items.map((item) => {
    if (item.uid !== uid) return item;
    if (!aceptaAdicionales(item)) throw new ProductoInvalidoError(`${item.nombre} no lleva adicionales`);
    return {
      ...item,
      adicionales: [
        ...item.adicionales,
        { productoId: adicional.id, nombre: adicional.nombre, precio: adicional.precio },
      ],
    };
  });
}

export function quitarAdicional(items: readonly Item[], uid: string, posicion: number): Item[] {
  return items.map((item) =>
    item.uid === uid
      ? { ...item, adicionales: item.adicionales.filter((_, indice) => indice !== posicion) }
      : item,
  );
}

/** Pone o cambia la nota de un renglón; vacía, la saca. */
export function cambiarNota(items: readonly Item[], uid: string, nota: string): Item[] {
  const limpia = nota.trim();
  return items.map((item) => {
    if (item.uid !== uid) return item;
    const { nota: _anterior, ...resto } = item;
    return limpia === '' ? resto : { ...resto, nota: limpia };
  });
}

/**
 * Cómo se nombra un renglón en pantalla y en el ticket. Nunca dice "pizza" ni "entera":
 * `Muzzarella`, `Media Muzzarella`, `Helado Frutilla Francesa`.
 */
export function nombreDelItem(item: Pick<Item, 'nombre' | 'presentacion' | 'variante'>): string {
  const media = item.presentacion === 'Media' ? 'Media ' : '';
  const variante = item.variante === undefined ? '' : ` ${item.variante}`;
  return `${media}${item.nombre}${variante}`;
}
