import { pesos } from '../plata/pesos.js';

import type { Pesos } from '../plata/pesos.js';
import type { Conteo } from './conteo.js';

/** Total contado en billetes: Σ denominación × cantidad + monedas/otros. */
export function totalBilletes(conteo: Pick<Conteo, 'billetes' | 'otros'>): Pesos {
  const billetes = Object.entries(conteo.billetes).reduce(
    (suma, [denominacion, cantidad]) => suma + Number(denominacion) * cantidad,
    0,
  );
  return pesos(billetes + conteo.otros);
}

/** Total de los cupones de posnet cargados. */
export function totalTickets(conteo: Pick<Conteo, 'tickets'>): Pesos {
  return pesos(conteo.tickets.reduce((suma, ticket) => suma + ticket, 0));
}
