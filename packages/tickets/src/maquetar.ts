import { COLUMNAS_POR_TAMANO } from './columnas.js';

import type { TamanoLetra } from './columnas.js';
import type { Estilo, Renglon } from './renglon.js';

/** Línea de papel ya armada: el texto entra justo en el ancho y ya viene alineado con espacios. */
export type LineaPapel =
  | ({ tipo: 'texto'; texto: string; tam: TamanoLetra } & Omit<Estilo, 'tam' | 'alinear'>)
  | { tipo: 'separador' | 'logo' | 'corte' };

/**
 * Parte un texto en líneas de `ancho` columnas sin cortar palabras. Solo una palabra
 * más larga que el ancho entero se corta (no hay otra forma de que entre).
 */
export function partirEnLineas(contenido: string, ancho: number): string[] {
  const lineas: string[] = [];
  let actual = '';
  for (const palabra of contenido.split(/\s+/).filter((parte) => parte.length > 0)) {
    let resto = palabra;
    while (resto.length > ancho) {
      if (actual.length > 0) lineas.push(actual);
      lineas.push(resto.slice(0, ancho));
      resto = resto.slice(ancho);
      actual = '';
    }
    if (actual.length === 0) actual = resto;
    else if (actual.length + 1 + resto.length <= ancho) actual = `${actual} ${resto}`;
    else {
      lineas.push(actual);
      actual = resto;
    }
  }
  if (actual.length > 0 || lineas.length === 0) lineas.push(actual);
  return lineas;
}

function alinear(linea: string, ancho: number, alineacion: Estilo['alinear']): string {
  const libre = ancho - linea.length;
  switch (alineacion) {
    case 'centro':
      return ' '.repeat(Math.floor(libre / 2)) + linea + ' '.repeat(Math.ceil(libre / 2));
    case 'der':
      return ' '.repeat(libre) + linea;
    case 'izq':
    case undefined:
      return linea + ' '.repeat(libre);
  }
}

function estiloDe(renglon: Omit<Estilo, 'tam' | 'alinear'>): Omit<Estilo, 'tam' | 'alinear'> {
  const { negrita, subrayado, invertido, tachado } = renglon;
  return {
    ...(negrita === true && { negrita }),
    ...(subrayado === true && { subrayado }),
    ...(invertido === true && { invertido }),
    ...(tachado === true && { tachado }),
  };
}

/** Izquierda y derecha en la misma línea; si no entran juntas, la derecha va sola en la última línea. */
function lineasEnColumnas(izquierda: string, derecha: string, ancho: number): string[] {
  const lineas = partirEnLineas(izquierda, ancho);
  const ultima = lineas.at(-1) ?? '';
  if (ultima.length + 1 + derecha.length <= ancho) {
    lineas[lineas.length - 1] = ultima + ' '.repeat(ancho - ultima.length - derecha.length) + derecha;
    return lineas.map((linea) => linea.padEnd(ancho));
  }
  return [...lineas.map((linea) => linea.padEnd(ancho)), alinear(derecha, ancho, 'der')];
}

function lineasDeTexto(
  contenido: string,
  ancho: number,
  alineacion: Estilo['alinear'],
  sangria: number,
): string[] {
  const margen = ' '.repeat(sangria);
  return partirEnLineas(contenido, ancho - sangria).map((linea) =>
    alinear(margen + linea, ancho, alineacion),
  );
}

/** Convierte los renglones lógicos en líneas de papel según el ancho de cada tamaño de letra. */
export function maquetar(renglones: readonly Renglon[]): LineaPapel[] {
  return renglones.flatMap((renglon): LineaPapel[] => {
    if (renglon.tipo !== 'texto' && renglon.tipo !== 'columnas') return [{ tipo: renglon.tipo }];
    const tam = renglon.tam ?? 'normal';
    const ancho = COLUMNAS_POR_TAMANO[tam];
    const lineas =
      renglon.tipo === 'texto'
        ? lineasDeTexto(renglon.texto, ancho, renglon.alinear, renglon.sangria ?? 0)
        : lineasEnColumnas(renglon.izquierda, renglon.derecha, ancho);
    return lineas.map((linea) => ({ tipo: 'texto', texto: linea, tam, ...estiloDe(renglon) }));
  });
}
