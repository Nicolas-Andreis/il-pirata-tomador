/** Tamaños de letra de un renglón de ticket (ver docs/impresion.md). */
export type TamanoLetra = 'normal' | 'doble' | 'triple';

/**
 * Columnas que entran en un renglón de una comandera de 80 mm según el tamaño:
 * el doble y el triple ancho reducen las columnas a la mitad y a un tercio.
 */
export const COLUMNAS_POR_TAMANO: Readonly<Record<TamanoLetra, number>> = {
  normal: 48,
  doble: 24,
  triple: 16,
};
