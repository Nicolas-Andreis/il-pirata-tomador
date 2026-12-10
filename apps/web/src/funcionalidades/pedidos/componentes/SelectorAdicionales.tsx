import { useEffect, useRef } from 'react';

import { formatoPesos } from '../../../lib/formato.js';

import type { Producto } from '@pirata/dominio';

type Adicional = Extract<Producto, { precio: unknown }>;

interface PropsSelector {
  adicionales: readonly Adicional[];
  alElegir: (adicional: Adicional) => void;
  /** Se cierra al tocar en cualquier otro lado o con Esc. */
  alCerrar: () => void;
}

export function SelectorAdicionales({ adicionales, alElegir, alCerrar }: PropsSelector) {
  const caja = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const afuera = (evento: PointerEvent) => {
      if (!caja.current?.contains(evento.target as Node)) alCerrar();
    };
    const tecla = (evento: KeyboardEvent) => {
      if (evento.key === 'Escape') alCerrar();
    };
    document.addEventListener('pointerdown', afuera);
    document.addEventListener('keydown', tecla);
    return () => {
      document.removeEventListener('pointerdown', afuera);
      document.removeEventListener('keydown', tecla);
    };
  }, [alCerrar]);

  return (
    <div ref={caja} role="group" aria-label="Adicionales" className="mt-1.5 grid grid-cols-2 gap-1.5">
      {adicionales.map((adicional) => (
        <button
          key={adicional.id}
          type="button"
          className="min-h-9 rounded-lg border border-borde-2 bg-superficie px-2.5 py-1 text-left text-sm font-semibold hover:border-rojo hover:bg-rojo-fondo"
          onClick={() => {
            alElegir(adicional);
          }}
        >
          {adicional.nombre}{' '}
          <span className="block font-normal text-texto-2">{formatoPesos(adicional.precio)}</span>
        </button>
      ))}
    </div>
  );
}
