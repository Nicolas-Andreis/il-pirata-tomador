import { describe, expect, it } from 'vitest';

import {
  formatearDia,
  formatearFecha,
  formatearHora,
  formatearPesos,
  nombreEnTicket,
  numeroDePedido,
} from './formato.js';

describe('formato', () => {
  it('pesos con punto de miles y signo', () => {
    expect(formatearPesos(26800)).toBe('$26.800');
    expect(formatearPesos(1234567)).toBe('$1.234.567');
    expect(formatearPesos(0)).toBe('$0');
    expect(formatearPesos(-300)).toBe('-$300');
  });

  it('número de pedido con la letra de la PC y tres cifras', () => {
    expect(numeroDePedido('M1', 7)).toBe('M1-007');
    expect(numeroDePedido('A', 12)).toBe('A-012');
    expect(numeroDePedido('B', 1234)).toBe('B-1234');
  });

  it('hora y fecha siempre en hora argentina', () => {
    expect(formatearHora('2026-12-10T00:30:00Z')).toBe('21:30');
    expect(formatearFecha('2026-12-10T00:30:00Z')).toBe('09/12/2026');
    expect(formatearDia('2026-12-09')).toBe('09/12/2026');
  });
});

describe('nombreEnTicket', () => {
  it('nunca dice pizza ni entera', () => {
    expect(nombreEnTicket({ nombre: 'Muzzarella', presentacion: 'Entera' })).toBe('MUZZARELLA');
    expect(nombreEnTicket({ nombre: 'Muzzarella', presentacion: 'Media' })).toBe('MEDIA MUZZARELLA');
  });

  it('suma la variante', () => {
    expect(nombreEnTicket({ nombre: 'Imperial variedades 473 cc', variante: 'IPA' })).toBe(
      'IMPERIAL VARIEDADES 473 CC IPA',
    );
  });
});
