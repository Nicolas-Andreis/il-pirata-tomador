import { montoDescuento } from '../pedidos/totales.js';

import type { DescuentoPedido } from '../pedidos/descuento-pedido.js';
import type { Item } from '../pedidos/item.js';
import type { DiaSemana, ReglaDescuento } from './descuento.js';

/** Zona horaria del local: el día de la semana se calcula siempre en hora argentina. */
export const ZONA_HORARIA_LOCAL = 'America/Argentina/Buenos_Aires';

const DIAS_EN_INGLES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const;

/** Día de la semana (0 = domingo) de una fecha, en hora del local, sin depender de la zona de la PC. */
export function diaDeLaSemana(fecha: Date): DiaSemana {
  const nombre = new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: ZONA_HORARIA_LOCAL }).format(
    fecha,
  );
  return DIAS_EN_INGLES.findIndex((dia) => dia === nombre);
}

/** Reglas activas que valen ese día (lista vacía de días = todos los días). */
export function descuentosQueAplican(reglas: readonly ReglaDescuento[], dia: DiaSemana): ReglaDescuento[] {
  return reglas.filter((regla) => regla.activo && (regla.dias.length === 0 || regla.dias.includes(dia)));
}

/** Copia congelada de la regla para guardar en el pedido. */
export function descuentoDeRegla(regla: ReglaDescuento): DescuentoPedido {
  const comunes = { alcance: [...regla.alcance], nombre: regla.nombre, reglaId: regla.id };
  switch (regla.tipo) {
    case 'porcentaje':
      return { tipo: 'porcentaje', valor: regla.valor, ...comunes };
    case 'monto':
      return { tipo: 'monto', valor: regla.valor, ...comunes };
  }
}

/**
 * Descuento que se pone solo en un pedido nuevo: de las reglas automáticas que aplican hoy,
 * la que más descuenta sobre los ítems del pedido (uno solo por pedido). Si empatan, la primera.
 */
export function descuentoAutomatico(
  reglas: readonly ReglaDescuento[],
  items: readonly Item[],
  dia: DiaSemana,
): DescuentoPedido {
  let mejor: DescuentoPedido = { tipo: 'ninguno' };
  let mejorMonto = 0;
  for (const regla of descuentosQueAplican(reglas, dia)) {
    if (!regla.automatico) continue;
    const descuento = descuentoDeRegla(regla);
    const monto = montoDescuento(descuento, items);
    if (monto > mejorMonto) {
      mejor = descuento;
      mejorMonto = monto;
    }
  }
  return mejor;
}
