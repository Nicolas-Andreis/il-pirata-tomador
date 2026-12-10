export { esquemaFecha, esquemaFechaHora, esquemaId, esquemaUuid } from './comunes.js';
export {
  esquemaMontoPositivo,
  esquemaPesos,
  esquemaPrecio,
  MontoInvalidoError,
  pesos,
} from './plata/pesos.js';
export type { Pesos } from './plata/pesos.js';

export { esquemaCategoria } from './catalogo/categoria.js';
export type { Categoria } from './catalogo/categoria.js';
export { esquemaPresentacion, esquemaProducto, PRESENTACIONES } from './catalogo/producto.js';
export type { Presentacion, Producto } from './catalogo/producto.js';
export { esquemaArchivoCatalogo } from './catalogo/archivo-catalogo.js';
export type { ArchivoCatalogo } from './catalogo/archivo-catalogo.js';
export { esquemaArchivoPrecios, explicarError } from './catalogo/archivo-precios.js';
export type { ArchivoPrecios } from './catalogo/archivo-precios.js';

export { esquemaItem } from './pedidos/item.js';
export type { EntradaItem, Item } from './pedidos/item.js';
export { esquemaPago } from './pedidos/pago.js';
export type { Pago } from './pedidos/pago.js';
export { esquemaAlcance, esquemaDescuentoPedido, esquemaPorcentaje } from './pedidos/descuento-pedido.js';
export type { DescuentoPedido } from './pedidos/descuento-pedido.js';
export {
  esquemaCliente,
  esquemaEstadoPedido,
  esquemaCodigoPuesto,
  esquemaPuesto,
  esquemaPedido,
  esquemaTipoPedido,
  ESTADOS_PEDIDO,
  TIPOS_PEDIDO,
} from './pedidos/pedido.js';
export type { Cliente, EntradaPedido, EstadoPedido, Pedido, Puesto, TipoPedido } from './pedidos/pedido.js';

export { esquemaDiaSemana, esquemaReglaDescuento } from './reglas/descuento.js';
export type { DiaSemana, ReglaDescuento } from './reglas/descuento.js';
export { esquemaPromo } from './reglas/promo.js';
export type { Promo } from './reglas/promo.js';

export { esquemaMedioPago, esquemaTipoConteo, TIPOS_CONTEO } from './caja/medio-pago.js';
export type { EntradaMedioPago, MedioPago, TipoConteo } from './caja/medio-pago.js';
export { cancelarMovimiento, esquemaMovimiento, MovimientoYaCanceladoError } from './caja/movimiento.js';
export type { Movimiento } from './caja/movimiento.js';
export { DENOMINACIONES_POR_DEFECTO, esquemaConteo } from './caja/conteo.js';
export type { Conteo } from './caja/conteo.js';
export { DIAS_DE_RETENCION, turnosVencidos } from './caja/retencion.js';
export {
  esquemaCajaOtraPc,
  esquemaCierreTurno,
  esquemaNombreTurno,
  esquemaTurno,
  NOMBRES_TURNO,
} from './caja/turno.js';
export type { CajaOtraPc, NombreTurno, Turno } from './caja/turno.js';
export { rolDeCaja } from './caja/rol-caja.js';
export type { RolCaja } from './caja/rol-caja.js';

// Cálculos
export {
  baseDescuento,
  envioCobrado,
  montoDescuento,
  subtotal,
  totalItem,
  totalPedido,
} from './pedidos/totales.js';
export type { DatosTotales } from './pedidos/totales.js';
export {
  calcularVuelto,
  estadoPago,
  montosPagaConSugeridos,
  pendienteDeCobro,
  REDONDEOS_PAGA_CON,
  totalPagado,
} from './pedidos/cobro.js';
export type { EstadoPago, ResultadoVuelto } from './pedidos/cobro.js';
export { cambiosCocina, cambiosItems, claveCocina, hayCambiosCocina } from './pedidos/cambios-cocina.js';
export type { CambiosCocina } from './pedidos/cambios-cocina.js';
export { horaDelComentario } from './pedidos/horario.js';
export {
  colorReloj,
  demorado,
  minutosDesde,
  muestraReloj,
  UMBRALES_RELOJ_POR_DEFECTO,
} from './pedidos/reloj.js';
export type { ColorReloj, UmbralesReloj } from './pedidos/reloj.js';
export {
  descuentoAutomatico,
  descuentoDeRegla,
  descuentosQueAplican,
  diaDeLaSemana,
  ZONA_HORARIA_LOCAL,
} from './reglas/aplicar-descuento.js';
export { estadoPromo, promosDelPedido } from './reglas/estado-promo.js';
export type { EstadoPromo } from './reglas/estado-promo.js';
export { totalBilletes, totalTickets } from './caja/total-conteo.js';
export { calcularCaja, MedioDePagoDesconocidoError } from './caja/calcular-caja.js';
export type { Caja, FilaCaja, FilaConsumoInterno, PedidoSinCobrar } from './caja/calcular-caja.js';
export {
  aceptaAdicionales,
  agregarAdicional,
  agregarItem,
  cambiarNota,
  CATEGORIA_ADICIONALES,
  cambiarCantidad,
  itemDeProducto,
  nombreDelItem,
  ProductoInvalidoError,
  quitarAdicional,
  quitarItem,
} from './pedidos/cargar-items.js';
export { pestanasDelCatalogo } from './catalogo/pestanas.js';
export type { PestanaCatalogo } from './catalogo/pestanas.js';
export { buscarProductos, normalizar, presentacionBuscada } from './catalogo/buscar.js';
export { datosFaltantes } from './pedidos/datos-cliente.js';
export type { DatoFaltante } from './pedidos/datos-cliente.js';
export { descuentoElegido, eleccionDelPedido, NOMBRE_DESCUENTO_MANUAL } from './reglas/elegir-descuento.js';
export type { EleccionDescuento } from './reglas/elegir-descuento.js';
export { fechaLocal, NOMBRE_VISIBLE_TURNO, nuevoTurno, turnoSugerido } from './caja/abrir-turno.js';
export { armarPedido, clienteLimpio, faltaParaConfirmar, siguienteNumero } from './pedidos/armar-pedido.js';
export type { DatosNuevoPedido } from './pedidos/armar-pedido.js';
export { CobroInvalidoError, efectivoDelCobro, registrarCobro } from './pedidos/registrar-cobro.js';
export type { EntradaPago } from './pedidos/registrar-cobro.js';
export {
  avanzarEstado,
  cancelarPedido,
  faltaCobrar,
  filtrarPedidos,
  FILTROS_PEDIDOS,
  NOMBRE_ESTADO,
  NOMBRE_FILTRO,
  PedidoYaCanceladoError,
  separarPorEntrega,
  siguienteEstado,
} from './pedidos/estados.js';
export type { FiltroPedidos } from './pedidos/estados.js';
export { editarPedido, PedidoCanceladoError, resumenCambios } from './pedidos/editar-pedido.js';
export type { EdicionPedido } from './pedidos/editar-pedido.js';
export { faltaImprimir, registrarImpresion } from './pedidos/impresion.js';
export {
  cerrarTurno,
  CIERRE_VACIO,
  contadoDelTurno,
  guardarBorrador,
  TurnoYaCerradoError,
} from './caja/cerrar-turno.js';
export type { CierreTurno } from './caja/cerrar-turno.js';
export {
  armarRespaldo,
  esquemaRespaldo,
  leerRespaldo,
  nombreRespaldo,
  RespaldoInvalidoError,
  VERSION_RESPALDO,
} from './caja/respaldo.js';
export type { Respaldo } from './caja/respaldo.js';
