import { describe, expect, it } from 'vitest';

import { esquemaFecha, esquemaFechaHora, esquemaId, esquemaTextoOpcional, esquemaUuid } from './comunes.js';

describe('esquemas comunes', () => {
  it('recorta los identificadores y rechaza los vacíos', () => {
    expect(esquemaId.parse('  efectivo ')).toBe('efectivo');
    expect(esquemaId.safeParse('   ').success).toBe(false);
  });

  it('valida uuid, fecha y fecha con hora y zona', () => {
    expect(esquemaUuid.safeParse('no-es-uuid').success).toBe(false);
    expect(esquemaFecha.safeParse('2026-12-09').success).toBe(true);
    expect(esquemaFecha.safeParse('09/12/2026').success).toBe(false);
    expect(esquemaFechaHora.safeParse('2026-12-09T21:30:00-03:00').success).toBe(true);
    expect(esquemaFechaHora.safeParse('2026-12-09 21:30').success).toBe(false);
  });

  it('recorta los textos opcionales', () => {
    expect(esquemaTextoOpcional.parse('  para las 21:30 ')).toBe('para las 21:30');
    expect(esquemaTextoOpcional.parse(undefined)).toBeUndefined();
  });
});
