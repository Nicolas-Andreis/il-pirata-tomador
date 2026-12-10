import { describe, expect, it } from 'vitest';

import { esquemaConteo } from './conteo.js';

describe('esquemaConteo', () => {
  it('acepta billetes por denominación, monedas y cupones de posnet', () => {
    const conteo = { billetes: { '20000': 3, '1000': 4 }, otros: 350, tickets: [12500, 8000] };
    expect(esquemaConteo.safeParse(conteo).success).toBe(true);
  });

  it('rechaza denominaciones inválidas y cantidades negativas', () => {
    expect(esquemaConteo.safeParse({ billetes: { mil: 1 }, otros: 0, tickets: [] }).success).toBe(false);
    expect(esquemaConteo.safeParse({ billetes: { '0': 1 }, otros: 0, tickets: [] }).success).toBe(false);
    expect(esquemaConteo.safeParse({ billetes: { '1000': -1 }, otros: 0, tickets: [] }).success).toBe(false);
  });
});
