import { describe, expect, it } from 'vitest';

import { pedido, UUID_MOVIMIENTO, UUID_TURNO } from '../pruebas/ejemplos.js';

import { nuevoTurno } from './abrir-turno.js';
import { cerrarTurno } from './cerrar-turno.js';
import { esquemaMovimiento } from './movimiento.js';
import { armarRespaldo, leerRespaldo, nombreRespaldo, RespaldoInvalidoError } from './respaldo.js';

const AHORA = new Date('2026-12-09T23:50:00-03:00');
const turno = cerrarTurno(nuevoTurno(UUID_TURNO, 'noche', new Date('2026-12-09T19:00:00-03:00')), AHORA);
const movimiento = esquemaMovimiento.parse({
  id: UUID_MOVIMIENTO,
  turnoId: UUID_TURNO,
  tipo: 'egreso',
  monto: 3000,
  medioId: 'efectivo',
  descripcion: 'Detergente',
  creadoEn: '2026-12-09T20:00:00-03:00',
});

describe('respaldo', () => {
  it('se arma con lo del turno, se nombra y se vuelve a leer igual', () => {
    const otro = pedido({
      id: '0b6f1c1e-6a39-4c51-9a2b-3f0c8a1d2e99',
      turnoId: '0b6f1c1e-6a39-4c51-9a2b-3f0c8a1d2e98',
    });
    const respaldo = armarRespaldo({
      puesto: 'M1',
      turno,
      pedidos: [pedido(), otro],
      movimientos: [movimiento],
      ahora: AHORA,
    });
    expect(respaldo.pedidos).toHaveLength(1);
    expect(respaldo.movimientos).toHaveLength(1);
    expect(nombreRespaldo(respaldo)).toBe('respaldo-M1-2026-12-09-noche.json');
    expect(leerRespaldo(JSON.stringify(respaldo))).toEqual(respaldo);
  });

  it('un archivo roto, de otra cosa o de un turno abierto no se acepta', () => {
    expect(() => leerRespaldo('{no es json')).toThrow(RespaldoInvalidoError);
    expect(() => leerRespaldo('{"hola":1}')).toThrow(RespaldoInvalidoError);
    const respaldo = armarRespaldo({ puesto: 'M1', turno, pedidos: [], movimientos: [], ahora: AHORA });
    const abierto = { ...respaldo, turno: nuevoTurno(UUID_TURNO, 'noche', AHORA) };
    expect(() => leerRespaldo(JSON.stringify(abierto))).toThrow(RespaldoInvalidoError);
  });
});
