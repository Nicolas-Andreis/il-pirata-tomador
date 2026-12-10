import { describe, expect, it } from 'vitest';

import { pedido } from '../pruebas/ejemplos.js';

import { faltaImprimir, registrarImpresion } from './impresion.js';

const AHORA = new Date('2026-12-09T21:10:00-03:00');

describe('impresión del ticket', () => {
  it('un pedido nuevo falta imprimir; al imprimirlo ya no, y queda en el historial', () => {
    const nuevo = pedido();
    expect(faltaImprimir(nuevo)).toBe(true);
    const impreso = registrarImpresion(nuevo, AHORA);
    expect(impreso.impresoEn).toBe(AHORA.toISOString());
    expect(impreso.historial.at(-1)).toEqual({ en: AHORA.toISOString(), texto: 'Ticket impreso' });
    expect(faltaImprimir(impreso)).toBe(false);
    expect(registrarImpresion(impreso, AHORA).historial.at(-1)?.texto).toBe('Ticket reimpreso');
  });

  it('editado después de imprimir, falta imprimir de nuevo; cancelado, nunca', () => {
    const impreso = registrarImpresion(pedido(), AHORA);
    expect(faltaImprimir({ ...impreso, modificadoEn: '2026-12-09T21:15:00-03:00' })).toBe(true);
    expect(faltaImprimir({ ...impreso, modificadoEn: '2026-12-09T21:05:00-03:00' })).toBe(false);
    expect(faltaImprimir(pedido({ cancelado: { en: '2026-12-09T21:05:00-03:00' } }))).toBe(false);
  });
});
