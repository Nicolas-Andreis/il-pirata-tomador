import { useState } from 'react';

import { clases } from '../../lib/clases.js';

import { TurnoActual } from './componentes/TurnoActual.js';
import { TurnosAnteriores } from './componentes/TurnosAnteriores.js';

const PESTANAS = { actual: 'Turno actual', anteriores: 'Turnos anteriores' } as const;

/** Caja de esta PC: el turno abierto (contar y cerrar) y las cajas de los turnos anteriores. */
export default function PantallaCaja() {
  const [pestana, setPestana] = useState<keyof typeof PESTANAS>('actual');
  return (
    <div className="flex flex-col gap-4">
      <div role="tablist" aria-label="Caja" className="flex w-fit gap-1 rounded-[10px] bg-superficie-2 p-1">
        {(Object.keys(PESTANAS) as (keyof typeof PESTANAS)[]).map((opcion) => (
          <button
            key={opcion}
            type="button"
            role="tab"
            aria-selected={pestana === opcion}
            onClick={() => {
              setPestana(opcion);
            }}
            className={clases(
              'min-h-10 rounded-lg px-4 font-semibold text-texto-2',
              pestana === opcion && 'bg-superficie text-texto shadow-suave',
            )}
          >
            {PESTANAS[opcion]}
          </button>
        ))}
      </div>
      {pestana === 'actual' ? <TurnoActual /> : <TurnosAnteriores />}
    </div>
  );
}
