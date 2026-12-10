import { esquemaMedioPago, esquemaPedido } from '@pirata/dominio';

import type { EntradaItem, EntradaMedioPago, EntradaPedido, MedioPago, Pedido } from '@pirata/dominio';

export const UUID_TURNO = '0b6f1c1e-6a39-4c51-9a2b-3f0c8a1d2e01';
export const UUID_PEDIDO = '0b6f1c1e-6a39-4c51-9a2b-3f0c8a1d2e02';

/** 21:05 hora argentina del 9/12/2026. */
export const HORA_TOMADO = '2026-12-09T21:05:00-03:00';

const muzzarella: EntradaItem = {
  uid: 'i1',
  productoId: 'pizza-01-muzzarella',
  nombre: 'Muzzarella',
  categoriaId: 'pizzas',
  presentacion: 'Entera',
  precioUnitario: 25200,
  cantidad: 1,
  adicionales: [],
  vaACocina: true,
};

export const items = {
  muzzaConPanceta: {
    ...muzzarella,
    adicionales: [{ productoId: 'adicionales-adic-panceta', nombre: 'Adic. Panceta', precio: 5600 }],
  },
  mediaNapolitana: {
    ...muzzarella,
    uid: 'i2',
    productoId: 'pizza-05-napolitana',
    nombre: 'Napolitana',
    presentacion: 'Media',
    precioUnitario: 14400,
  },
  dosMediasFugazza: {
    ...muzzarella,
    uid: 'i3',
    productoId: 'pizza-03-fugazza',
    nombre: 'Fugazza',
    presentacion: 'Media',
    precioUnitario: 13800,
    cantidad: 2,
  },
  empanadas: {
    uid: 'i4',
    productoId: 'emp-carne-suave-cla',
    nombre: 'Carne suave',
    categoriaId: 'empanadas-clasicas',
    precioUnitario: 3100,
    cantidad: 6,
    adicionales: [],
    vaACocina: true,
  },
  coca: {
    uid: 'i5',
    productoId: 'gaseosas-coca-cola-1-5-l',
    nombre: 'Coca Cola 1,5 L',
    categoriaId: 'gaseosas',
    precioUnitario: 5500,
    cantidad: 1,
    adicionales: [],
    vaACocina: false,
  },
  helado: {
    uid: 'i6',
    productoId: 'postres-helado',
    nombre: 'Helado',
    categoriaId: 'postres',
    variante: 'Bon o Bon',
    precioUnitario: 10000,
    cantidad: 1,
    adicionales: [],
    vaACocina: false,
  },
  regaloMuzza: {
    ...muzzarella,
    uid: 'i7',
    precioUnitario: 0,
    regalo: { promoId: 'pizza-mas-muzza', promoNombre: 'Pizza + Muzzarella de regalo' },
  },
} satisfies Record<string, EntradaItem>;

export function pedidoMostrador(cambios: Partial<EntradaPedido> = {}): Pedido {
  return esquemaPedido.parse({
    id: UUID_PEDIDO,
    turnoId: UUID_TURNO,
    numero: 7,
    tipo: 'mostrador',
    puesto: 'M1',
    cliente: { nombre: 'Juli', comentario: 'para las 21:30' },
    items: [items.muzzaConPanceta, items.dosMediasFugazza, items.coca],
    descuento: { tipo: 'ninguno' },
    envio: 0,
    posnet: false,
    pagos: [],
    estado: 'en_cocina',
    cargadoEnFudo: false,
    historial: [],
    creadoEn: HORA_TOMADO,
    ...cambios,
  });
}

export function pedidoDelivery(cambios: Partial<EntradaPedido> = {}): Pedido {
  return pedidoMostrador({
    numero: 8,
    tipo: 'delivery',
    cliente: { direccion: 'Calle Prueba 123', telefono: '291 000-0000', comentario: 'timbre roto' },
    items: [items.mediaNapolitana, items.empanadas, items.helado],
    envio: 1600,
    ...cambios,
  });
}

const medio = (id: string, nombre: string, orden: number, cambios: Partial<EntradaMedioPago> = {}) =>
  esquemaMedioPago.parse({
    id,
    nombre,
    cuentaComoEfectivo: false,
    consumoInterno: false,
    conteo: null,
    activo: true,
    orden,
    ...cambios,
  });

export const medios: MedioPago[] = [
  medio('efectivo', 'Efectivo', 1, { cuentaComoEfectivo: true, conteo: 'billetes' }),
  medio('transferencia-mp', 'Transferencia MP', 2),
  medio('clover', 'Clover', 3, { conteo: 'tickets' }),
  medio('empleados', 'Empleados', 9, { consumoInterno: true }),
];
