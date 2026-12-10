import { describe, expect, it } from 'vitest';

import { esquemaMontoPositivo, esquemaPrecio, MontoInvalidoError, pesos } from './pesos.js';

describe('pesos', () => {
  it('acepta montos enteros, incluido cero y negativos (diferencias de caja)', () => {
    expect(pesos(1600)).toBe(1600);
    expect(pesos(0)).toBe(0);
    expect(pesos(-500)).toBe(-500);
  });

  it('rechaza montos con decimales', () => {
    expect(() => pesos(1600.5)).toThrow(MontoInvalidoError);
  });

  it('rechaza valores que no son números finitos o enteros seguros', () => {
    expect(() => pesos(Number.NaN)).toThrow(MontoInvalidoError);
    expect(() => pesos(Number.POSITIVE_INFINITY)).toThrow(MontoInvalidoError);
    expect(() => pesos(Number.MAX_SAFE_INTEGER + 2)).toThrow(MontoInvalidoError);
  });

  it('explica el problema en el mensaje del error', () => {
    expect(() => pesos(0.1)).toThrow('El monto 0.1 no es un número entero de pesos');
  });
});

describe('esquemaPrecio', () => {
  it('acepta cero (regalo) y rechaza negativos', () => {
    expect(esquemaPrecio.safeParse(0).success).toBe(true);
    expect(esquemaPrecio.safeParse(-1).error?.issues[0]?.message).toBe('El monto no puede ser negativo');
  });
});

describe('esquemaMontoPositivo', () => {
  it('rechaza cero', () => {
    expect(esquemaMontoPositivo.safeParse(0).error?.issues[0]?.message).toBe(
      'El monto tiene que ser mayor a cero',
    );
  });
});
