import type { Cliente, TipoPedido } from './pedido.js';

export interface DatoFaltante {
  campo: keyof Cliente;
  mensaje: string;
}

/** Mostrador pide el nombre; delivery, dirección y teléfono. El comentario nunca es obligatorio. */
export function datosFaltantes(tipo: TipoPedido, cliente: Cliente): DatoFaltante[] {
  const falta = (campo: keyof Cliente) => (cliente[campo]?.trim() ?? '') === '';
  if (tipo === 'mostrador') {
    return falta('nombre') ? [{ campo: 'nombre', mensaje: 'Falta el nombre del cliente' }] : [];
  }
  return [
    ...(falta('direccion') ? [{ campo: 'direccion' as const, mensaje: 'Falta la dirección' }] : []),
    ...(falta('telefono') ? [{ campo: 'telefono' as const, mensaje: 'Falta el teléfono' }] : []),
  ];
}
