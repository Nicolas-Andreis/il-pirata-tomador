import { clases } from '../lib/clases.js';

import type { KeyboardEvent, ReactNode } from 'react';

export interface Columna<T> {
  titulo: string;
  celda: (fila: T) => ReactNode;
  alinear?: 'izq' | 'der';
}

interface PropsTabla<T> {
  columnas: readonly Columna<T>[];
  filas: readonly T[];
  clave: (fila: T) => string;
  /** Lo que se muestra cuando no hay filas. */
  vacio: ReactNode;
  /** Si está, tocar una fila (o Enter sobre ella) la elige. */
  alTocarFila?: (fila: T) => void;
  /** Nombre accesible de cada fila que se puede tocar. */
  nombreFila?: (fila: T) => string;
}

/** Tabla simple a todo el ancho, con estado vacío diseñado. */
export function Tabla<T>({ columnas, filas, clave, vacio, alTocarFila, nombreFila }: PropsTabla<T>) {
  if (filas.length === 0) return <>{vacio}</>;
  return (
    <table className="w-full border-collapse overflow-hidden rounded-caja border border-borde bg-superficie">
      <thead>
        <tr className="border-b border-borde bg-superficie-2 text-left text-[13px] text-texto-3">
          {columnas.map((columna) => (
            <th
              key={columna.titulo}
              className={columna.alinear === 'der' ? 'px-4 py-2.5 text-right' : 'px-4 py-2.5'}
            >
              {columna.titulo}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {filas.map((fila) => (
          <tr
            key={clave(fila)}
            className={clases(
              'border-b border-borde last:border-0',
              alTocarFila !== undefined && 'cursor-pointer hover:bg-superficie-2',
            )}
            {...(alTocarFila === undefined
              ? {}
              : {
                  tabIndex: 0,
                  'aria-label': nombreFila?.(fila),
                  onClick: () => {
                    alTocarFila(fila);
                  },
                  onKeyDown: (evento: KeyboardEvent) => {
                    if (evento.key === 'Enter' && evento.target === evento.currentTarget) alTocarFila(fila);
                  },
                })}
          >
            {columnas.map((columna) => (
              <td
                key={columna.titulo}
                className={columna.alinear === 'der' ? 'px-4 py-3 text-right' : 'px-4 py-3'}
              >
                {columna.celda(fila)}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}
