import { describe, expect, it } from 'vitest';

import { esquemaPago } from './pago.js';

describe('esquemaPago', () => {
  it('acepta un pago con monto positivo y rechaza cero', () => {
    expect(esquemaPago.safeParse({ medioId: 'efectivo', monto: 26800 }).success).toBe(true);
    expect(esquemaPago.safeParse({ medioId: 'efectivo', monto: 0 }).success).toBe(false);
  });
});
