import { estadoPago, pendienteDeCobro } from '../pedidos/cobro.js';
import { envioCobrado, montoDescuento, totalPedido } from '../pedidos/totales.js';
import { pesos } from '../plata/pesos.js';

import type { EstadoPago } from '../pedidos/cobro.js';
import type { Pedido } from '../pedidos/pedido.js';
import type { Pesos } from '../plata/pesos.js';
import type { MedioPago } from './medio-pago.js';
import type { Movimiento } from './movimiento.js';
import type { CajaOtraPc } from './turno.js';

/** Se lanza si un pago o movimiento usa un medio que no está en la lista de medios de pago. */
export class MedioDePagoDesconocidoError extends Error {
  override readonly name = 'MedioDePagoDesconocidoError';

  constructor(readonly medioId: string) {
    super(`El medio de pago ${medioId} no existe`);
  }
}

/** Una fila de la tabla de caja: lo que dice el sistema, lo contado y la diferencia. */
export interface FilaCaja {
  medioId: string;
  nombre: string;
  cantidadPedidos: number;
  /** Cobrado con este medio en pedidos del turno. */
  sistema: Pesos;
  /** Ingresos − egresos con este medio. */
  movimientos: Pesos;
  /** Lo copiado de las cajas de otras PCs (solo en la caja global). */
  otrasPcs: Pesos;
  esperado: Pesos;
  /** Lo contado a mano (`null` si todavía no se cargó). */
  real: Pesos | null;
  /** real − esperado: positivo = sobrante, negativo = faltante (`null` sin real). */
  diferencia: Pesos | null;
}

/** Consumo interno (Tuna/Pedro, Empleados): solo se informa, sin real ni diferencia. */
export type FilaConsumoInterno = Pick<
  FilaCaja,
  'medioId' | 'nombre' | 'cantidadPedidos' | 'sistema' | 'otrasPcs'
>;

export interface PedidoSinCobrar {
  pedidoId: string;
  numero: number;
  estado: Exclude<EstadoPago, 'pagado'>;
  total: Pesos;
  pendiente: Pesos;
}

export interface Caja {
  medios: FilaCaja[];
  consumoInterno: FilaConsumoInterno[];
  pedidos: number;
  vendido: Pesos;
  descuentos: Pesos;
  envios: Pesos;
  cancelados: number;
  sinCobrar: PedidoSinCobrar[];
  montoSinCobrar: Pesos;
  /** Totales de los medios que se cuentan; real y diferencia solo de los que tienen real cargado. */
  esperado: Pesos;
  real: Pesos;
  diferencia: Pesos;
  /** `true` si se cargó el real de algún medio (sin eso no hay diferencia que mostrar). */
  conReal: boolean;
  /** Total esperado de cada otra PC copiada (sin consumo interno). */
  otrasPcs: { puesto: string; esperado: Pesos }[];
}

const sumar = (valores: readonly number[]): Pesos => pesos(valores.reduce((suma, valor) => suma + valor, 0));

interface Acumulado {
  cantidadPedidos: number;
  sistema: number;
  movimientos: number;
  otrasPcs: number;
}

function acumularPorMedio(
  pedidos: readonly Pedido[],
  movimientos: readonly Movimiento[],
  medios: readonly MedioPago[],
  otras: readonly CajaOtraPc[],
): { medio: MedioPago; acumulado: Acumulado }[] {
  const entradas = medios.map((medio) => ({
    medio,
    acumulado: { cantidadPedidos: 0, sistema: 0, movimientos: 0, otrasPcs: 0 },
  }));
  const porMedio = new Map(entradas.map(({ medio, acumulado }) => [medio.id, acumulado]));
  const de = (medioId: string): Acumulado => {
    const acumulado = porMedio.get(medioId);
    if (acumulado === undefined) throw new MedioDePagoDesconocidoError(medioId);
    return acumulado;
  };
  for (const pedido of pedidos) {
    for (const pago of pedido.pagos) de(pago.medioId).sistema += pago.monto;
    for (const medioId of new Set(pedido.pagos.map((pago) => pago.medioId))) de(medioId).cantidadPedidos += 1;
  }
  for (const movimiento of movimientos) {
    de(movimiento.medioId).movimientos +=
      movimiento.tipo === 'ingreso' ? movimiento.monto : 0 - movimiento.monto;
  }
  for (const otra of otras) {
    for (const [medioId, monto] of Object.entries(otra.montos)) de(medioId).otrasPcs += monto;
  }
  return entradas;
}

function filaDeMedio(medio: MedioPago, acumulado: Acumulado, real: Pesos | undefined): FilaCaja {
  const esperado = pesos(acumulado.sistema + acumulado.movimientos + acumulado.otrasPcs);
  return {
    medioId: medio.id,
    nombre: medio.nombre,
    cantidadPedidos: acumulado.cantidadPedidos,
    sistema: pesos(acumulado.sistema),
    movimientos: pesos(acumulado.movimientos),
    otrasPcs: pesos(acumulado.otrasPcs),
    esperado,
    real: real ?? null,
    diferencia: real === undefined ? null : pesos(real - esperado),
  };
}

function sinCobrar(pedidos: readonly Pedido[]): PedidoSinCobrar[] {
  return pedidos.flatMap((pedido) => {
    const total = totalPedido(pedido);
    const estado = estadoPago(total, pedido.pagos);
    if (estado === 'pagado') return [];
    return [
      {
        pedidoId: pedido.id,
        numero: pedido.numero,
        estado,
        total,
        pendiente: pendienteDeCobro(total, pedido.pagos),
      },
    ];
  });
}

/**
 * Caja del turno. Cuentan los pedidos y movimientos **no cancelados**. Se muestran los medios activos
 * y los inactivos que igual se usaron en el turno. No hay monto inicial: el turno arranca en cero.
 * En la caja global, `otras` suma lo copiado de las cajas de las otras PCs a lo esperado.
 */
export function calcularCaja(
  pedidos: readonly Pedido[],
  movimientos: readonly Movimiento[],
  medios: readonly MedioPago[],
  reales: Readonly<Record<string, Pesos>>,
  otras: readonly CajaOtraPc[] = [],
): Caja {
  const validos = pedidos.filter((pedido) => pedido.cancelado === undefined);
  const movimientosValidos = movimientos.filter((movimiento) => movimiento.cancelado === undefined);
  const filas = acumularPorMedio(validos, movimientosValidos, medios, otras)
    .sort((a, b) => a.medio.orden - b.medio.orden)
    .flatMap(({ medio, acumulado }) => {
      const usado = acumulado.cantidadPedidos > 0 || acumulado.movimientos !== 0 || acumulado.otrasPcs !== 0;
      return medio.activo || usado ? [{ medio, fila: filaDeMedio(medio, acumulado, reales[medio.id]) }] : [];
    });
  const contados = filas.filter(({ medio }) => !medio.consumoInterno).map(({ fila }) => fila);
  const pendientes = sinCobrar(validos);
  return {
    medios: contados,
    consumoInterno: filas
      .filter(({ medio }) => medio.consumoInterno)
      .map(({ fila }) => ({
        medioId: fila.medioId,
        nombre: fila.nombre,
        cantidadPedidos: fila.cantidadPedidos,
        sistema: fila.sistema,
        otrasPcs: fila.otrasPcs,
      })),
    pedidos: validos.length,
    vendido: sumar(validos.map(totalPedido)),
    descuentos: sumar(validos.map((pedido) => montoDescuento(pedido.descuento, pedido.items))),
    envios: sumar(validos.map(envioCobrado)),
    cancelados: pedidos.length - validos.length,
    sinCobrar: pendientes,
    montoSinCobrar: sumar(pendientes.map((pedido) => pedido.pendiente)),
    esperado: sumar(contados.map((fila) => fila.esperado)),
    real: sumar(contados.flatMap((fila) => (fila.real === null ? [] : [fila.real]))),
    diferencia: sumar(contados.flatMap((fila) => (fila.diferencia === null ? [] : [fila.diferencia]))),
    conReal: contados.some((fila) => fila.real !== null),
    otrasPcs: otras.map((otra) => ({
      puesto: otra.puesto,
      esperado: sumar(
        Object.entries(otra.montos)
          .filter(([medioId]) => !medios.some((medio) => medio.id === medioId && medio.consumoInterno))
          .map(([, monto]) => monto),
      ),
    })),
  };
}
