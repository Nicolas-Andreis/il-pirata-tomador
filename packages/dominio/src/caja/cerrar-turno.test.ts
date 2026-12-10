import { describe, expect, it } from 'vitest';

import { nuevoTurno } from './abrir-turno.js';
import { cerrarTurno, contadoDelTurno, guardarBorrador, TurnoYaCerradoError } from './cerrar-turno.js';
import { esquemaCierreTurno } from './turno.js';

const AHORA = new Date('2026-12-09T23:50:00-03:00');
const abierto = () =>
  nuevoTurno('0b6f1c1e-6a39-4c51-9a2b-3f0c8a1d2e01', 'noche', new Date('2026-12-09T19:00:00-03:00'));
const contado = esquemaCierreTurno.parse({
  reales: { efectivo: 50000 },
  conteos: { efectivo: { billetes: { '10000': 5 }, otros: 0, tickets: [] } },
});

describe('cerrar turno', () => {
  it('el borrador se guarda en el turno abierto y pasa al cierre', () => {
    const conBorrador = guardarBorrador(abierto(), contado);
    expect(contadoDelTurno(conBorrador)).toEqual(contado);
    const cerrado = cerrarTurno(conBorrador, AHORA);
    expect(cerrado).toMatchObject({ estado: 'cerrado', cerradoEn: AHORA.toISOString(), cierre: contado });
    expect(cerrado).not.toHaveProperty('borrador');
    expect(contadoDelTurno(cerrado)).toEqual(contado);
  });

  it('sin contar nada cierra vacío; un turno cerrado no se vuelve a tocar', () => {
    expect(contadoDelTurno(abierto())).toEqual({ reales: {}, conteos: {}, otras: [] });
    const cerrado = cerrarTurno(abierto(), AHORA);
    expect(cerrado.estado === 'cerrado' && cerrado.cierre).toEqual({ reales: {}, conteos: {}, otras: [] });
    expect(() => cerrarTurno(cerrado, AHORA)).toThrow(TurnoYaCerradoError);
    expect(() => guardarBorrador(cerrado, contado)).toThrow(TurnoYaCerradoError);
  });
});
