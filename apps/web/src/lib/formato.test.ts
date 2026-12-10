import { describe, expect, it } from 'vitest';

import { formatoNumero, formatoPesos } from './formato.js';

describe('formato de plata', () => {
  it('usa punto de miles y sin decimales', () => {
    expect(formatoPesos(-3500)).toBe('-$ 3.500');
    expect(formatoPesos(33700)).toBe('$ 33.700');
    expect(formatoPesos(0)).toBe('$ 0');
    expect(formatoNumero(1600)).toBe('1.600');
  });
});
