import type { Item } from './item.js';

/** Lo que cambió para cocina al editar un pedido: se imprime solo esto (comanda AGREGADO). */
export interface CambiosCocina {
  agregados: Item[];
  sacados: Item[];
}

/**
 * Dos renglones son "lo mismo" para cocina si se preparan igual: mismo producto, presentación,
 * variante y adicionales. El precio no importa en cocina.
 */
export function claveCocina(item: Item): string {
  const adicionales = item.adicionales.map((adicional) => adicional.productoId).sort();
  return JSON.stringify([
    item.productoId,
    item.presentacion ?? null,
    item.variante ?? null,
    adicionales,
    item.regalo !== undefined,
    item.nota ?? null,
  ]);
}

function cantidadesPorClave(items: readonly Item[]): Map<string, number> {
  const cantidades = new Map<string, number>();
  for (const item of items) {
    const clave = claveCocina(item);
    cantidades.set(clave, (cantidades.get(clave) ?? 0) + item.cantidad);
  }
  return cantidades;
}

/** Renglones de `items` cuya cantidad supera a la de `referencia`, con la diferencia como cantidad. */
function sobrantes(items: readonly Item[], referencia: Map<string, number>): Item[] {
  const restantes = new Map(referencia);
  const resultado: Item[] = [];
  for (const item of items) {
    const clave = claveCocina(item);
    const disponibles = restantes.get(clave) ?? 0;
    const usados = Math.min(disponibles, item.cantidad);
    restantes.set(clave, disponibles - usados);
    if (item.cantidad > usados) resultado.push({ ...item, cantidad: item.cantidad - usados });
  }
  return resultado;
}

/**
 * Compara el pedido antes y después de editarlo, solo con lo que va a cocina.
 * Lo nuevo sale como "AGREGAR" y lo quitado como "SACAR"; lo que no cambió no se reimprime.
 */
export function cambiosCocina(antes: readonly Item[], despues: readonly Item[]): CambiosCocina {
  return cambiosItems(
    antes.filter((item) => item.vaACocina),
    despues.filter((item) => item.vaACocina),
  );
}

/** Lo agregado y lo sacado entre dos versiones de los renglones (todos, no solo cocina). */
export function cambiosItems(antes: readonly Item[], despues: readonly Item[]): CambiosCocina {
  return {
    agregados: sobrantes(despues, cantidadesPorClave(antes)),
    sacados: sobrantes(antes, cantidadesPorClave(despues)),
  };
}

/** Si hay algo para imprimir en cocina después de editar. */
export function hayCambiosCocina(cambios: CambiosCocina): boolean {
  return cambios.agregados.length > 0 || cambios.sacados.length > 0;
}
