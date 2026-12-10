import { describe, expect, it } from 'vitest';

import { mensajesDeError } from '../pruebas/mensajes.js';

import { esquemaMedioPago } from './medio-pago.js';

const efectivo = {
  id: 'efectivo',
  nombre: 'Efectivo',
  cuentaComoEfectivo: true,
  consumoInterno: false,
  conteo: 'billetes',
  activo: true,
  orden: 1,
};

const empleados = {
  id: 'empleados',
  nombre: 'Empleados',
  cuentaComoEfectivo: false,
  consumoInterno: true,
  conteo: null,
  activo: true,
  orden: 9,
};

describe('esquemaMedioPago', () => {
  it('acepta efectivo con billetes, posnet con tickets y consumo interno sin conteo', () => {
    expect(esquemaMedioPago.safeParse(efectivo).success).toBe(true);
    expect(
      esquemaMedioPago.safeParse({ ...efectivo, id: 'clover', cuentaComoEfectivo: false, conteo: 'tickets' })
        .success,
    ).toBe(true);
    expect(esquemaMedioPago.safeParse(empleados).success).toBe(true);
  });

  it('el consumo interno no se cuenta ni cuenta como efectivo', () => {
    expect(mensajesDeError(esquemaMedioPago.safeParse({ ...empleados, conteo: 'billetes' }))).toEqual([
      'El consumo interno no se cuenta en la caja',
    ]);
    expect(mensajesDeError(esquemaMedioPago.safeParse({ ...empleados, cuentaComoEfectivo: true }))).toEqual([
      'El consumo interno no cuenta como efectivo',
    ]);
  });
});
