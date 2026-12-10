import { z } from 'zod';

/** Identificador legible (catálogo, medios de pago): `pizza-01-muzzarella`, `efectivo`. */
export const esquemaId = z.string().trim().min(1, 'Falta el identificador');

/** Identificador generado por la app para registros (pedidos, turnos, movimientos). */
export const esquemaUuid = z.uuid('El identificador no es válido');

/** Fecha y hora ISO con zona horaria, por ejemplo `2026-12-09T21:30:00-03:00`. */
export const esquemaFechaHora = z.iso.datetime({ offset: true, error: 'La fecha y hora no es válida' });

/** Fecha ISO sin hora, por ejemplo `2026-12-09`. */
export const esquemaFecha = z.iso.date('La fecha no es válida');

/** Texto obligatorio: se recortan los espacios y no puede quedar vacío. */
export function textoObligatorio(mensaje: string) {
  return z.string().trim().min(1, mensaje);
}

/** Texto libre opcional (comentarios, motivos): se recortan los espacios. */
export const esquemaTextoOpcional = z.string().trim().optional();
