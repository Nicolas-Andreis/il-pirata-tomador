import { esquemaMovimiento, esquemaPedido, esquemaTurno } from '@pirata/dominio';

import { BasePirata } from '../datos/index.js';

import type { EntradaPedido, Movimiento, Pedido, Turno } from '@pirata/dominio';

let contador = 0;
const uuid = () => `0b6f1c1e-6a39-4c51-9a2b-${String(++contador).padStart(12, '0')}`;

/** Base vacía y propia de cada test (IndexedDB de mentira, de fake-indexeddb). */
export const baseDePrueba = () => new BasePirata(`prueba-${String(++contador)}`);

export function turnoDePrueba(cambios: Partial<Record<string, unknown>> = {}): Turno {
  return esquemaTurno.parse({
    id: uuid(),
    nombre: 'noche',
    fecha: '2026-12-09',
    abiertoEn: '2026-12-09T19:00:00-03:00',
    estado: 'abierto',
    ...cambios,
  });
}

export const turnoCerrado = (cerradoEn: string): Turno =>
  turnoDePrueba({ estado: 'cerrado', cerradoEn, cierre: { reales: {}, conteos: {} } });

export function pedidoDePrueba(
  turnoId: string,
  numero: number,
  cambios: Partial<EntradaPedido> = {},
): Pedido {
  return esquemaPedido.parse({
    id: uuid(),
    turnoId,
    numero,
    tipo: 'mostrador',
    puesto: 'M1',
    cliente: { nombre: 'Juli' },
    items: [
      {
        uid: 'i1',
        productoId: 'pizza-01-muzzarella',
        nombre: 'Muzzarella',
        categoriaId: 'pizzas',
        presentacion: 'Entera',
        precioUnitario: 25200,
        cantidad: 1,
        adicionales: [],
        vaACocina: true,
      },
    ],
    descuento: { tipo: 'ninguno' },
    envio: 0,
    posnet: false,
    pagos: [],
    estado: 'en_cocina',
    cargadoEnFudo: false,
    historial: [],
    creadoEn: '2026-12-09T21:05:00-03:00',
    ...cambios,
  });
}

export function movimientoDePrueba(turnoId: string, creadoEn = '2026-12-09T20:00:00-03:00'): Movimiento {
  return esquemaMovimiento.parse({
    id: uuid(),
    turnoId,
    tipo: 'egreso',
    monto: 3500,
    medioId: 'efectivo',
    descripcion: 'detergente cocina',
    creadoEn,
  });
}
