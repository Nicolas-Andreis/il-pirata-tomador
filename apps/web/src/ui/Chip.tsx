import { clases } from '../lib/clases.js';

import type { ReactNode } from 'react';

const TONOS = {
  normal: 'border-borde bg-superficie text-texto',
  oscuro: 'border-transparent bg-oscuro text-white text-[11px] tracking-wide',
  verde: 'border-transparent bg-verde-fondo text-verde',
  ambar: 'border-transparent bg-ambar-fondo text-ambar',
  rojo: 'border-transparent bg-rojo-fondo text-rojo-texto',
  azul: 'border-transparent bg-azul-fondo text-azul',
} as const;

export type TonoChip = keyof typeof TONOS;

/** Etiqueta redondeada (estado, turno, CONTINGENCIA). El estado nunca va solo con color: siempre con texto. */
export function Chip({ tono = 'normal', children }: { tono?: TonoChip; children: ReactNode }) {
  return (
    <span
      className={clases(
        'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-3 py-1.5 text-[13px] font-semibold',
        TONOS[tono],
      )}
    >
      {children}
    </span>
  );
}
