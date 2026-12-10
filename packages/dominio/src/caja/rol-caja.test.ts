import { describe, expect, it } from 'vitest';

import { rolDeCaja } from './rol-caja.js';

const M1 = { codigo: 'M1', nombre: 'Mostrador 1', cajaGlobal: true };
const M2 = { codigo: 'M2', nombre: 'Mostrador 2' };
const PY = { codigo: 'PY', nombre: 'PC PeYa' };

describe('rol de la caja de cada PC', () => {
  it('Mostrador 1 hace la caja global con las otras PCs', () => {
    expect(rolDeCaja([M1, M2, PY], 'M1')).toEqual({ tipo: 'global', otros: [M2, PY] });
  });

  it('las demás pasan su caja a la global', () => {
    expect(rolDeCaja([M1, M2, PY], 'PY')).toEqual({ tipo: 'parcial', global: M1 });
    expect(rolDeCaja([M1, M2], null)).toEqual({ tipo: 'parcial', global: M1 });
  });

  it('sin caja global cada PC hace la suya', () => {
    expect(rolDeCaja([M2, PY], 'M2')).toEqual({ tipo: 'propia' });
  });
});
