import { clases } from '../../../lib/clases.js';
import { formatoPesos, numeroEscrito } from '../../../lib/formato.js';
import { Boton } from '../../../ui/index.js';

import type { TotalesPedido } from '../hooks/useTotalesPedido.js';
import type { DescuentoPedido, ReglaDescuento, TipoPedido } from '@pirata/dominio';

const MODOS_A_MANO = [
  { modo: null, texto: 'No', nombre: 'Sin descuento' },
  { modo: 'porcentaje', texto: '%', nombre: 'Descuento en porcentaje' },
  { modo: 'monto', texto: '$', nombre: 'Descuento en pesos' },
] as const;

const valorDeRegla = (regla: Pick<ReglaDescuento, 'tipo' | 'valor'>) =>
  regla.tipo === 'porcentaje' ? `${String(regla.valor)} %` : formatoPesos(regla.valor);

/** Pie del pedido: subtotal, descuento (a mano o de los configurados), envío y total. */
export function ResumenPedido({ totales, tipo }: { totales: TotalesPedido; tipo: TipoPedido }) {
  const { eleccion, descuento } = totales;
  const manual = eleccion.tipo === 'manual' ? eleccion : null;
  const deRegla: Exclude<DescuentoPedido, { tipo: 'ninguno' }> | null =
    descuento.tipo !== 'ninguno' && descuento.reglaId !== undefined ? descuento : null;

  return (
    <footer aria-label="Totales" className="flex flex-col gap-2 border-t border-borde px-4 py-3">
      <Renglon nombre="Subtotal" monto={formatoPesos(totales.subtotal)} />

      <div className="flex flex-wrap items-center gap-2">
        <span className="mr-1">Descuento</span>
        <div role="group" aria-label="Descuento a mano" className="flex rounded-lg bg-fondo p-0.5">
          {MODOS_A_MANO.map(({ modo, texto, nombre }) => {
            const elegido = modo === null ? eleccion.tipo === 'ninguno' : manual?.modo === modo;
            return (
              <button
                key={texto}
                type="button"
                aria-label={nombre}
                aria-pressed={elegido}
                onClick={() => {
                  totales.elegirDescuento(
                    modo === null ? { tipo: 'ninguno' } : { tipo: 'manual', modo, valor: null },
                  );
                }}
                className={clases(
                  'min-h-8 min-w-10 rounded-md px-2 font-semibold text-texto-2',
                  elegido && 'bg-superficie text-texto shadow-suave',
                )}
              >
                {texto}
              </button>
            );
          })}
        </div>
        {manual !== null && (
          <input
            autoFocus
            aria-label={manual.modo === 'porcentaje' ? 'Porcentaje de descuento' : 'Pesos de descuento'}
            inputMode="numeric"
            autoComplete="off"
            className="min-h-9 w-24 rounded-lg border border-borde-2 px-2 text-right tabular-nums outline-none focus:ring-2 focus:ring-foco"
            value={manual.valor ?? ''}
            onChange={(evento) => {
              totales.elegirDescuento({ ...manual, valor: numeroEscrito(evento.target.value) });
            }}
          />
        )}
        {totales.reglasDeHoy.length > 0 && (
          <div role="group" aria-label="Descuentos configurados" className="contents">
            {totales.reglasDeHoy.map((regla) => (
              <button
                key={regla.id}
                type="button"
                aria-pressed={deRegla?.reglaId === regla.id}
                onClick={() => {
                  totales.elegirDescuento({ tipo: 'regla', reglaId: regla.id });
                }}
                className={clases(
                  'min-h-8 rounded-full border border-borde-2 px-3 text-sm font-semibold text-texto-2',
                  deRegla?.reglaId === regla.id && 'border-oscuro bg-oscuro text-white',
                )}
              >
                {regla.nombre} {valorDeRegla(regla)}
              </button>
            ))}
          </div>
        )}

        <b className="ml-auto tabular-nums text-verde" aria-label="Monto del descuento">
          {totales.montoDescuento > 0 ? `− ${formatoPesos(totales.montoDescuento)}` : '—'}
        </b>
      </div>

      {tipo === 'delivery' && (
        <div className="flex items-center gap-3">
          <span>Envío</span>
          {totales.sinEnvio ? (
            <>
              <span className="ml-auto text-texto-2">Sin cargo</span>
              <Boton
                className="min-h-8 px-3"
                onClick={() => {
                  totales.cambiarEnvio(true);
                }}
              >
                Cobrar envío
              </Boton>
            </>
          ) : (
            <>
              <Boton
                variante="peligro"
                className="ml-auto min-h-8 px-3"
                onClick={() => {
                  totales.cambiarEnvio(false);
                }}
              >
                Quitar envío
              </Boton>
              <b className="tabular-nums">{formatoPesos(totales.envio)}</b>
            </>
          )}
        </div>
      )}

      <Renglon nombre="Total" monto={formatoPesos(totales.total)} grande />
    </footer>
  );
}

function Renglon({ nombre, monto, grande = false }: { nombre: string; monto: string; grande?: boolean }) {
  return (
    <div
      className={clases('flex items-center justify-between', grande && 'border-t border-borde pt-2 text-xl')}
    >
      <span className={clases(grande && 'font-bold')}>{nombre}</span>
      <b className="tabular-nums" aria-label={nombre}>
        {monto}
      </b>
    </div>
  );
}
