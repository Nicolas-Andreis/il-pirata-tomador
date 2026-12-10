import type { Item } from '../pedidos/item.js';
import type { Promo } from './promo.js';

/** Cómo está una promo en un pedido: cuántos regalos corresponden, cuántos hay y cuántos faltan. */
export interface EstadoPromo {
  promoId: string;
  /** Unidades del pedido que cumplen la condición (los regalos no cuentan). */
  cumplen: number;
  corresponden: number;
  agregados: number;
  faltan: number;
}

function cumpleCondicion(item: Item, condicion: Promo['condicion']): boolean {
  if (item.regalo !== undefined || item.categoriaId !== condicion.categoriaId) return false;
  return condicion.presentacion === 'cualquiera' || item.presentacion === condicion.presentacion;
}

/**
 * Sin `repetir`: un regalo (o los que diga la promo) por pedido si se llega a la cantidad.
 * Con `repetir`: un regalo cada `cantidad` unidades.
 */
export function estadoPromo(promo: Promo, items: readonly Item[]): EstadoPromo {
  const { condicion, regalo } = promo;
  const cumplen = items
    .filter((item) => cumpleCondicion(item, condicion))
    .reduce((suma, item) => suma + item.cantidad, 0);
  const vecesQueSeCumple = promo.repetir
    ? Math.floor(cumplen / condicion.cantidad)
    : Number(cumplen >= condicion.cantidad);
  const corresponden = vecesQueSeCumple * regalo.cantidad;
  const agregados = items
    .filter((item) => item.regalo?.promoId === promo.id)
    .reduce((suma, item) => suma + item.cantidad, 0);
  return {
    promoId: promo.id,
    cumplen,
    corresponden,
    agregados,
    faltan: Math.max(0, corresponden - agregados),
  };
}

/** Estado de las promos activas en el pedido (las inactivas no aparecen en el tomador). */
export function promosDelPedido(promos: readonly Promo[], items: readonly Item[]): EstadoPromo[] {
  return promos.filter((promo) => promo.activo).map((promo) => estadoPromo(promo, items));
}
