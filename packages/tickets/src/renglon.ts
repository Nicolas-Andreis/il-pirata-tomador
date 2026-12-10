import type { TamanoLetra } from './columnas.js';

export type Alineacion = 'izq' | 'centro' | 'der';

/** Estilo de un renglón. Todo es opcional: por defecto, letra normal alineada a la izquierda. */
export interface Estilo {
  tam?: TamanoLetra;
  alinear?: Alineacion;
  negrita?: boolean;
  subrayado?: boolean;
  /** Blanco sobre negro (franjas COCINA, PARA LAS 21:30, LLEVAR POSNET, bebidas y postres). */
  invertido?: boolean;
  /** Para lo que se saca o se cancela ("SACAR:", "NO PREPARAR:"). */
  tachado?: boolean;
}

/**
 * Un renglón lógico del ticket, antes de partirlo en líneas de papel.
 * Los tickets se arman como renglones (nunca HTML): de acá sale la impresión ESC/POS y la vista previa.
 */
export type Renglon =
  /** `sangria`: espacios a la izquierda en todas sus líneas (adicionales). */
  | ({ tipo: 'texto'; texto: string; sangria?: number } & Estilo)
  /** Texto a la izquierda y a la derecha en la misma línea (montos, número y hora). */
  | ({ tipo: 'columnas'; izquierda: string; derecha: string } & Omit<Estilo, 'alinear'>)
  | { tipo: 'separador' }
  | { tipo: 'logo' }
  | { tipo: 'corte' };

export const texto = (contenido: string, estilo: Estilo & { sangria?: number } = {}): Renglon => ({
  tipo: 'texto',
  texto: contenido,
  ...estilo,
});

export const columnas = (
  izquierda: string,
  derecha: string,
  estilo: Omit<Estilo, 'alinear'> = {},
): Renglon => ({
  tipo: 'columnas',
  izquierda,
  derecha,
  ...estilo,
});

export const SEPARADOR: Renglon = { tipo: 'separador' };
export const LOGO: Renglon = { tipo: 'logo' };
export const CORTE: Renglon = { tipo: 'corte' };
