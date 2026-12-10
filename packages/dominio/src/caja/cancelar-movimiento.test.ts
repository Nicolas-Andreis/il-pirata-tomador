import { describe, expect, it } from 'vitest';

import { UUID_MOVIMIENTO, UUID_TURNO } from '../pruebas/ejemplos.js';

import { cancelarMovimiento, esquemaMovimiento, MovimientoYaCanceladoError } from './movimiento.js';

const AHORA = new Date('2026-12-09T22:00:00-03:00');
const movimiento = esquemaMovimiento.parse({
  id: UUID_MOVIMIENTO,
  turnoId: UUID_TURNO,
  tipo: 'egreso',
  monto: 3000,
  medioId: 'efectivo',
  descripcion: 'Detergente',
  creadoEn: '2026-12-09T20:00:00-03:00',
});

describe('cancelar movimiento', () => {
  it('con motivo, sin motivo, y no dos veces', () => {
    const cancelado = cancelarMovimiento(movimiento, '  se cargó dos veces ', AHORA);
    expect(cancelado.cancelado).toEqual({ en: AHORA.toISOString(), motivo: 'se cargó dos veces' });
    expect(cancelarMovimiento(movimiento, '  ', AHORA).cancelado).toEqual({ en: AHORA.toISOString() });
    expect(() => cancelarMovimiento(cancelado, '', AHORA)).toThrow(MovimientoYaCanceladoError);
  });
});
