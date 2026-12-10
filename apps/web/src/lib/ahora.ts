import { useEffect, useState } from 'react';

/** Cada cuánto se actualizan los relojes de los pedidos. */
export const INTERVALO_RELOJ_MS = 30_000;

/** La hora actual, que se renueva sola (para "hace 15 min"). */
export function useAhora(intervalo = INTERVALO_RELOJ_MS): Date {
  const [ahora, setAhora] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => {
      setAhora(new Date());
    }, intervalo);
    return () => {
      clearInterval(id);
    };
  }, [intervalo]);
  return ahora;
}
