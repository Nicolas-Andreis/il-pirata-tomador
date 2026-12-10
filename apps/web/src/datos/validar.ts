import type { z } from 'zod';

/** Un dato guardado en la PC no tiene el formato esperado (se rompió o es de otra versión). */
export class DatoGuardadoInvalidoError extends Error {
  constructor(
    readonly que: string,
    readonly detalle: string,
  ) {
    super(`Hay un dato guardado que no se puede leer (${que}).`);
    this.name = 'DatoGuardadoInvalidoError';
  }
}

/** Valida lo que se lee del disco con el mismo esquema del dominio: nunca se muestra un dato roto. */
export function validar<T extends z.ZodType>(esquema: T, valor: unknown, que: string): z.infer<T> {
  const resultado = esquema.safeParse(valor);
  if (!resultado.success) throw new DatoGuardadoInvalidoError(que, resultado.error.message);
  return resultado.data;
}
