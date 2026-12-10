import { RefreshCw } from 'lucide-react';

import { Boton } from '../ui/index.js';

interface PropsAviso {
  hayVersionNueva: boolean;
  actualizar: () => void;
}

/** Aviso fijo abajo a la izquierda cuando hay una versión nueva (o precios nuevos) para aplicar. */
export function AvisoActualizacion({ hayVersionNueva, actualizar }: PropsAviso) {
  if (!hayVersionNueva) return null;
  return (
    <div
      role="alert"
      className="fixed bottom-4 left-4 z-40 flex items-center gap-3 rounded-caja border border-azul/30 bg-azul-fondo px-4 py-3 font-semibold text-azul shadow-suave"
    >
      <RefreshCw size={18} aria-hidden />
      <span>Hay una versión nueva</span>
      <Boton variante="oscuro" onClick={actualizar}>
        Actualizar
      </Boton>
    </div>
  );
}
