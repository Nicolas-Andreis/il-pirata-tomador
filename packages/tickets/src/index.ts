export { COLUMNAS_POR_TAMANO } from './columnas.js';
export type { TamanoLetra } from './columnas.js';
export { columnas, CORTE, LOGO, SEPARADOR, texto } from './renglon.js';
export type { Alineacion, Estilo, Renglon } from './renglon.js';
export { maquetar, partirEnLineas } from './maquetar.js';
export type { LineaPapel } from './maquetar.js';
export {
  formatearDia,
  formatearFecha,
  formatearHora,
  formatearPesos,
  nombreEnTicket,
  numeroDePedido,
} from './formato.js';
export { armarTicketCliente } from './ticket-cliente.js';
export type { DatosTicketCliente } from './ticket-cliente.js';
export { armarTicketCaja } from './ticket-caja.js';
export type { DatosTicketCaja } from './ticket-caja.js';
