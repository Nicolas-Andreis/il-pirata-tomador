import { CircleAlert, CircleCheck, X } from 'lucide-react';
import { createContext, use, useCallback, useMemo, useRef, useState } from 'react';

import { clases } from '../lib/clases.js';

import type { ReactNode } from 'react';

/** Tiempo que queda visible un aviso antes de irse solo. */
export const DURACION_AVISO_MS = 4000;

export type TipoAviso = 'exito' | 'error';

interface Aviso {
  id: number;
  tipo: TipoAviso;
  texto: string;
}

interface ApiAvisos {
  avisar: (texto: string, tipo?: TipoAviso) => void;
}

const ContextoAvisos = createContext<ApiAvisos | null>(null);

/** Muestra un aviso abajo a la izquierda (no tapa Confirmar ni Nuevo pedido). */
export function useAvisos(): ApiAvisos {
  const api = use(ContextoAvisos);
  if (api === null) throw new Error('useAvisos se usa dentro de <ProveedorAvisos>');
  return api;
}

export function ProveedorAvisos({ children }: { children: ReactNode }) {
  const [avisos, setAvisos] = useState<Aviso[]>([]);
  const siguienteId = useRef(1);

  const quitar = useCallback((id: number) => {
    setAvisos((actuales) => actuales.filter((aviso) => aviso.id !== id));
  }, []);

  const avisar = useCallback(
    (texto: string, tipo: TipoAviso = 'exito') => {
      const id = siguienteId.current++;
      setAvisos((actuales) => [...actuales, { id, tipo, texto }]);
      setTimeout(() => {
        quitar(id);
      }, DURACION_AVISO_MS);
    },
    [quitar],
  );

  const api = useMemo(() => ({ avisar }), [avisar]);

  return (
    <ContextoAvisos value={api}>
      {children}
      <div role="status" aria-live="polite" className="fixed bottom-4 left-4 z-50 flex flex-col gap-2">
        {avisos.map((aviso) => (
          <div
            key={aviso.id}
            className={clases(
              'flex min-w-72 items-center gap-3 rounded-caja border px-4 py-3 font-semibold shadow-suave',
              aviso.tipo === 'exito'
                ? 'border-verde/30 bg-verde-fondo text-verde'
                : 'border-rojo/30 bg-rojo-fondo text-rojo-texto',
            )}
          >
            {aviso.tipo === 'exito' ? (
              <CircleCheck size={18} aria-hidden />
            ) : (
              <CircleAlert size={18} aria-hidden />
            )}
            <span className="flex-1">{aviso.texto}</span>
            <button
              type="button"
              aria-label="Cerrar aviso"
              className="rounded p-1 hover:bg-black/5"
              onClick={() => {
                quitar(aviso.id);
              }}
            >
              <X size={16} />
            </button>
          </div>
        ))}
      </div>
    </ContextoAvisos>
  );
}
