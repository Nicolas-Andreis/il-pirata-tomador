import { describe, expect, it } from 'vitest';

import { esquemaPedido } from '../pedidos/pedido.js';
import { pesos } from '../plata/pesos.js';
import { HORA_TOMADO, pedido, pedidoDelivery, UUID_MOVIMIENTO, UUID_TURNO } from '../pruebas/ejemplos.js';

import { calcularCaja, MedioDePagoDesconocidoError } from './calcular-caja.js';
import { esquemaMedioPago } from './medio-pago.js';
import { esquemaMovimiento } from './movimiento.js';

const medio = (id: string, orden: number, cambios: Record<string, unknown> = {}) =>
  esquemaMedioPago.parse({
    id,
    nombre: id,
    cuentaComoEfectivo: false,
    consumoInterno: false,
    conteo: null,
    activo: true,
    orden,
    ...cambios,
  });

const efectivo = medio('efectivo', 1, { cuentaComoEfectivo: true, conteo: 'billetes' });
const clover = medio('clover', 2, { conteo: 'tickets' });
const empleados = medio('empleados', 9, { consumoInterno: true });
const viejo = medio('posnet-viejo', 5, { activo: false });
const medios = [empleados, clover, efectivo, viejo];

const pago = (medioId: string, monto: number) => ({ medioId, monto });

const movimiento = (tipo: 'ingreso' | 'egreso', monto: number, cambios: Record<string, unknown> = {}) =>
  esquemaMovimiento.parse({
    id: UUID_MOVIMIENTO,
    turnoId: UUID_TURNO,
    tipo,
    monto,
    medioId: 'efectivo',
    descripcion: 'detergente cocina',
    creadoEn: HORA_TOMADO,
    ...cambios,
  });

const cancelado = { en: HORA_TOMADO };

describe('calcularCaja', () => {
  const pedidos = [
    // 25.200 combinado: 20.000 efectivo + 5.200 clover
    pedido({ numero: 1, pagos: [pago('efectivo', 20000), pago('clover', 5200)] }),
    // delivery 25.200 + 1.600 de envío, en efectivo
    esquemaPedido.parse(pedidoDelivery({ numero: 2, pagos: [pago('efectivo', 26800)] })),
    // consumo interno con 25 %
    pedido({
      numero: 3,
      descuento: { tipo: 'porcentaje', valor: 25, alcance: [], nombre: 'Empleados', reglaId: 'empleados' },
      pagos: [pago('empleados', 18900)],
    }),
    // sin cobrar
    pedido({ numero: 4 }),
    // cancelado: no cuenta
    pedido({ numero: 5, pagos: [pago('efectivo', 25200)], cancelado }),
  ];
  const movimientos = [
    movimiento('egreso', 3500),
    movimiento('ingreso', 1000),
    movimiento('egreso', 900, { cancelado }),
  ];

  const caja = calcularCaja(pedidos, movimientos, medios, { efectivo: pesos(44000) });

  it('arma una fila por medio, en orden, sin los inactivos que no se usaron', () => {
    expect(caja.medios.map((fila) => fila.medioId)).toEqual(['efectivo', 'clover']);
  });

  it('efectivo: sistema + movimientos = esperado, y diferencia contra lo contado', () => {
    expect(caja.medios[0]).toEqual({
      medioId: 'efectivo',
      nombre: 'efectivo',
      cantidadPedidos: 2,
      sistema: 46800,
      movimientos: -2500,
      otrasPcs: 0,
      esperado: 44300,
      real: 44000,
      diferencia: -300,
    });
  });

  it('un medio sin real cargado no tiene diferencia', () => {
    expect(caja.medios[1]).toMatchObject({ sistema: 5200, esperado: 5200, real: null, diferencia: null });
  });

  it('el consumo interno solo se informa', () => {
    expect(caja.consumoInterno).toEqual([
      { medioId: 'empleados', nombre: 'empleados', cantidadPedidos: 1, sistema: 18900, otrasPcs: 0 },
    ]);
  });

  it('totales del turno sin los cancelados', () => {
    expect(caja).toMatchObject({
      pedidos: 4,
      cancelados: 1,
      vendido: 25200 + 26800 + 18900 + 25200,
      descuentos: 6300,
      envios: 1600,
      esperado: 44300 + 5200,
      real: 44000,
      diferencia: -300,
    });
  });

  it('lista los pedidos sin cobrar con lo que falta', () => {
    expect(caja.sinCobrar).toEqual([
      { pedidoId: pedidos[3]?.id, numero: 4, estado: 'sin_pago', total: 25200, pendiente: 25200 },
    ]);
    expect(caja.montoSinCobrar).toBe(25200);
  });

  it('muestra un medio inactivo si igual se usó en el turno', () => {
    const conViejo = calcularCaja([pedido({ pagos: [pago('posnet-viejo', 25200)] })], [], medios, {});
    expect(conViejo.medios.map((fila) => fila.medioId)).toContain('posnet-viejo');
  });

  it('un movimiento solo también hace aparecer un medio inactivo', () => {
    const conMovimiento = calcularCaja(
      [],
      [movimiento('ingreso', 100, { medioId: 'posnet-viejo' })],
      medios,
      {},
    );
    expect(conMovimiento.medios.map((fila) => fila.medioId)).toContain('posnet-viejo');
  });

  it('sobrante: diferencia positiva', () => {
    const sobra = calcularCaja([pedido({ pagos: [pago('efectivo', 25200)] })], [], medios, {
      efectivo: pesos(25500),
    });
    expect(sobra.medios[0]?.diferencia).toBe(300);
  });

  it('un turno vacío da todo en cero', () => {
    expect(calcularCaja([], [], medios, {})).toMatchObject({
      pedidos: 0,
      vendido: 0,
      esperado: 0,
      real: 0,
      diferencia: 0,
    });
  });

  it('caja global: suma lo copiado de otras PCs a lo esperado', () => {
    const otras = [
      { puesto: 'M2', montos: { efectivo: pesos(10000), clover: pesos(5000), empleados: pesos(2000) } },
      { puesto: 'PY', montos: { efectivo: pesos(-500), 'posnet-viejo': pesos(700) } },
    ];
    const global = calcularCaja(pedidos, movimientos, medios, { efectivo: pesos(53800) }, otras);
    expect(global.medios.map((fila) => [fila.medioId, fila.otrasPcs, fila.esperado])).toEqual([
      ['efectivo', 9500, 53800],
      ['clover', 5000, 10200],
      ['posnet-viejo', 700, 700],
    ]);
    expect(global.medios[0]?.diferencia).toBe(0);
    expect(global.consumoInterno[0]).toMatchObject({ sistema: 18900, otrasPcs: 2000 });
    expect(global.otrasPcs).toEqual([
      { puesto: 'M2', esperado: 15000 },
      { puesto: 'PY', esperado: 200 },
    ]);
    expect(global.conReal).toBe(true);
    expect(calcularCaja(pedidos, movimientos, medios, {}).conReal).toBe(false);
  });

  it('avisa si un pago usa un medio que no existe', () => {
    expect(() => calcularCaja([pedido({ pagos: [pago('bitcoin', 25200)] })], [], medios, {})).toThrow(
      MedioDePagoDesconocidoError,
    );
  });
});
