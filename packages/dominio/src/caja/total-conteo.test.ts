import { describe, expect, it } from 'vitest';

import { esquemaConteo } from './conteo.js';
import { totalBilletes, totalTickets } from './total-conteo.js';

describe('totales del conteo', () => {
  const conteo = esquemaConteo.parse({
    billetes: { '20000': 3, '1000': 4, '50': 0 },
    otros: 350,
    tickets: [12500, 8000],
  });

  it('billetes: denominación × cantidad + monedas', () => {
    expect(totalBilletes(conteo)).toBe(60000 + 4000 + 350);
  });

  it('tickets: suma de los cupones', () => {
    expect(totalTickets(conteo)).toBe(20500);
    expect(totalTickets({ tickets: [] })).toBe(0);
  });
});
