import type { z } from 'zod';

/** Mensajes de error de una validación fallida (vacío si pasó). Sirve para comparar en los tests. */
export function mensajesDeError(resultado: z.ZodSafeParseResult<unknown>): string[] {
  return resultado.success ? [] : resultado.error.issues.map((problema) => problema.message);
}
