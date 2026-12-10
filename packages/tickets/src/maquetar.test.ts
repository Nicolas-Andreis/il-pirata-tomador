import { describe, expect, it } from 'vitest';

import { maquetar, partirEnLineas } from './maquetar.js';
import { columnas, CORTE, LOGO, SEPARADOR, texto } from './renglon.js';

describe('partirEnLineas', () => {
  it('parte en palabras sin cortarlas', () => {
    expect(partirEnLineas('1 HUEVO Y CEBOLLA CON JAMON', 16)).toEqual(['1 HUEVO Y', 'CEBOLLA CON', 'JAMON']);
  });

  it('solo corta una palabra más larga que todo el ancho', () => {
    expect(partirEnLineas('AB ABCDEFGHIJ XY', 4)).toEqual(['AB', 'ABCD', 'EFGH', 'IJ', 'XY']);
  });

  it('un texto vacío es una línea vacía', () => {
    expect(partirEnLineas('   ', 10)).toEqual(['']);
  });
});

describe('maquetar', () => {
  it('usa 48, 24 y 16 columnas según el tamaño y alinea', () => {
    const lineas = maquetar([
      texto('HOLA', { tam: 'triple', alinear: 'centro' }),
      texto('$100', { tam: 'doble', alinear: 'der' }),
      texto('chau'),
    ]);
    expect(lineas).toEqual([
      { tipo: 'texto', texto: '      HOLA      ', tam: 'triple' },
      { tipo: 'texto', texto: '                    $100', tam: 'doble' },
      { tipo: 'texto', texto: 'chau'.padEnd(48), tam: 'normal' },
    ]);
  });

  it('pone izquierda y derecha en la misma línea si entran', () => {
    expect(maquetar([columnas('C-007', '21:05', { tam: 'doble', negrita: true })])).toEqual([
      { tipo: 'texto', texto: 'C-007              21:05', tam: 'doble', negrita: true },
    ]);
  });

  it('si no entran juntas, la derecha baja sola alineada a la derecha', () => {
    const lineas = maquetar([columnas('DESCUENTO EMPLEADOS', '-$6.300', { tam: 'doble' })]);
    expect(lineas.map((linea) => (linea.tipo === 'texto' ? linea.texto : ''))).toEqual([
      'DESCUENTO EMPLEADOS     ',
      '                 -$6.300',
    ]);
  });

  it('respeta la sangría en todas las líneas y copia los estilos', () => {
    const lineas = maquetar([
      texto('+ ADIC. PANCETA Y HUEVO FRITO', {
        tam: 'doble',
        sangria: 2,
        tachado: true,
        subrayado: true,
        invertido: true,
      }),
    ]);
    expect(lineas).toEqual([
      {
        tipo: 'texto',
        texto: '  + ADIC. PANCETA Y     ',
        tam: 'doble',
        tachado: true,
        subrayado: true,
        invertido: true,
      },
      {
        tipo: 'texto',
        texto: '  HUEVO FRITO           ',
        tam: 'doble',
        tachado: true,
        subrayado: true,
        invertido: true,
      },
    ]);
  });

  it('deja pasar separador, logo y corte', () => {
    expect(maquetar([SEPARADOR, LOGO, CORTE])).toEqual([
      { tipo: 'separador' },
      { tipo: 'logo' },
      { tipo: 'corte' },
    ]);
  });
});
