import { esquemaArchivoPrecios, explicarError } from '@pirata/dominio';

import type { BasePirata } from './base.js';
import type { ArchivoPrecios } from '@pirata/dominio';


/** Dónde está publicado el archivo de precios (junto a la app). */
export const RUTA_PRECIOS = './config/precios.json';
const CLAVE_ULTIMOS = 'ultimos-precios';

/**
 * - `al_dia`: se leyó el archivo publicado y está bien.
 * - `con_error`: el archivo publicado tiene un error; se usan los últimos buenos de esta PC (si hay).
 * - `sin_conexion`: no se pudo descargar; se usan los últimos buenos de esta PC (si hay).
 */
export type EstadoPrecios =
  | { estado: 'al_dia'; precios: ArchivoPrecios }
  | { estado: 'con_error'; precios: ArchivoPrecios | null; error: string }
  | { estado: 'sin_conexion'; precios: ArchivoPrecios | null };

/** Descarga el archivo de precios, lo revisa y guarda el último bueno en la PC. Nunca rompe la app. */
export async function cargarPrecios(base: BasePirata, traer: typeof fetch = fetch): Promise<EstadoPrecios> {
  let texto: string;
  try {
    const respuesta = await traer(RUTA_PRECIOS, { cache: 'no-cache' });
    if (!respuesta.ok) throw new Error(`Respuesta ${String(respuesta.status)}`);
    texto = await respuesta.text();
  } catch {
    return { estado: 'sin_conexion', precios: await ultimosBuenos(base) };
  }

  let crudo: unknown;
  try {
    crudo = JSON.parse(texto);
  } catch {
    return {
      estado: 'con_error',
      precios: await ultimosBuenos(base),
      error: 'El archivo no está bien escrito (falta o sobra una coma, una comilla o una llave)',
    };
  }

  const resultado = esquemaArchivoPrecios.safeParse(crudo);
  if (!resultado.success) {
    return { estado: 'con_error', precios: await ultimosBuenos(base), error: explicarError(resultado.error) };
  }
  await base.config.put({ clave: CLAVE_ULTIMOS, valor: crudo });
  return { estado: 'al_dia', precios: resultado.data };
}

async function ultimosBuenos(base: BasePirata): Promise<ArchivoPrecios | null> {
  const guardado = await base.config.get(CLAVE_ULTIMOS);
  const resultado = esquemaArchivoPrecios.safeParse(guardado?.valor);
  return resultado.success ? resultado.data : null;
}
