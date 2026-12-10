import { z } from 'zod';

import { esquemaId } from '../comunes.js';
import { esquemaMontoPositivo } from '../plata/pesos.js';

/** Parte del cobro de un pedido. Con pago combinado hay varios y su suma tiene que dar el total. */
export const esquemaPago = z.strictObject({
  medioId: esquemaId,
  monto: esquemaMontoPositivo,
});

export type Pago = z.infer<typeof esquemaPago>;
