import { describe, expect, it } from 'vitest';

import { pesos } from '../plata/pesos.js';

import {
  calcularVuelto,
  estadoPago,
  montosPagaConSugeridos,
  pendienteDeCobro,
  totalPagado,
} from './cobro.js';

const pago = (medioId: string, monto: number) => ({ medioId, monto: pesos(monto) });
const total = pesos(26800);

describe('estado del pago', () => {
  it('sin pagos es "sin pago"', () => {
    expect(estadoPago(total, [])).toBe('sin_pago');
    expect(pendienteDeCobro(total, [])).toBe(26800);
  });

  it('pago combinado exacto queda pagado', () => {
    const pagos = [pago('efectivo', 20000), pago('transferencia-mp', 6800)];
    expect(totalPagado(pagos)).toBe(26800);
    expect(estadoPago(total, pagos)).toBe('pagado');
    expect(pendienteDeCobro(total, pagos)).toBe(0);
  });

  it('si falta plata queda incompleto y dice cuánto falta', () => {
    const pagos = [pago('efectivo', 20000)];
    expect(estadoPago(total, pagos)).toBe('incompleto');
    expect(pendienteDeCobro(total, pagos)).toBe(6800);
  });

  it('si los pagos suman de más queda excedido', () => {
    const pagos = [pago('efectivo', 20000), pago('clover', 10000)];
    expect(estadoPago(total, pagos)).toBe('excedido');
    expect(pendienteDeCobro(total, pagos)).toBe(0);
  });
});

describe('vuelto', () => {
  it('calcula el vuelto y, si no alcanza, cuánto falta', () => {
    expect(calcularVuelto(pesos(30000), total)).toEqual({ tipo: 'vuelto', monto: 3200 });
    expect(calcularVuelto(total, total)).toEqual({ tipo: 'vuelto', monto: 0 });
    expect(calcularVuelto(pesos(20000), total)).toEqual({ tipo: 'falta', monto: 6800 });
  });

  it('sugiere los billetes siguientes, sin repetir y de menor a mayor', () => {
    expect(montosPagaConSugeridos(total)).toEqual([27000, 28000, 30000, 40000]);
    expect(montosPagaConSugeridos(pesos(20000))).toEqual([21000, 22000, 30000, 40000]);
    expect(montosPagaConSugeridos(pesos(500))).toEqual([1000, 2000, 10000, 20000]);
    expect(montosPagaConSugeridos(pesos(19500))).toEqual([20000]);
  });
});
