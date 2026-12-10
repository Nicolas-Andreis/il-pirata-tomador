import { describe, expect, it } from 'vitest';

import { HORA_ENTREGADO, HORA_TOMADO, UUID_TURNO } from '../pruebas/ejemplos.js';

import { esquemaTurno } from './turno.js';

const abierto = {
  id: UUID_TURNO,
  nombre: 'noche',
  fecha: '2026-12-09',
  abiertoEn: HORA_TOMADO,
  estado: 'abierto',
};

describe('esquemaTurno', () => {
  it('acepta un turno abierto y uno cerrado con su cierre', () => {
    expect(esquemaTurno.safeParse(abierto).success).toBe(true);
    const cerrado = {
      ...abierto,
      estado: 'cerrado',
      cerradoEn: HORA_ENTREGADO,
      cierre: {
        reales: { efectivo: 120000 },
        conteos: { efectivo: { billetes: { '20000': 6 }, otros: 0, tickets: [] } },
      },
    };
    expect(esquemaTurno.safeParse(cerrado).success).toBe(true);
  });

  it('un turno cerrado sin cierre no es válido', () => {
    expect(esquemaTurno.safeParse({ ...abierto, estado: 'cerrado' }).success).toBe(false);
  });

  it('rechaza un nombre de turno desconocido', () => {
    expect(esquemaTurno.safeParse({ ...abierto, nombre: 'tarde' }).success).toBe(false);
  });
});
