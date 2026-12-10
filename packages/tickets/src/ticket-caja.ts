import { formatearDia, formatearHora, formatearPesos } from './formato.js';
import { columnas, CORTE, LOGO, SEPARADOR, texto } from './renglon.js';

import type { Renglon } from './renglon.js';
import type { Caja, Conteo, FilaCaja, Turno } from '@pirata/dominio';

export interface DatosTicketCaja {
  turno: Turno;
  caja: Caja;
  impresoEn: Date;
  /** Conteo de billetes y cupones por medio (queda guardado; el ticket muestra solo el total contado). */
  conteos?: Readonly<Record<string, Conteo>>;
  /** Código del puesto que imprime (M1, M2, PY). */
  puesto?: string;
  /**
   * Reporte de una PC que no hace la caja global: solo lo del sistema, para copiarlo en la caja
   * global de este puesto (nombre, ej. "Mostrador 1"). Sin contado ni diferencia.
   */
  pasarA?: string;
}

const NOMBRE_TURNO = { mediodia: 'MEDIODÍA', noche: 'NOCHE' } as const;
const GRANDE = { tam: 'doble' } as const;

const conSigno = (monto: number) => (monto > 0 ? `+${formatearPesos(monto)}` : formatearPesos(monto));

/** Encabezado como el de los pedidos: "CAJA NOCHE" y la fecha en grande. */
function encabezado(turno: Turno, impresoEn: Date, puesto: string | undefined): Renglon[] {
  return [
    LOGO,
    texto(`CAJA ${NOMBRE_TURNO[turno.nombre]}`, { ...GRANDE, invertido: true, alinear: 'centro' }),
    texto(formatearDia(turno.fecha), { ...GRANDE, alinear: 'centro' }),
    texto(`${puesto === undefined ? '' : `${puesto} · `}Impreso ${formatearHora(impresoEn)}`, {
      alinear: 'centro',
    }),
  ];
}

/** Solo los medios que se usaron o se contaron (los que dan cero no suman nada al papel). */
const usados = (caja: Caja) => caja.medios.filter((fila) => fila.esperado !== 0 || fila.real !== null);

function renglonesDeMedio(fila: FilaCaja): Renglon[] {
  return [
    texto(fila.nombre.toUpperCase(), { ...GRANDE, negrita: true }),
    columnas('Esperado', formatearPesos(fila.esperado), GRANDE),
    columnas('Contado', fila.real === null ? 'sin contar' : formatearPesos(fila.real), GRANDE),
    ...(fila.diferencia === null
      ? []
      : [columnas('Diferencia', conSigno(fila.diferencia), { ...GRANDE, negrita: true })]),
  ];
}

/** Medio y monto en dos líneas grandes (un nombre largo no entra junto al monto a doble tamaño). */
const medioYMonto = (nombre: string, monto: number): Renglon[] => [
  texto(nombre.toUpperCase(), { ...GRANDE, negrita: true }),
  texto(formatearPesos(monto), { ...GRANDE, alinear: 'der' }),
];

function consumoInterno(caja: Caja): Renglon[] {
  const usadas = caja.consumoInterno.filter((fila) => fila.sistema + fila.otrasPcs !== 0);
  if (usadas.length === 0) return [];
  return [
    SEPARADOR,
    texto('CONSUMO INTERNO (no se cuenta)', { negrita: true }),
    ...usadas.flatMap((fila) => medioYMonto(fila.nombre, fila.sistema + fila.otrasPcs)),
  ];
}

/** Diferencia de toda la caja, bien marcada: es lo que importa al cerrar. */
function diferenciaTotal(caja: Caja): Renglon[] {
  if (!caja.conReal) return [texto('SIN CONTAR', { ...GRANDE, invertido: true, alinear: 'centro' })];
  const leyenda = caja.diferencia === 0 ? 'CUADRA' : caja.diferencia > 0 ? 'SOBRANTE' : 'FALTANTE';
  return [
    texto('DIFERENCIA TOTAL', { ...GRANDE, invertido: true, alinear: 'centro' }),
    texto(conSigno(caja.diferencia), { tam: 'triple', alinear: 'centro' }),
    texto(leyenda, { ...GRANDE, negrita: true, alinear: 'centro' }),
  ];
}

/**
 * Ticket de caja, con letra grande como el de los pedidos: por medio lo esperado, lo contado y la
 * diferencia, la diferencia total bien marcada y el consumo interno. Con `pasarA` es el reporte de
 * una PC para copiar en la caja global: solo lo que hay que pasar de cada medio y el total.
 */
export function armarTicketCaja({ turno, caja, impresoEn, puesto, pasarA }: DatosTicketCaja): Renglon[] {
  if (pasarA !== undefined) {
    return [
      ...encabezado(turno, impresoEn, puesto),
      texto(`PASAR A ${pasarA.toUpperCase()}`, { ...GRANDE, invertido: true, alinear: 'centro' }),
      SEPARADOR,
      ...usados(caja).flatMap((fila) => medioYMonto(fila.nombre, fila.esperado)),
      SEPARADOR,
      columnas('TOTAL', formatearPesos(caja.esperado), { ...GRANDE, negrita: true }),
      ...consumoInterno(caja),
      CORTE,
    ];
  }
  return [
    ...encabezado(turno, impresoEn, puesto),
    ...(caja.otrasPcs.length > 0
      ? [
          texto(`Incluye las cajas de ${caja.otrasPcs.map((otra) => otra.puesto).join(', ')}`, {
            alinear: 'centro',
          }),
        ]
      : []),
    SEPARADOR,
    ...usados(caja).flatMap((fila, indice) => [
      ...(indice > 0 ? [texto('')] : []),
      ...renglonesDeMedio(fila),
    ]),
    SEPARADOR,
    ...diferenciaTotal(caja),
    ...consumoInterno(caja),
    CORTE,
  ];
}
