import { CATEGORIA_ADICIONALES } from '../pedidos/cargar-items.js';

import type { Presentacion, Producto } from './producto.js';

/** "14" o "14m": número de pizza, con "m" para la media. */
const POR_NUMERO = /^(\d+)\s*(m?)$/i;

/** Sin tildes ni mayúsculas: "Jamón" y "jamon" son lo mismo. */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();
}

/**
 * Buscador del tomador: primero por número de pizza ("14", "14m"), después por palabras
 * en el nombre y la descripción ("carne" trae las empanadas y los combos con carne). Sin adicionales.
 */
export function buscarProductos(productos: readonly Producto[], consulta: string): Producto[] {
  const texto = normalizar(consulta);
  if (texto === '') return [];
  const numero = POR_NUMERO.exec(texto)?.[1];
  const porNumero =
    numero === undefined ? [] : productos.filter((producto) => producto.numero === Number(numero));
  const palabras = texto.split(/\s+/);
  const porNombre = productos.filter(
    (producto) =>
      producto.categoria !== CATEGORIA_ADICIONALES &&
      !porNumero.includes(producto) &&
      palabras.every((palabra) =>
        normalizar(`${producto.nombre} ${producto.descripcion ?? ''}`).includes(palabra),
      ),
  );
  return [...porNumero, ...porNombre];
}

/** Con Enter, "14m" agrega la media; si no, la entera. */
export function presentacionBuscada(consulta: string): Presentacion {
  return POR_NUMERO.exec(normalizar(consulta))?.[2] === 'm' ? 'Media' : 'Entera';
}
