import {
  calcularVuelto,
  estadoPago,
  horaDelComentario,
  envioCobrado,
  montoDescuento,
  pendienteDeCobro,
  pesos,
  subtotal,
  totalItem,
  totalPedido,
} from '@pirata/dominio';

import { formatearFecha, formatearHora, formatearPesos, nombreEnTicket, numeroDePedido } from './formato.js';
import { columnas, CORTE, LOGO, SEPARADOR, texto } from './renglon.js';

import type { Renglon } from './renglon.js';
import type { DescuentoPedido, Item, MedioPago, Pedido } from '@pirata/dominio';

export interface DatosTicketCliente {
  /** Medios de pago, para imprimir sus nombres y saber cuáles son efectivo (vuelto). */
  medios: readonly MedioPago[];
  /** Línea debajo del logo, por ejemplo "Lamadrid 360 · Bahía Blanca". */
  local: string;
  /** Nombre del puesto que lo tomó ("Mostrador 1"). */
  puesto: string;
  /** Reimpresión después de editar el pedido: sale marcado MODIFICADO arriba. */
  modificado?: boolean;
}

const SANGRIA = 2;

/**
 * Un producto en el ticket del cliente: grande, con el precio abajo a la derecha.
 * Bebidas y postres (lo que no va a cocina) salen invertidos, en negrita y subrayados:
 * es lo que más se olvida entregar.
 */
function renglonesDeItem(item: Item): Renglon[] {
  const resaltado = !item.vaACocina;
  // "»" existe en la tabla de caracteres de la comandera (WPC1252); "►" no.
  const marca = resaltado ? '» ' : '';
  return [
    texto(`${marca}${String(item.cantidad)} ${nombreEnTicket(item)}`, {
      tam: 'doble',
      ...(resaltado && { invertido: true, negrita: true, subrayado: true }),
    }),
    ...item.adicionales.map((adicional) =>
      texto(`+ ${adicional.nombre.toUpperCase()}`, { negrita: true, sangria: SANGRIA }),
    ),
    ...(item.nota === undefined
      ? []
      : [texto(`* ${item.nota.toUpperCase()}`, { tam: 'doble', negrita: true, sangria: SANGRIA })]),
    texto(item.regalo === undefined ? formatearPesos(totalItem(item)) : 'PROMO $0', { alinear: 'der' }),
  ];
}

function cliente(pedido: Pedido): Renglon[] {
  const { nombre, direccion, telefono, comentario } = pedido.cliente;
  if (pedido.tipo === 'delivery') {
    return [
      texto((direccion ?? '').toUpperCase(), { tam: 'doble' }),
      texto(`TEL ${telefono ?? ''}`, { tam: 'doble' }),
      ...(comentario ? [texto(`OBS: ${comentario.toUpperCase()}`, { tam: 'doble' })] : []),
    ];
  }
  return [
    texto((nombre ?? '').toUpperCase(), { tam: 'doble' }),
    ...(comentario ? [texto(`Obs: ${comentario}`)] : []),
  ];
}

function nombreDescuento(descuento: Exclude<DescuentoPedido, { tipo: 'ninguno' }>): string {
  return descuento.tipo === 'porcentaje'
    ? `Desc. ${descuento.nombre} ${String(descuento.valor)}%`
    : `Desc. ${descuento.nombre}`;
}

function totales(pedido: Pedido): Renglon[] {
  const descuento = montoDescuento(pedido.descuento, pedido.items);
  const envio = envioCobrado(pedido);
  return [
    columnas('Subtotal', formatearPesos(subtotal(pedido.items))),
    ...(pedido.descuento.tipo !== 'ninguno' && descuento > 0
      ? [columnas(nombreDescuento(pedido.descuento), formatearPesos(0 - descuento))]
      : []),
    ...(envio > 0 ? [columnas('Envío', formatearPesos(envio))] : []),
    columnas('TOTAL', formatearPesos(totalPedido(pedido)), { tam: 'doble' }),
  ];
}

/** Medios de pago o "A COBRAR"; con "paga con", el vuelto (invertido en delivery, para el cadete). */
function cobro(pedido: Pedido, medios: readonly MedioPago[]): Renglon[] {
  const medioPorId = new Map(medios.map((medio) => [medio.id, medio]));
  const total = totalPedido(pedido);
  const lineasDePago = pedido.pagos.map((pago) =>
    columnas(medioPorId.get(pago.medioId)?.nombre ?? pago.medioId, formatearPesos(pago.monto), {
      negrita: true,
    }),
  );
  const pagos = ((): Renglon[] => {
    switch (estadoPago(total, pedido.pagos)) {
      case 'sin_pago':
        return [texto('A COBRAR', { tam: 'doble', alinear: 'centro' })];
      case 'incompleto':
        return [
          ...lineasDePago,
          columnas('FALTA COBRAR', formatearPesos(pendienteDeCobro(total, pedido.pagos)), { tam: 'doble' }),
        ];
      case 'pagado':
      case 'excedido':
        return [texto('PAGADO', { tam: 'doble', invertido: true, alinear: 'centro' }), ...lineasDePago];
    }
  })();
  if (pedido.pagaCon === undefined) return pagos;
  const enEfectivo = pedido.pagos.filter((pago) => medioPorId.get(pago.medioId)?.cuentaComoEfectivo === true);
  const aCobrar = enEfectivo.length > 0 ? enEfectivo.reduce((suma, pago) => suma + pago.monto, 0) : total;
  const vuelto = calcularVuelto(pedido.pagaCon, pesos(aCobrar));
  return [
    ...pagos,
    columnas('PAGA CON', formatearPesos(pedido.pagaCon), { tam: 'doble' }),
    ...(vuelto.tipo === 'vuelto'
      ? [
          columnas('VUELTO', formatearPesos(vuelto.monto), {
            tam: 'doble',
            ...(pedido.tipo === 'delivery' && { invertido: true }),
          }),
        ]
      : []),
  ];
}

/**
 * Lo que necesita cocina, que recibe este mismo papel: en mostrador el nombre en triple
 * (se copia a la caja de pizza con fibrón) y, si el comentario pide un horario, "PARA LAS 21:30".
 */
function paraCocina(pedido: Pedido): Renglon[] {
  const hora = horaDelComentario(pedido.cliente.comentario);
  return [
    ...(pedido.tipo === 'mostrador'
      ? [SEPARADOR, texto((pedido.cliente.nombre ?? '').toUpperCase(), { tam: 'triple', alinear: 'centro' })]
      : []),
    ...(hora === null
      ? []
      : [SEPARADOR, texto(`PARA LAS ${hora}`, { tam: 'triple', invertido: true, alinear: 'centro' })]),
  ];
}

/**
 * Ticket del cliente, el único papel del pedido: lo usan el cliente, los cadetes y cocina (se lleva a mano).
 * Dirección y teléfono grandes, productos grandes con precio, total, cobro, LLEVAR POSNET,
 * y al pie el nombre y el horario para cocina.
 */
export function armarTicketCliente(pedido: Pedido, datos: DatosTicketCliente): Renglon[] {
  const tipo = pedido.tipo === 'delivery' ? 'DELIVERY' : 'MOSTRADOR';
  return [
    ...(datos.modificado === true
      ? [texto('MODIFICADO', { tam: 'doble', invertido: true, alinear: 'centro' })]
      : []),
    LOGO,
    texto(datos.local, { alinear: 'centro' }),
    SEPARADOR,
    columnas(numeroDePedido(pedido.puesto, pedido.numero), formatearHora(pedido.creadoEn), { tam: 'doble' }),
    texto(`${tipo} · ${formatearFecha(pedido.creadoEn)} · ${datos.puesto}`),
    SEPARADOR,
    ...cliente(pedido),
    SEPARADOR,
    ...pedido.items.flatMap(renglonesDeItem),
    SEPARADOR,
    ...totales(pedido),
    SEPARADOR,
    ...cobro(pedido, datos.medios),
    ...(pedido.tipo === 'delivery' && pedido.posnet
      ? [SEPARADOR, texto('LLEVAR POSNET', { tam: 'doble', invertido: true, alinear: 'centro' })]
      : []),
    ...paraCocina(pedido),
    SEPARADOR,
    texto('¡Gracias por elegirnos!', { alinear: 'centro' }),
    texto('No válido como factura', { alinear: 'centro' }),
    CORTE,
  ];
}
