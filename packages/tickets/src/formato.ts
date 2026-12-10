import { nombreDelItem, ZONA_HORARIA_LOCAL } from '@pirata/dominio';

import type { Item } from '@pirata/dominio';

/** Monto como se imprime en el ticket: `$26.800`, `-$300` (sin decimales, punto de miles). */
export function formatearPesos(monto: number): string {
  const signo = monto < 0 ? '-' : '';
  const miles = String(Math.abs(monto)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${signo}$${miles}`;
}

/** Número de pedido con el código del puesto que lo tomó: `M1-007`. */
export function numeroDePedido(codigoPuesto: string, numero: number): string {
  return `${codigoPuesto}-${String(numero).padStart(3, '0')}`;
}

const formatoHora = new Intl.DateTimeFormat('es-AR', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: ZONA_HORARIA_LOCAL,
});

const formatoFecha = new Intl.DateTimeFormat('es-AR', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: ZONA_HORARIA_LOCAL,
});

/** Hora del local `HH:MM` (24 h), sin depender de la zona horaria de la PC. */
export function formatearHora(fecha: string | Date): string {
  return formatoHora.format(new Date(fecha));
}

/** Fecha del local `dd/mm/aaaa`. */
export function formatearFecha(fecha: string | Date): string {
  return formatoFecha.format(new Date(fecha));
}

/** Día guardado como `aaaa-mm-dd` (fecha del turno) → `dd/mm/aaaa`. */
export function formatearDia(fechaIso: string): string {
  return fechaIso.split('-').reverse().join('/');
}

/**
 * Nombre del producto en el ticket. Nunca dice "pizza" ni "entera": una entera es solo el gusto,
 * y la media es "MEDIA <gusto>".
 */
export function nombreEnTicket(item: Pick<Item, 'nombre' | 'presentacion' | 'variante'>): string {
  return nombreDelItem(item).toUpperCase();
}
