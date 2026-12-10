import { createContext, use, useCallback, useEffect, useMemo, useState } from 'react';



import { useBase } from './contexto.js';
import { usePrecios } from './ProveedorPrecios.js';
import { guardarPuesto, leerPuesto } from './puesto.js';

import type { Puesto } from '@pirata/dominio';
import type { ReactNode } from 'react';

export interface DatosPuesto {
  /** `true` mientras se leen el puesto guardado y los precios al abrir la app. */
  cargando: boolean;
  /** Puesto de esta PC, o `null` si no se eligió (o ya no está en el archivo de precios). */
  puesto: Puesto | null;
  /** Puestos que se pueden elegir (del archivo de precios). */
  puestos: readonly Puesto[];
  cambiarPuesto: (codigo: string) => Promise<void>;
}

const ContextoPuesto = createContext<DatosPuesto | null>(null);

export function usePuesto(): DatosPuesto {
  const datos = use(ContextoPuesto);
  if (datos === null) throw new Error('usePuesto se usa dentro de <ProveedorPuesto>');
  return datos;
}

/** Va dentro de `<ProveedorPrecios>`: los puestos salen del archivo de precios. */
export function ProveedorPuesto({ children }: { children: ReactNode }) {
  const base = useBase();
  const precios = usePrecios();
  const [leido, setLeido] = useState(false);
  const [codigo, setCodigo] = useState<string | null>(null);

  useEffect(() => {
    let vigente = true;
    void leerPuesto(base).then((guardado) => {
      if (!vigente) return;
      setCodigo(guardado);
      setLeido(true);
    });
    return () => {
      vigente = false;
    };
  }, [base]);

  const cambiarPuesto = useCallback(
    async (nuevo: string) => {
      await guardarPuesto(base, nuevo);
      setCodigo(nuevo);
    },
    [base],
  );

  const datos = useMemo(() => {
    const puestos = precios?.precios?.puestos ?? [];
    return {
      cargando: !leido || precios === null,
      puesto: puestos.find((puesto) => puesto.codigo === codigo) ?? null,
      puestos,
      cambiarPuesto,
    };
  }, [leido, precios, codigo, cambiarPuesto]);
  return <ContextoPuesto value={datos}>{children}</ContextoPuesto>;
}
