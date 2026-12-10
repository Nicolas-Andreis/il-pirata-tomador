import { Banknote, Receipt } from 'lucide-react';

import { formatoNumero, formatoPesos, numeroEscrito } from '../../../lib/formato.js';
import { Boton } from '../../../ui/index.js';

import { Diferencia } from './Diferencia.js';

import type { Caja, CierreTurno, MedioPago } from '@pirata/dominio';

interface PropsTabla {
  caja: Caja;
  medios: readonly MedioPago[];
  contado: CierreTurno;
  /** Sin esto la tabla es de solo lectura (turno cerrado). */
  alCambiarReal?: (medioId: string, real: number | null) => void;
  alContar?: (medio: MedioPago) => void;
  /** PC que pasa su caja a la global: sin real ni diferencia (el conteo se hace en la global). */
  soloSistema?: boolean;
}

const conSigno = (monto: number) =>
  monto > 0 ? `+${formatoPesos(monto)}` : `-${formatoPesos(Math.abs(monto))}`;

/** Por medio de pago: lo cobrado, los movimientos, lo esperado, lo contado y la diferencia. */
export function TablaCaja({
  caja,
  medios,
  contado,
  alCambiarReal,
  alContar,
  soloSistema = false,
}: PropsTabla) {
  const medioPorId = new Map(medios.map((medio) => [medio.id, medio]));
  const { conReal } = caja;
  const conOtras = caja.otrasPcs.length > 0;
  const columnas = 5 + (conOtras ? 1 : 0) + (soloSistema ? 0 : 2);
  return (
    <table className="w-full border-collapse overflow-hidden rounded-caja border border-borde bg-superficie">
      <thead>
        <tr className="border-b border-borde bg-superficie-2 text-left text-[13px] text-texto-3">
          <th className="px-4 py-2.5">Medio de pago</th>
          <th className="px-4 py-2.5 text-right">Pedidos</th>
          <th className="px-4 py-2.5 text-right">Sistema</th>
          <th className="px-4 py-2.5 text-right">Movimientos</th>
          {conOtras && <th className="px-4 py-2.5 text-right">Otras PCs</th>}
          <th className="px-4 py-2.5 text-right">{soloSistema ? 'Para pasar' : 'Esperado'}</th>
          {!soloSistema && (
            <>
              <th className="px-4 py-2.5 text-right">Contado</th>
              <th className="px-4 py-2.5 text-right">Diferencia</th>
            </>
          )}
        </tr>
      </thead>
      <tbody>
        {caja.medios.map((fila) => {
          const medio = medioPorId.get(fila.medioId);
          const conteo = medio?.conteo ?? null;
          const tickets = contado.conteos[fila.medioId]?.tickets.length ?? 0;
          return (
            <tr key={fila.medioId} className="border-b border-borde">
              <th scope="row" className="px-4 py-2.5 text-left font-bold">
                {fila.nombre}
              </th>
              <td className="px-4 py-2.5 text-right">{fila.cantidadPedidos || '—'}</td>
              <td className="px-4 py-2.5 text-right tabular-nums">{formatoPesos(fila.sistema)}</td>
              <td className="px-4 py-2.5 text-right tabular-nums">
                {fila.movimientos === 0 ? '—' : conSigno(fila.movimientos)}
              </td>
              {conOtras && (
                <td className="px-4 py-2.5 text-right tabular-nums">
                  {fila.otrasPcs === 0 ? '—' : formatoPesos(fila.otrasPcs)}
                </td>
              )}
              <td className="px-4 py-2.5 text-right font-semibold tabular-nums">
                {formatoPesos(fila.esperado)}
              </td>
              {!soloSistema && (
                <>
                  <td className="px-4 py-2 text-right">
                    {alCambiarReal === undefined ? (
                      <span className="tabular-nums">
                        {fila.real === null ? '—' : formatoPesos(fila.real)}
                      </span>
                    ) : (
                      <span className="flex items-center justify-end gap-2">
                        {medio !== undefined && conteo !== null && alContar !== undefined && (
                          <Boton
                            aria-label={`Contar ${fila.nombre}`}
                            onClick={() => {
                              alContar(medio);
                            }}
                          >
                            {conteo === 'billetes' ? (
                              <>
                                <Banknote size={16} aria-hidden /> Billetes
                              </>
                            ) : (
                              <>
                                <Receipt size={16} aria-hidden /> Tickets
                                {tickets > 0 && ` (${String(tickets)})`}
                              </>
                            )}
                          </Boton>
                        )}
                        <input
                          aria-label={`Contado ${fila.nombre}`}
                          inputMode="numeric"
                          placeholder="$ contado"
                          value={fila.real === null ? '' : formatoNumero(fila.real)}
                          onChange={(evento) => {
                            alCambiarReal(fila.medioId, numeroEscrito(evento.target.value));
                          }}
                          className="min-h-10 w-32 rounded-lg border border-borde-2 px-3 text-right tabular-nums"
                        />
                      </span>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    <Diferencia monto={fila.diferencia} />
                  </td>
                </>
              )}
            </tr>
          );
        })}
        <tr className="border-b border-borde bg-superficie-2 font-bold">
          <th scope="row" className="px-4 py-2.5 text-left">
            Total
          </th>
          <td />
          <td className="px-4 py-2.5 text-right tabular-nums">
            {formatoPesos(caja.medios.reduce((suma, fila) => suma + fila.sistema, 0))}
          </td>
          <td />
          {conOtras && (
            <td className="px-4 py-2.5 text-right tabular-nums">
              {formatoPesos(caja.otrasPcs.reduce((suma, otra) => suma + otra.esperado, 0))}
            </td>
          )}
          <td className="px-4 py-2.5 text-right tabular-nums">{formatoPesos(caja.esperado)}</td>
          {!soloSistema && (
            <>
              <td className="px-4 py-2.5 text-right tabular-nums">
                {conReal ? formatoPesos(caja.real) : '—'}
              </td>
              <td className="px-4 py-2.5 text-right">
                <Diferencia monto={conReal ? caja.diferencia : null} />
              </td>
            </>
          )}
        </tr>
        {caja.consumoInterno.length > 0 && (
          <tr>
            <td colSpan={columnas} className="px-4 pb-1 pt-3 text-sm font-semibold text-texto-3">
              Consumo interno · se informa, no se cuenta
            </td>
          </tr>
        )}
        {caja.consumoInterno.map((fila) => (
          <tr key={fila.medioId} className="border-t border-borde text-texto-2">
            <th scope="row" className="px-4 py-2 text-left font-semibold">
              {fila.nombre}
            </th>
            <td className="px-4 py-2 text-right">{fila.cantidadPedidos || '—'}</td>
            <td className="px-4 py-2 text-right tabular-nums">{formatoPesos(fila.sistema)}</td>
            {conOtras && (
              <>
                <td />
                <td className="px-4 py-2 text-right tabular-nums">
                  {fila.otrasPcs === 0 ? '—' : formatoPesos(fila.otrasPcs)}
                </td>
              </>
            )}
            <td colSpan={columnas - (conOtras ? 5 : 3)} className="px-4 py-2 text-sm text-texto-3">
              No entra plata a la caja
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
