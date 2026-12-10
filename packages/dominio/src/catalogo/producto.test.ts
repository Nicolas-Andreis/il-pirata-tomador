import { describe, expect, it } from 'vitest';

import { mensajesDeError } from '../pruebas/mensajes.js';

import { esquemaProducto } from './producto.js';

const muzzarella = {
  id: 'pizza-01-muzzarella',
  categoria: 'pizzas',
  numero: 1,
  nombre: 'Muzzarella',
  presentaciones: [
    { nombre: 'Entera', precio: 25200 },
    { nombre: 'Media', precio: 13200 },
  ],
};

const helado = {
  id: 'postres-helado',
  categoria: 'postres',
  nombre: 'Helado',
  precio: 10000,
  variantes: ['Bon o Bon', 'Rocklets'],
};

describe('esquemaProducto', () => {
  it('acepta una pizza con presentaciones y un postre con precio y variantes', () => {
    expect(esquemaProducto.safeParse(muzzarella).success).toBe(true);
    expect(esquemaProducto.safeParse(helado).success).toBe(true);
  });

  it('rechaza un producto con precio y presentaciones a la vez, o sin ninguno', () => {
    expect(esquemaProducto.safeParse({ ...muzzarella, precio: 25200 }).success).toBe(false);
    const { presentaciones: _sinPresentaciones, ...sinPrecio } = muzzarella;
    expect(esquemaProducto.safeParse(sinPrecio).success).toBe(false);
  });

  it('rechaza presentaciones repetidas', () => {
    const repetidas = {
      ...muzzarella,
      presentaciones: [muzzarella.presentaciones[0], muzzarella.presentaciones[0]],
    };
    expect(mensajesDeError(esquemaProducto.safeParse(repetidas))).toContain('Hay presentaciones repetidas');
  });

  it('rechaza precios con decimales y variantes vacías', () => {
    expect(esquemaProducto.safeParse({ ...helado, precio: 9999.5 }).success).toBe(false);
    expect(esquemaProducto.safeParse({ ...helado, variantes: [] }).success).toBe(false);
  });
});
