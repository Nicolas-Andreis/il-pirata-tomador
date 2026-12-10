import { describe, expect, it } from 'vitest';

import catalogoLamadrid from '../../../../datos/catalogo-lamadrid.json' with { type: 'json' };
import { mensajesDeError } from '../pruebas/mensajes.js';

import { esquemaArchivoCatalogo } from './archivo-catalogo.js';

const archivoMinimo = {
  sucursal: 'lamadrid',
  actualizado: '2026-12-09',
  moneda: 'ARS',
  envio: { nombre: 'Envío', precio: 1600 },
  categorias: [{ id: 'postres', nombre: 'Postres', va_a_cocina: false, orden: 1 }],
  productos: [{ id: 'postres-flan', categoria: 'postres', nombre: 'Flan casero', precio: 4000 }],
};

describe('esquemaArchivoCatalogo', () => {
  it('acepta el catálogo real de Lamadrid y pasa va_a_cocina a vaACocina', () => {
    const catalogo = esquemaArchivoCatalogo.parse(catalogoLamadrid);
    const pizzas = catalogo.categorias.find((categoria) => categoria.id === 'pizzas');
    const gaseosas = catalogo.categorias.find((categoria) => categoria.id === 'gaseosas');
    expect(pizzas?.vaACocina).toBe(true);
    expect(gaseosas?.vaACocina).toBe(false);
    expect(catalogo.envio.precio).toBe(1600);
  });

  it('rechaza categorías repetidas', () => {
    const archivo = {
      ...archivoMinimo,
      categorias: [archivoMinimo.categorias[0], archivoMinimo.categorias[0]],
    };
    expect(mensajesDeError(esquemaArchivoCatalogo.safeParse(archivo))).toEqual([
      'Hay categorías con el mismo id',
    ]);
  });

  it('rechaza productos repetidos y productos de una categoría que no existe', () => {
    const archivo = {
      ...archivoMinimo,
      productos: [
        archivoMinimo.productos[0],
        archivoMinimo.productos[0],
        { id: 'coca', categoria: 'gaseosas', nombre: 'Coca Cola 500 cc', precio: 3200 },
      ],
    };
    expect(mensajesDeError(esquemaArchivoCatalogo.safeParse(archivo))).toEqual([
      'Producto repetido: postres-flan',
      'La categoría gaseosas no existe',
    ]);
  });

  it('rechaza un catálogo sin productos', () => {
    expect(mensajesDeError(esquemaArchivoCatalogo.safeParse({ ...archivoMinimo, productos: [] }))).toContain(
      'El catálogo no tiene productos',
    );
  });
});
