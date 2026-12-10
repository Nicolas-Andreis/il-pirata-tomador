import { Monitor } from 'lucide-react';
import { useState } from 'react';

import { usePuesto } from '../../../datos/index.js';
import { Boton } from '../../../ui/index.js';

import { ElegirPuesto } from './ElegirPuesto.js';

/** Ajustes → Esta PC: su puesto y el botón para cambiarlo. */
export function PuestoDeLaPc() {
  const { puesto } = usePuesto();
  const [eligiendo, setEligiendo] = useState(false);
  return (
    <section className="flex flex-col gap-4 rounded-caja border border-borde bg-superficie p-6 shadow-suave">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <Monitor size={20} aria-hidden />
        Esta PC
      </h2>
      <p className="flex items-center gap-3">
        <span className="font-semibold">Puesto:</span>
        <span className="text-xl font-bold">
          {puesto === null ? '—' : `${puesto.nombre} (${puesto.codigo})`}
        </span>
        <Boton
          onClick={() => {
            setEligiendo(true);
          }}
        >
          Cambiar puesto
        </Boton>
      </p>
      <ElegirPuesto
        abierto={eligiendo}
        alCerrar={() => {
          setEligiendo(false);
        }}
      />
    </section>
  );
}
