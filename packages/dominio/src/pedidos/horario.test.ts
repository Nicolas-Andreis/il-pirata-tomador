import { describe, expect, it } from 'vitest';

import { horaDelComentario } from './horario.js';

describe('horaDelComentario', () => {
  it.each([
    ['para las 21:30', '21:30'],
    ['21.30', '21:30'],
    ['retira 22 hs', '22:00'],
    ['22hs', '22:00'],
    ['a las 21 horas', '21:00'],
    ['para las 22', '22:00'],
    ['tipo 9:15', '09:15'],
    ['PARA LAS 23H', '23:00'],
  ])('en "%s" encuentra %s', (comentario, hora) => {
    expect(horaDelComentario(comentario)).toBe(hora);
  });

  it.each([
    ['sin cebolla'],
    ['timbre 2B, Calle Prueba 123'],
    ['tel 291 000-0000'],
    ['paga con $ 21.300'],
    ['25:00'],
    ['21:75'],
  ])('en "%s" no encuentra horario', (comentario) => {
    expect(horaDelComentario(comentario)).toBeNull();
  });

  it('sin comentario no hay horario', () => {
    expect(horaDelComentario(undefined)).toBeNull();
  });
});
