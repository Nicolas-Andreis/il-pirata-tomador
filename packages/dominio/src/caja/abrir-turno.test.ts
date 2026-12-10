import { describe, expect, it } from 'vitest';

import { fechaLocal, NOMBRE_VISIBLE_TURNO, nuevoTurno, turnoSugerido } from './abrir-turno.js';

const ID = '0b6f1c1e-6a39-4c51-9a2b-000000000001';

describe('abrir turno', () => {
  it('la fecha es la del local, aunque en UTC ya sea otro día', () => {
    expect(fechaLocal(new Date('2026-12-10T01:30:00Z'))).toBe('2026-12-09');
  });

  it('sugiere Mediodía antes de las 17 y Noche desde las 17 (hora del local)', () => {
    expect(turnoSugerido(new Date('2026-12-09T12:00:00-03:00'))).toBe('mediodia');
    expect(turnoSugerido(new Date('2026-12-09T16:59:00-03:00'))).toBe('mediodia');
    expect(turnoSugerido(new Date('2026-12-09T17:00:00-03:00'))).toBe('noche');
    expect(turnoSugerido(new Date('2026-12-10T00:30:00-03:00'))).toBe('mediodia');
  });

  it('arma un turno abierto con su fecha', () => {
    expect(nuevoTurno(ID, 'noche', new Date('2026-12-09T19:00:00-03:00'))).toEqual({
      id: ID,
      nombre: 'noche',
      fecha: '2026-12-09',
      abiertoEn: '2026-12-09T22:00:00.000Z',
      estado: 'abierto',
    });
    expect(NOMBRE_VISIBLE_TURNO.mediodia).toBe('Mediodía');
  });
});
