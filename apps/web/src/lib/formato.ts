const PESOS = new Intl.NumberFormat('es-AR', { maximumFractionDigits: 0 });

/** Plata en pantalla: `$ 33.700`, o `-$ 3.500` si es negativa (pesos enteros). */
export function formatoPesos(monto: number): string {
  return monto < 0 ? `-$ ${PESOS.format(-monto)}` : `$ ${PESOS.format(monto)}`;
}

/** Precio corto para botones chicos: `33.700`. */
export function formatoNumero(monto: number): string {
  return PESOS.format(monto);
}

/** Lo que se escribió en un campo de plata, solo con los dígitos: "$ 1.500" → 1500; vacío → `null`. */
export function numeroEscrito(texto: string): number | null {
  const digitos = texto.replace(/\D/g, '');
  return digitos === '' ? null : Number(digitos);
}

const HORA = new Intl.DateTimeFormat('es-AR', {
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'America/Argentina/Buenos_Aires',
});

/** Hora del local de una fecha guardada: `21:05`. */
export function formatoHora(fechaHora: string): string {
  return HORA.format(new Date(fechaHora));
}

/** Fecha guardada (`2026-12-09`) como se lee en el local: `09/12/2026`. */
export function formatoFecha(fecha: string): string {
  const [anio, mes, dia] = fecha.split('-');
  return `${dia ?? ''}/${mes ?? ''}/${anio ?? ''}`;
}
