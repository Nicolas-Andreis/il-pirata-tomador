import { z } from 'zod';

const MENSAJE_ENTERO = 'El monto tiene que ser un número entero de pesos';

/**
 * Monto en pesos enteros. La plata nunca se guarda con decimales para evitar
 * errores de redondeo de coma flotante (regla 5 de CLAUDE.md).
 * Puede ser negativo (por ejemplo, una diferencia de caja faltante).
 */
export const esquemaPesos = z.int(MENSAJE_ENTERO).brand<'Pesos'>();

/** Precio o monto que puede ser cero (un regalo vale $ 0) pero nunca negativo. */
export const esquemaPrecio = z
  .int(MENSAJE_ENTERO)
  .nonnegative('El monto no puede ser negativo')
  .brand<'Pesos'>();

/** Monto mayor a cero (un pago, un movimiento de caja). */
export const esquemaMontoPositivo = z
  .int(MENSAJE_ENTERO)
  .positive('El monto tiene que ser mayor a cero')
  .brand<'Pesos'>();

export type Pesos = z.infer<typeof esquemaPesos>;

/** Se lanza cuando un monto no es un número entero de pesos. */
export class MontoInvalidoError extends Error {
  override readonly name = 'MontoInvalidoError';

  constructor(readonly valor: number) {
    super(`El monto ${String(valor)} no es un número entero de pesos`);
  }
}

/** Valida que el valor sea un entero seguro y lo devuelve como {@link Pesos}. */
export function pesos(valor: number): Pesos {
  const resultado = esquemaPesos.safeParse(valor);
  if (!resultado.success) {
    throw new MontoInvalidoError(valor);
  }
  return resultado.data;
}
