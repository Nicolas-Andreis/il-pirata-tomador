import { datosFaltantes } from './datos-cliente.js';
import { esquemaPedido } from './pedido.js';

import type { DescuentoPedido } from './descuento-pedido.js';
import type { Item } from './item.js';
import type { Cliente, Pedido, TipoPedido } from './pedido.js';

/** Lo que falta para poder confirmar, en el orden en que se carga el pedido. */
export function faltaParaConfirmar(tipo: TipoPedido, cliente: Cliente, items: readonly Item[]): string[] {
  return [
    ...(items.length === 0 ? ['Agregá al menos un producto'] : []),
    ...datosFaltantes(tipo, cliente).map((dato) => dato.mensaje),
  ];
}

/** Número del próximo pedido del turno: el mayor + 1 (arranca en 1 en cada turno). */
export function siguienteNumero(numeros: readonly number[]): number {
  return Math.max(0, ...numeros) + 1;
}

export interface DatosNuevoPedido {
  id: string;
  turnoId: string;
  numero: number;
  puesto: string;
  tipo: TipoPedido;
  cliente: Cliente;
  posnet: boolean;
  items: readonly Item[];
  descuento: DescuentoPedido;
  envio: number;
  ahora: Date;
}

/** Datos del cliente sin espacios de más y sin los campos vacíos. */
export function clienteLimpio(cliente: Cliente): Cliente {
  return Object.fromEntries(
    Object.entries(cliente)
      .map(([campo, valor]) => [campo, valor?.trim()] as const)
      .filter(([, valor]) => valor !== undefined && valor !== ''),
  );
}

/** Pedido recién confirmado: en cocina, sin cobrar. Los campos vacíos del cliente no se guardan. */
export function armarPedido(datos: DatosNuevoPedido): Pedido {
  const cliente = clienteLimpio(datos.cliente);
  return esquemaPedido.parse({
    id: datos.id,
    turnoId: datos.turnoId,
    numero: datos.numero,
    tipo: datos.tipo,
    puesto: datos.puesto,
    cliente,
    items: datos.items,
    descuento: datos.descuento,
    envio: datos.tipo === 'delivery' ? datos.envio : 0,
    posnet: datos.tipo === 'delivery' && datos.posnet,
    pagos: [],
    estado: 'en_cocina',
    cargadoEnFudo: false,
    historial: [{ en: datos.ahora.toISOString(), texto: 'Tomado' }],
    creadoEn: datos.ahora.toISOString(),
  });
}
