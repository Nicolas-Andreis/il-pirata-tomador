import { describe, expect, it } from 'vitest';

import { esquemaMedioPago } from '../caja/medio-pago.js';
import { pedido } from '../pruebas/ejemplos.js';

import { CobroInvalidoError, efectivoDelCobro, registrarCobro } from './registrar-cobro.js';

const medio = (id: string, cuentaComoEfectivo: boolean) =>
  esquemaMedioPago.parse({
    id,
    nombre: id,
    cuentaComoEfectivo,
    consumoInterno: false,
    conteo: null,
    activo: true,
    orden: 0,
  });
const AHORA = new Date('2026-12-09T21:40:00-03:00');
const medios = [medio('efectivo', true), medio('efectivo-cadetes', true), medio('mp', false)];

describe('efectivoDelCobro', () => {
  it('suma solo los medios en efectivo', () => {
    const pagos = [
      { medioId: 'efectivo', monto: 1000 },
      { medioId: 'mp', monto: 500 },
      { medioId: 'efectivo-cadetes', monto: 200 },
    ];
    expect(efectivoDelCobro(pagos, medios)).toBe(1200);
  });
});

describe('registrarCobro', () => {
  const sinCobrar = pedido();
  const total = 25200;

  it('guarda los pagos y el "paga con" cuando hay efectivo', () => {
    const cobrado = registrarCobro(
      sinCobrar,
      [
        { medioId: 'efectivo', monto: 20000 },
        { medioId: 'mp', monto: total - 20000 },
      ],
      30000,
      medios,
      AHORA,
    );
    expect(cobrado.pagos).toHaveLength(2);
    expect(cobrado.pagaCon).toBe(30000);
    expect(cobrado.historial.at(-1)).toEqual({ en: AHORA.toISOString(), texto: 'Cobrado' });
    expect(
      registrarCobro(cobrado, [{ medioId: 'mp', monto: total }], null, medios, AHORA).historial.at(-1)?.texto,
    ).toBe('Cobro cambiado');
  });

  it('sin efectivo o si no alcanza, no guarda el "paga con"', () => {
    expect(
      registrarCobro(sinCobrar, [{ medioId: 'mp', monto: total }], 30000, medios, AHORA),
    ).not.toHaveProperty('pagaCon');
    expect(
      registrarCobro(
        { ...sinCobrar, pagaCon: total } as typeof sinCobrar,
        [{ medioId: 'efectivo', monto: total }],
        100,
        medios,
        AHORA,
      ),
    ).not.toHaveProperty('pagaCon');
  });

  it('no cobra si los pagos no dan justo el total', () => {
    expect(() => registrarCobro(sinCobrar, [{ medioId: 'mp', monto: 100 }], null, medios, AHORA)).toThrow(
      CobroInvalidoError,
    );
    expect(() => registrarCobro(sinCobrar, [], null, medios, AHORA)).toThrow(
      'Los pagos no suman el total del pedido',
    );
  });
});
