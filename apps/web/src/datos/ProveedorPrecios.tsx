import { createContext, use, useEffect, useState } from 'react';


import { useBase } from './contexto.js';
import { cargarPrecios } from './precios.js';

import type { EstadoPrecios } from './precios.js';
import type { ReactNode } from 'react';

const ContextoPrecios = createContext<EstadoPrecios | null>(null);

/** Precios vigentes en esta PC (`null` mientras se cargan al abrir la app). */
export function usePrecios(): EstadoPrecios | null {
  return use(ContextoPrecios);
}

/** Carga los precios una vez, al abrir la app. Una versión nueva llega al tocar "Actualizar" o al volver a abrir. */
export function ProveedorPrecios({ children }: { children: ReactNode }) {
  const base = useBase();
  const [estado, setEstado] = useState<EstadoPrecios | null>(null);
  useEffect(() => {
    let vigente = true;
    void cargarPrecios(base).then((resultado) => {
      if (vigente) setEstado(resultado);
    });
    return () => {
      vigente = false;
    };
  }, [base]);
  return <ContextoPrecios value={estado}>{children}</ContextoPrecios>;
}
