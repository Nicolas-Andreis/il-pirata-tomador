import { describe, expect, it } from 'vitest';

import { datosFaltantes } from './datos-cliente.js';

describe('datosFaltantes', () => {
  it('mostrador pide solo el nombre', () => {
    expect(datosFaltantes('mostrador', { nombre: '  ' })).toEqual([
      { campo: 'nombre', mensaje: 'Falta el nombre del cliente' },
    ]);
    expect(datosFaltantes('mostrador', { nombre: 'Juli' })).toEqual([]);
  });

  it('delivery pide dirección y teléfono', () => {
    expect(datosFaltantes('delivery', { nombre: 'Juli' }).map((dato) => dato.campo)).toEqual([
      'direccion',
      'telefono',
    ]);
    expect(datosFaltantes('delivery', { direccion: 'Lamadrid 360' })).toEqual([
      { campo: 'telefono', mensaje: 'Falta el teléfono' },
    ]);
    expect(datosFaltantes('delivery', { direccion: 'Lamadrid 360', telefono: '291 555' })).toEqual([]);
  });
});
