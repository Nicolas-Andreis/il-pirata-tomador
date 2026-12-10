import { describe, expect, it } from 'vitest';

import { buscarProductos, normalizar, presentacionBuscada } from './buscar.js';
import { esquemaProducto } from './producto.js';

const producto = (datos: Record<string, unknown>) =>
  esquemaProducto.parse('presentaciones' in datos ? datos : { precio: 1000, ...datos });
const productos = [
  producto({
    id: 'p14',
    categoria: 'pizzas',
    numero: 14,
    nombre: 'Huevo y Cebolla',
    presentaciones: [{ nombre: 'Entera', precio: 1 }],
  }),
  producto({
    id: 'p4',
    categoria: 'pizzas',
    numero: 4,
    nombre: 'Provolone',
    presentaciones: [{ nombre: 'Entera', precio: 1 }],
  }),
  producto({ id: 'e-carne', categoria: 'empanadas-clasicas', nombre: 'Emp. Carne' }),
  producto({ id: 'e-jyq', categoria: 'empanadas-clasicas', nombre: 'Emp. Jamón y Queso' }),
  producto({
    id: 'combo',
    categoria: 'combos',
    nombre: 'Combo Pirata',
    descripcion: 'burger de carne con papas',
  }),
  producto({ id: 'adic', categoria: 'adicionales', nombre: 'Adicional carne' }),
  producto({ id: 'cerveza', categoria: 'cervezas', nombre: 'Imperial 473 cc 14' }),
];
const ids = (consulta: string) => buscarProductos(productos, consulta).map((encontrado) => encontrado.id);

describe('buscarProductos', () => {
  it('por número de pizza, primero que lo que tenga ese número en el nombre', () => {
    expect(ids('14')).toEqual(['p14', 'cerveza']);
    expect(ids('14m')).toEqual(['p14']);
    expect(ids(' 4 ')).toEqual(['p4', 'cerveza']);
  });

  it('por palabras en nombre y descripción, sin adicionales', () => {
    expect(ids('carne')).toEqual(['e-carne', 'combo']);
    expect(ids('burger papas')).toEqual(['combo']);
  });

  it('sin tildes ni mayúsculas', () => {
    expect(ids('JAMON')).toEqual(['e-jyq']);
    expect(normalizar('  Jamón ')).toBe('jamon');
  });

  it('vacío no trae nada', () => {
    expect(ids('   ')).toEqual([]);
    expect(ids('xyz')).toEqual([]);
  });
});

describe('presentacionBuscada', () => {
  it('"14m" es la media; lo demás, la entera', () => {
    expect(presentacionBuscada('14m')).toBe('Media');
    expect(presentacionBuscada('14 M')).toBe('Media');
    expect(presentacionBuscada('14')).toBe('Entera');
    expect(presentacionBuscada('muzza')).toBe('Entera');
  });
});
