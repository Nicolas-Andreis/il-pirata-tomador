import { z } from 'zod';

import { esquemaFechaHora, esquemaTextoOpcional, esquemaUuid, textoObligatorio } from '../comunes.js';
import { esquemaMontoPositivo, esquemaPrecio } from '../plata/pesos.js';

import { datosFaltantes } from './datos-cliente.js';
import { esquemaDescuentoPedido } from './descuento-pedido.js';
import { esquemaItem } from './item.js';
import { esquemaPago } from './pago.js';

export const TIPOS_PEDIDO = ['mostrador', 'delivery'] as const;
export const esquemaTipoPedido = z.enum(TIPOS_PEDIDO);
export type TipoPedido = z.infer<typeof esquemaTipoPedido>;

/** Mostrador: en cocina → listo → entregado. Delivery suma "en camino" antes de entregado. */
export const ESTADOS_PEDIDO = ['en_cocina', 'listo', 'en_camino', 'entregado'] as const;
export const esquemaEstadoPedido = z.enum(ESTADOS_PEDIDO);
export type EstadoPedido = z.infer<typeof esquemaEstadoPedido>;

/** Código corto del puesto que tomó el pedido (M1, M2, PY): cada puesto numera por su cuenta (`M1-001`, `PY-001`). */
export const esquemaCodigoPuesto = z
  .string()
  .regex(
    /^[A-Z][A-Z0-9]?$/,
    'El código del puesto son 1 o 2 letras o números en mayúscula, empezando con letra (M1, PY)',
  );

/** Puesto de trabajo (cada PC es uno): Mostrador 1, Mostrador 2, PC PeYa. Se definen en el archivo de precios. */
export const esquemaPuesto = z.strictObject({
  codigo: esquemaCodigoPuesto,
  nombre: textoObligatorio('Falta el nombre del puesto'),
  /**
   * La PC que hace la caja global del local (Mostrador 1). Las demás imprimen su reporte y se copia
   * a mano en esta, porque los cupones de posnet y los billetes van mezclados. Sin ninguna marcada,
   * cada PC hace su propia caja completa.
   */
  cajaGlobal: z.boolean().optional(),
});
export type Puesto = z.infer<typeof esquemaPuesto>;

export const esquemaCliente = z.strictObject({
  nombre: esquemaTextoOpcional,
  direccion: esquemaTextoOpcional,
  telefono: esquemaTextoOpcional,
  comentario: esquemaTextoOpcional,
});

export type Cliente = z.infer<typeof esquemaCliente>;

const esquemaEntradaHistorial = z.strictObject({
  en: esquemaFechaHora,
  texto: z.string().trim().min(1),
});

const esquemaCancelacion = z.strictObject({
  motivo: esquemaTextoOpcional,
  en: esquemaFechaHora,
});

/** Pedido confirmado. Nada con plata se borra: un pedido se cancela con motivo y queda visible. */
export const esquemaPedido = z
  .strictObject({
    id: esquemaUuid,
    turnoId: esquemaUuid,
    /** Correlativo por turno y por puesto desde 1; se muestra con el código del puesto: `M1-001`. */
    numero: z.int().positive(),
    tipo: esquemaTipoPedido,
    puesto: esquemaCodigoPuesto,
    cliente: esquemaCliente,
    items: z.array(esquemaItem).min(1, 'El pedido no tiene productos'),
    descuento: esquemaDescuentoPedido,
    /** Costo de envío cobrado (solo delivery; 0 si se quitó). */
    envio: esquemaPrecio,
    /** Con cuánto paga en efectivo, para imprimir el vuelto. */
    pagaCon: esquemaMontoPositivo.optional(),
    /** Delivery: el ticket imprime LLEVAR POSNET. Es un aviso para el cadete, no un medio de pago. */
    posnet: z.boolean(),
    pagos: z.array(esquemaPago),
    estado: esquemaEstadoPedido,
    cancelado: esquemaCancelacion.optional(),
    cargadoEnFudo: z.boolean(),
    historial: z.array(esquemaEntradaHistorial),
    /** Inicio del reloj del pedido. */
    creadoEn: esquemaFechaHora,
    /** Última vez que se imprimió el ticket. Sin imprimir (o editado después), se imprime solo al salir. */
    impresoEn: esquemaFechaHora.optional(),
    /** Última vez que se editó: el ticket se reimprime marcado MODIFICADO. */
    modificadoEn: esquemaFechaHora.optional(),
    /** Al marcar Entregado: el reloj deja de mostrarse. */
    entregadoEn: esquemaFechaHora.optional(),
  })
  .superRefine((pedido, ctx) => {
    const problema = (message: string, path: (string | number)[]) => {
      ctx.addIssue({ code: 'custom', message, path });
    };
    for (const { campo, mensaje } of datosFaltantes(pedido.tipo, pedido.cliente))
      problema(mensaje, ['cliente', campo]);
    if (pedido.tipo === 'mostrador') {
      if (pedido.envio !== 0) problema('El envío solo se cobra en delivery', ['envio']);
      if (pedido.posnet) problema('Llevar posnet solo existe en delivery', ['posnet']);
      if (pedido.estado === 'en_camino') problema('En camino solo existe en delivery', ['estado']);
    }
    if ((pedido.estado === 'entregado') !== (pedido.entregadoEn !== undefined)) {
      problema('La hora de entrega va solo en pedidos entregados', ['entregadoEn']);
    }
    if (
      pedido.descuento.tipo !== 'ninguno' &&
      pedido.descuento.reglaId === undefined &&
      pedido.descuento.alcance.length > 0
    ) {
      problema('El descuento manual se aplica sobre todo el pedido', ['descuento', 'alcance']);
    }
  });

export type Pedido = z.infer<typeof esquemaPedido>;
/** Pedido tal como llega para validar (montos como números comunes). */
export type EntradaPedido = z.input<typeof esquemaPedido>;
