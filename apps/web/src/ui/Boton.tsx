import { cva } from 'class-variance-authority';

import { clases } from '../lib/clases.js';

import type { VariantProps } from 'class-variance-authority';
import type { ComponentProps } from 'react';

const estilosBoton = cva(
  'inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-[9px] border px-4 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
  {
    variants: {
      variante: {
        normal: 'border-borde-2 bg-superficie hover:bg-superficie-2',
        principal: 'border-rojo bg-rojo text-white hover:bg-rojo-hover',
        oscuro: 'border-oscuro bg-oscuro text-white hover:bg-black',
        peligro: 'border-borde-2 bg-superficie text-rojo-texto hover:bg-rojo-fondo',
        fantasma: 'border-transparent bg-transparent text-texto-2 hover:bg-fondo',
      },
      tamano: {
        normal: '',
        grande: 'min-h-12 px-6 text-base',
        icono: 'size-10 px-0',
      },
    },
    defaultVariants: { variante: 'normal', tamano: 'normal' },
  },
);

export type PropsBoton = ComponentProps<'button'> & VariantProps<typeof estilosBoton>;

/** Botón del sistema. Una sola acción principal (roja) por pantalla. */
export function Boton({ variante, tamano, className, type = 'button', ...props }: PropsBoton) {
  return <button type={type} className={clases(estilosBoton({ variante, tamano }), className)} {...props} />;
}
