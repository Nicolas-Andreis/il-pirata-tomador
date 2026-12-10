import { describe, expect, it } from 'vitest';

import { HORA_TOMADO } from '../pruebas/ejemplos.js';

import { colorReloj, demorado, minutosDesde, muestraReloj } from './reloj.js';

const aLos = (minutos: number) => new Date(new Date(HORA_TOMADO).getTime() + minutos * 60_000);

describe('reloj del pedido', () => {
  it('cuenta minutos enteros desde que se tomó', () => {
    expect(minutosDesde(HORA_TOMADO, aLos(15.9))).toBe(15);
    expect(minutosDesde(HORA_TOMADO, aLos(-1))).toBe(0);
  });

  it('gris hasta 19, ámbar de 20 a 39, rojo desde 40', () => {
    expect(colorReloj(19)).toBe('gris');
    expect(colorReloj(20)).toBe('ambar');
    expect(colorReloj(39)).toBe('ambar');
    expect(colorReloj(40)).toBe('rojo');
    expect(colorReloj(25, { ambar: 30, rojo: 60 })).toBe('gris');
  });

  it('entregados y cancelados no muestran reloj', () => {
    expect(muestraReloj({ estado: 'listo' })).toBe(true);
    expect(muestraReloj({ estado: 'entregado' })).toBe(false);
    expect(muestraReloj({ estado: 'listo', cancelado: { en: HORA_TOMADO } })).toBe(false);
  });

  it('demorado = 40 min o más sin entregar', () => {
    const pedido = { estado: 'en_cocina' as const, creadoEn: HORA_TOMADO };
    expect(demorado(pedido, aLos(39))).toBe(false);
    expect(demorado(pedido, aLos(40))).toBe(true);
    expect(demorado({ ...pedido, estado: 'entregado' }, aLos(90))).toBe(false);
  });
});
