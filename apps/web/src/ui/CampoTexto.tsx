import { forwardRef, useId } from 'react';

import { clases } from '../lib/clases.js';

import type { ComponentProps } from 'react';

type PropsCampo = Omit<ComponentProps<'input'>, 'id'> & {
  etiqueta: string;
  /** Marca el campo con un asterisco rojo. */
  obligatorio?: boolean;
};

/** Campo de texto con su etiqueta arriba. */
export const CampoTexto = forwardRef<HTMLInputElement, PropsCampo>(function CampoTexto(
  { etiqueta, obligatorio = false, className, ...props },
  ref,
) {
  const id = useId();
  return (
    <div className={clases('flex flex-col gap-1', className)}>
      <label htmlFor={id} className="text-sm font-semibold text-texto-2">
        {etiqueta}
        {obligatorio && (
          <span className="text-rojo-texto" aria-hidden>
            {' '}
            *
          </span>
        )}
      </label>
      <input
        ref={ref}
        id={id}
        required={obligatorio}
        autoComplete="off"
        className="min-h-11 rounded-lg border border-borde-2 bg-superficie px-3 outline-none focus:ring-2 focus:ring-foco"
        {...props}
      />
    </div>
  );
});
