import { esquemaPorcentaje } from '../pedidos/descuento-pedido.js';
import { esquemaMontoPositivo } from '../plata/pesos.js';

import { descuentoAutomatico, descuentoDeRegla, descuentosQueAplican } from './aplicar-descuento.js';

import type { DescuentoPedido } from '../pedidos/descuento-pedido.js';
import type { Item } from '../pedidos/item.js';
import type { DiaSemana, ReglaDescuento } from './descuento.js';

/** Nombre del descuento puesto a mano (va en el ticket y en la caja). */
export const NOMBRE_DESCUENTO_MANUAL = 'Descuento';

/**
 * Qué eligió quien toma el pedido. Un pedido nuevo arranca en "automático": sigue a los
 * productos (el de lunes y martes aparece cuando se carga una pizza) hasta que se elige otra cosa.
 */
export type EleccionDescuento =
  | { tipo: 'automatico' }
  | { tipo: 'ninguno' }
  | { tipo: 'regla'; reglaId: string }
  | { tipo: 'manual'; modo: 'porcentaje' | 'monto'; valor: number | null }
  /** Al editar: el descuento que ya tenía el pedido, tal cual (aunque la regla haya cambiado). */
  | { tipo: 'guardado'; descuento: DescuentoPedido };

/** El descuento que queda en el pedido según lo elegido. Un valor a mano inválido o vacío = sin descuento. */
export function descuentoElegido(
  eleccion: EleccionDescuento,
  reglas: readonly ReglaDescuento[],
  items: readonly Item[],
  dia: DiaSemana,
): DescuentoPedido {
  switch (eleccion.tipo) {
    case 'automatico':
      return descuentoAutomatico(reglas, items, dia);
    case 'ninguno':
      return { tipo: 'ninguno' };
    case 'guardado':
      return eleccion.descuento;
    case 'regla': {
      const regla = descuentosQueAplican(reglas, dia).find((posible) => posible.id === eleccion.reglaId);
      return regla === undefined ? { tipo: 'ninguno' } : descuentoDeRegla(regla);
    }
    case 'manual': {
      const comunes = { alcance: [], nombre: NOMBRE_DESCUENTO_MANUAL };
      if (eleccion.modo === 'porcentaje') {
        const valor = esquemaPorcentaje.safeParse(eleccion.valor);
        return valor.success ? { tipo: 'porcentaje', valor: valor.data, ...comunes } : { tipo: 'ninguno' };
      }
      const valor = esquemaMontoPositivo.safeParse(eleccion.valor);
      return valor.success ? { tipo: 'monto', valor: valor.data, ...comunes } : { tipo: 'ninguno' };
    }
  }
}

/** Cómo arranca la elección al editar un pedido: lo manual se puede seguir tocando, lo de una regla queda igual. */
export function eleccionDelPedido(descuento: DescuentoPedido): EleccionDescuento {
  if (descuento.tipo === 'ninguno') return { tipo: 'ninguno' };
  if (descuento.reglaId !== undefined) return { tipo: 'guardado', descuento };
  return { tipo: 'manual', modo: descuento.tipo, valor: descuento.valor };
}
