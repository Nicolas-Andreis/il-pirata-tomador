import { createContext, use, useCallback, useEffect, useMemo, useState } from 'react';

import { useBase } from './contexto.js';
import { abrirTurno, guardarTurno, turnoAbierto } from './registros.js';

import type { NombreTurno, Turno } from '@pirata/dominio';
import type { ReactNode } from 'react';

export interface DatosTurno {
  /** `true` mientras se lee el turno abierto al arrancar. */
  cargando: boolean;
  /** El turno abierto de esta PC, o `null`. */
  turno: Turno | null;
  abrir: (nombre: NombreTurno) => Promise<Turno>;
  /** Guarda el turno abierto (lo contado) o lo cierra: cerrado, deja de ser el turno abierto. */
  guardar: (turno: Turno) => Promise<void>;
}

const ContextoTurno = createContext<DatosTurno | null>(null);

export function useTurno(): DatosTurno {
  const datos = use(ContextoTurno);
  if (datos === null) throw new Error('useTurno se usa dentro de <ProveedorTurno>');
  return datos;
}

/** El turno abierto de esta PC, compartido por la barra superior, Pedidos y Caja. */
export function ProveedorTurno({ children }: { children: ReactNode }) {
  const base = useBase();
  const [cargando, setCargando] = useState(true);
  const [turno, setTurno] = useState<Turno | null>(null);

  useEffect(() => {
    let vigente = true;
    void turnoAbierto(base).then((abierto) => {
      if (!vigente) return;
      setTurno(abierto);
      setCargando(false);
    });
    return () => {
      vigente = false;
    };
  }, [base]);

  const abrir = useCallback(
    async (nombre: NombreTurno) => {
      const abierto = await abrirTurno(base, nombre, new Date());
      setTurno(abierto);
      return abierto;
    },
    [base],
  );

  const guardar = useCallback(
    async (cambiado: Turno) => {
      await guardarTurno(base, cambiado);
      setTurno(cambiado.estado === 'abierto' ? cambiado : null);
    },
    [base],
  );

  const datos = useMemo(() => ({ cargando, turno, abrir, guardar }), [cargando, turno, abrir, guardar]);
  return <ContextoTurno value={datos}>{children}</ContextoTurno>;
}
