import { useRegisterSW } from 'virtual:pwa-register/react';

/** Cada cuánto se fija si hay una versión nueva (con la app abierta todo el turno). */
const REVISAR_CADA_MS = 15 * 60 * 1000;

export interface Actualizacion {
  hayVersionNueva: boolean;
  actualizar: () => void;
}

/**
 * Guarda la app en la PC (abre sin internet) y avisa cuando hay una versión nueva.
 * No se aplica sola: espera a que alguien toque "Actualizar".
 */
export function useActualizacion(): Actualizacion {
  const {
    needRefresh: [hayVersionNueva],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_url, registro) {
      if (registro === undefined) return;
      setInterval(() => {
        void registro.update();
      }, REVISAR_CADA_MS);
    },
  });
  return {
    hayVersionNueva,
    actualizar: () => {
      void updateServiceWorker(true);
    },
  };
}
