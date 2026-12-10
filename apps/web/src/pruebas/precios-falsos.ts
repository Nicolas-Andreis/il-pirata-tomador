import { vi } from 'vitest';

import precios from '../../public/config/precios.json' with { type: 'json' };

/** Copia del precios.json publicado, para armar casos. */
export const preciosPublicados = () => structuredClone(precios);

/** `fetch` falso que entrega el texto dado (por defecto el precios.json real) o falla como sin internet. */
export function traerPreciosFalso(texto: string | null = JSON.stringify(precios), estado = 200) {
  return vi.fn<typeof fetch>(() =>
    texto === null
      ? Promise.reject(new TypeError('Failed to fetch'))
      : Promise.resolve(new Response(texto, { status: estado })),
  );
}
