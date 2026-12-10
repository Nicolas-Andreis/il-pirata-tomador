import { useEffect, useState } from 'react';

import { protegerAlmacenamiento } from '../../../datos/index.js';

import type { EstadoAlmacenamiento } from '../../../datos/index.js';

/** Al abrir la sección pide a Chrome que proteja los datos y devuelve cómo quedó (`null` mientras pregunta). */
export function useEstadoAlmacenamiento(): EstadoAlmacenamiento | null {
  const [estado, setEstado] = useState<EstadoAlmacenamiento | null>(null);
  useEffect(() => {
    let vigente = true;
    void protegerAlmacenamiento().then((resultado) => {
      if (vigente) setEstado(resultado);
    });
    return () => {
      vigente = false;
    };
  }, []);
  return estado;
}
