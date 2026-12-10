import { useSyncExternalStore } from 'react';

/** Secciones de la app, en el orden del menú. La dirección es `#/<seccion>` (funciona en GitHub Pages sin servidor). */
export const SECCIONES = ['pedidos', 'caja', 'ajustes'] as const;
export type Seccion = (typeof SECCIONES)[number];

export const SECCION_INICIAL: Seccion = 'pedidos';

const esSeccion = (valor: string): valor is Seccion => (SECCIONES as readonly string[]).includes(valor);

/** `#/caja` → `caja`. Cualquier otra cosa lleva a la pantalla principal. */
export function seccionDeHash(hash: string): Seccion {
  const nombre = hash.replace(/^#\/?/, '');
  return esSeccion(nombre) ? nombre : SECCION_INICIAL;
}

export const hashDeSeccion = (seccion: Seccion): string => `#/${seccion}`;

function suscribirse(avisar: () => void): () => void {
  window.addEventListener('hashchange', avisar);
  return () => {
    window.removeEventListener('hashchange', avisar);
  };
}

/** Sección que se está mostrando; cambia con los enlaces del menú y con atrás/adelante del navegador. */
export function useSeccion(): Seccion {
  return useSyncExternalStore(suscribirse, () => seccionDeHash(window.location.hash));
}

const PREFIJO_PEDIDO = '#/pedidos/';

/** Pedido abierto en el detalle (`#/pedidos/<id>`). "Pedidos" y el logo llevan a `#/pedidos` y lo cierran. */
export function pedidoDeHash(hash: string): string | null {
  return hash.startsWith(PREFIJO_PEDIDO)
    ? decodeURIComponent(hash.slice(PREFIJO_PEDIDO.length)) || null
    : null;
}

/** El pedido abierto y cómo abrir otro o cerrarlo (queda en la dirección: atrás del navegador vuelve). */
export function usePedidoAbierto(): [string | null, (id: string | null) => void] {
  const abierto = useSyncExternalStore(suscribirse, () => pedidoDeHash(window.location.hash));
  const abrir = (id: string | null) => {
    window.location.hash =
      id === null ? hashDeSeccion('pedidos') : `${PREFIJO_PEDIDO}${encodeURIComponent(id)}`;
  };
  return [abierto, abrir];
}
