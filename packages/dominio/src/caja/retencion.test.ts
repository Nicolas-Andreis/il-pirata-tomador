import { describe, expect, it } from 'vitest';

import { DIAS_DE_RETENCION, turnosVencidos } from './retencion.js';
import { esquemaTurno } from './turno.js';

const cierre = { reales: {}, conteos: {} };
const turno = (id: string, cerradoEn: string | null) =>
  esquemaTurno.parse({
    id,
    nombre: 'noche',
    fecha: '2026-12-01',
    abiertoEn: '2026-12-01T19:00:00-03:00',
    ...(cerradoEn === null ? { estado: 'abierto' } : { estado: 'cerrado', cerradoEn, cierre }),
  });

const AHORA = new Date('2026-12-09T23:00:00-03:00');

describe('turnosVencidos', () => {
  it('borra los cerrados hace más de 7 días y deja los de la última semana', () => {
    const viejo = turno('0b6f1c1e-6a39-4c51-9a2b-3f0c8a1d2e01', '2026-12-02T22:59:00-03:00');
    const justo = turno('0b6f1c1e-6a39-4c51-9a2b-3f0c8a1d2e02', '2026-12-02T23:00:00-03:00');
    const reciente = turno('0b6f1c1e-6a39-4c51-9a2b-3f0c8a1d2e03', '2026-12-08T23:30:00-03:00');
    expect(turnosVencidos([viejo, justo, reciente], AHORA)).toEqual([viejo]);
    expect(DIAS_DE_RETENCION).toBe(7);
  });

  it('nunca borra un turno abierto, aunque sea viejo', () => {
    expect(turnosVencidos([turno('0b6f1c1e-6a39-4c51-9a2b-3f0c8a1d2e04', null)], AHORA)).toEqual([]);
  });

  it('acepta otro plazo', () => {
    const ayer = turno('0b6f1c1e-6a39-4c51-9a2b-3f0c8a1d2e05', '2026-12-08T22:00:00-03:00');
    expect(turnosVencidos([ayer], AHORA, 1)).toEqual([ayer]);
  });
});
