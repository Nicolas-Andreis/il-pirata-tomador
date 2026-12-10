import { clases } from '../../../lib/clases.js';
import { formatoNumero, formatoPesos, numeroEscrito } from '../../../lib/formato.js';

import type { Cobro } from '../hooks/useCobro.js';

/** "Paga con" para el efectivo: montos redondos y el vuelto en grande. */
export function PagaCon({ cobro }: { cobro: Cobro }) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border border-borde p-3">
      <div className="flex items-center gap-2">
        <label htmlFor="paga-con" className="font-semibold">
          Paga con
        </label>
        <input
          id="paga-con"
          inputMode="numeric"
          autoComplete="off"
          className="min-h-10 w-32 rounded-lg border border-borde-2 px-3 text-right tabular-nums outline-none focus:ring-2 focus:ring-foco"
          value={cobro.pagaCon ?? ''}
          onChange={(evento) => {
            cobro.cambiarPagaCon(numeroEscrito(evento.target.value));
          }}
        />
        {cobro.sugeridos.map((monto) => (
          <button
            key={monto}
            type="button"
            aria-pressed={cobro.pagaCon === monto}
            onClick={() => {
              cobro.cambiarPagaCon(monto);
            }}
            className={clases(
              'min-h-10 rounded-lg border border-borde-2 px-2 text-sm font-semibold tabular-nums',
              cobro.pagaCon === monto && 'border-oscuro bg-oscuro text-white',
            )}
          >
            {formatoNumero(monto)}
          </button>
        ))}
      </div>
      {cobro.vuelto !== null && (
        <p
          role="status"
          aria-label="Vuelto"
          className={clases(
            'text-right text-2xl font-bold tabular-nums',
            cobro.vuelto.tipo === 'vuelto' ? 'text-texto' : 'text-rojo-texto',
          )}
        >
          {cobro.vuelto.tipo === 'vuelto'
            ? `Vuelto ${formatoPesos(cobro.vuelto.monto)}`
            : `No alcanza: faltan ${formatoPesos(cobro.vuelto.monto)}`}
        </p>
      )}
    </div>
  );
}
