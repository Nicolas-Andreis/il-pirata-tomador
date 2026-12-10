import { calcularCaja, esquemaConteo, esquemaTurno, pesos } from '@pirata/dominio';
import { describe, expect, it } from 'vitest';

import { HORA_TOMADO, medios, pedidoDelivery, pedidoMostrador, UUID_TURNO } from './pruebas/ejemplos.js';
import { textoPlano } from './pruebas/texto-plano.js';
import { armarTicketCaja } from './ticket-caja.js';

const turno = esquemaTurno.parse({
  id: UUID_TURNO,
  nombre: 'noche',
  fecha: '2026-12-09',
  abiertoEn: '2026-12-09T19:02:00-03:00',
  estado: 'abierto',
});

const pedidos = [
  pedidoMostrador({ pagos: [{ medioId: 'efectivo', monto: 63900 }] }),
  pedidoDelivery({ numero: 8, pagos: [{ medioId: 'clover', monto: 44600 }] }),
  pedidoMostrador({
    numero: 9,
    descuento: { tipo: 'porcentaje', valor: 25, alcance: [], nombre: 'Empleados', reglaId: 'e' },
    pagos: [{ medioId: 'empleados', monto: 47925 }],
  }),
  pedidoMostrador({ numero: 10 }),
  pedidoMostrador({ numero: 11, cancelado: { en: HORA_TOMADO } }),
];

describe('armarTicketCaja', () => {
  it('letra grande: esperado / contado / diferencia por medio, diferencia total y consumo interno', () => {
    const caja = calcularCaja(pedidos, [], medios, { efectivo: pesos(63500), clover: pesos(44600) });
    const conteos = {
      efectivo: esquemaConteo.parse({ billetes: { '20000': 3, '1000': 3 }, otros: 500, tickets: [] }),
      clover: esquemaConteo.parse({ billetes: {}, otros: 0, tickets: [30000, 14600] }),
    };
    const ticket = textoPlano(
      armarTicketCaja({ turno, caja, impresoEn: new Date('2026-12-09T23:50:00-03:00'), conteos }),
    );
    expect(ticket).toMatchSnapshot();
  });

  it('sin conteos ni reales: "sin contar" y sin consumo interno', () => {
    const caja = calcularCaja(
      [pedidos[0]].flatMap((pedido) => (pedido ? [pedido] : [])),
      [],
      medios.slice(0, 2),
      {},
    );
    const ticket = textoPlano(
      armarTicketCaja({ turno: { ...turno, nombre: 'mediodia' }, caja, impresoEn: new Date(HORA_TOMADO) }),
    );
    expect(ticket).toContain('sin contar');
    expect(ticket).toContain('MEDIODÍA');
    expect(ticket).not.toContain('CONSUMO INTERNO');
  });

  it('reporte de una PC para pasar a la caja global: solo lo del sistema', () => {
    const caja = calcularCaja(pedidos, [], medios, {});
    const ticket = textoPlano(
      armarTicketCaja({
        turno,
        caja,
        impresoEn: new Date('2026-12-09T23:50:00-03:00'),
        puesto: 'M2',
        pasarA: 'Mostrador 1',
      }),
    );
    expect(ticket).toContain('CAJA NOCHE');
    expect(ticket).toContain('M2 · Impreso 23:50');
    expect(ticket).toContain('PASAR A MOSTRADOR 1');
    expect(ticket).not.toContain('Contado');
    expect(ticket).not.toContain('DIFERENCIA');
    expect(ticket).not.toContain('Pedidos');
    expect(ticket).toMatchSnapshot();
  });

  it('caja global: lo copiado de otras PCs por medio y por PC', () => {
    const otras = [{ puesto: 'M2', montos: { efectivo: pesos(10000), empleados: pesos(2000) } }];
    const caja = calcularCaja(pedidos, [], medios, { efectivo: pesos(73900) }, otras);
    const ticket = textoPlano(
      armarTicketCaja({ turno, caja, impresoEn: new Date('2026-12-09T23:50:00-03:00'), puesto: 'M1' }),
    );
    expect(ticket).toContain('Incluye las cajas de M2');
    expect(ticket).toContain('CUADRA');
    expect(ticket).toMatchSnapshot();
  });
});
