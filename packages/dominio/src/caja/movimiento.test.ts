import { describe, expect, it } from 'vitest';

import { HORA_TOMADO, UUID_MOVIMIENTO, UUID_TURNO } from '../pruebas/ejemplos.js';
import { mensajesDeError } from '../pruebas/mensajes.js';

import { esquemaMovimiento } from './movimiento.js';

const detergente = {
  id: UUID_MOVIMIENTO,
  turnoId: UUID_TURNO,
  tipo: 'egreso',
  monto: 3500,
  medioId: 'efectivo',
  descripcion: 'detergente cocina',
  creadoEn: HORA_TOMADO,
};

describe('esquemaMovimiento', () => {
  it('acepta un egreso y uno cancelado con motivo', () => {
    expect(esquemaMovimiento.safeParse(detergente).success).toBe(true);
    const cancelado = {
      ...detergente,
      cancelado: { motivo: 'se cargó dos veces', en: HORA_TOMADO },
    };
    expect(esquemaMovimiento.safeParse(cancelado).success).toBe(true);
  });

  it('exige descripción y monto mayor a cero', () => {
    expect(
      mensajesDeError(esquemaMovimiento.safeParse({ ...detergente, descripcion: ' ', monto: 0 })),
    ).toEqual(['El monto tiene que ser mayor a cero', 'Falta la descripción del movimiento']);
  });
});
