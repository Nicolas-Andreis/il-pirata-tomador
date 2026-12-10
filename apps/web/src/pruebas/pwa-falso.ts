import { useEffect, useState } from 'react';
import { vi } from 'vitest';

/** Reemplazo de `virtual:pwa-register/react` en los tests: el estado se controla desde afuera. */
export const pwaFalso = {
  hayVersionNueva: false,
  actualizar: vi.fn<(recargar?: boolean) => Promise<void>>(() => Promise.resolve()),
  registro: { update: vi.fn(() => Promise.resolve()) } as { update: () => Promise<void> } | undefined,
};

interface Opciones {
  onRegisteredSW?: (url: string, registro: typeof pwaFalso.registro) => void;
}

export function useRegisterSW({ onRegisteredSW }: Opciones = {}) {
  useEffect(() => {
    onRegisteredSW?.('sw.js', pwaFalso.registro);
  }, [onRegisteredSW]);
  return {
    needRefresh: useState(pwaFalso.hayVersionNueva),
    offlineReady: useState(false),
    updateServiceWorker: pwaFalso.actualizar,
  };
}
