import { describe, expect, it } from 'vitest';

import { esquemaCategoria } from '../catalogo/categoria.js';
import { esquemaProducto } from '../catalogo/producto.js';

import {
  aceptaAdicionales,
  agregarAdicional,
  agregarItem,
  cambiarCantidad,
  cambiarNota,
  itemDeProducto,
  nombreDelItem,
  ProductoInvalidoError,
  quitarAdicional,
  quitarItem,
} from './cargar-items.js';
import { esquemaItem } from './item.js';

const pizzas = esquemaCategoria.parse({ id: 'pizzas', nombre: 'Pizzas', vaACocina: true, orden: 1 });
const postres = esquemaCategoria.parse({ id: 'postres', nombre: 'Postres', vaACocina: false, orden: 9 });
const pizza = (id: string, nombre: string, entera: number, media: number) =>
  esquemaProducto.parse({
    id,
    categoria: 'pizzas',
    nombre,
    presentaciones: [
      { nombre: 'Entera', precio: entera },
      { nombre: 'Media', precio: media },
    ],
  });
const muzza = pizza('muzza', 'Muzzarella', 25200, 13200);
const fugazza = pizza('fugazza', 'Fugazza', 28000, 14600);
const helado = esquemaProducto.parse({
  id: 'helado',
  categoria: 'postres',
  nombre: 'Helado',
  precio: 10000,
  variantes: ['Frutilla Francesa', 'Rocklets'],
});
const adicional = esquemaProducto.parse({
  id: 'adic-panceta',
  categoria: 'adicionales',
  nombre: 'Adic. Panceta',
  precio: 5600,
});
if (!('precio' in adicional)) throw new Error('El adicional tiene precio');

describe('itemDeProducto', () => {
  it('congela nombre y precio de la presentación elegida', () => {
    const item = itemDeProducto(muzza, pizzas, { uid: 'u1', presentacion: 'Media' });
    expect(esquemaItem.parse(item)).toEqual(item);
    expect(item).toMatchObject({
      nombre: 'Muzzarella',
      presentacion: 'Media',
      precioUnitario: 13200,
      cantidad: 1,
      vaACocina: true,
    });
  });

  it('un producto con un solo precio, con su gusto', () => {
    const item = itemDeProducto(helado, postres, { uid: 'u1', variante: 'Rocklets' });
    expect(item).toMatchObject({ variante: 'Rocklets', precioUnitario: 10000, vaACocina: false });
    expect(item).not.toHaveProperty('presentacion');
  });

  it('no deja pedir algo que el producto no tiene', () => {
    expect(() => itemDeProducto(muzza, pizzas, { uid: 'u1' })).toThrow(ProductoInvalidoError);
    expect(() => itemDeProducto(helado, postres, { uid: 'u1', presentacion: 'Media' })).toThrow(
      'Helado no tiene presentaciones',
    );
    expect(() => itemDeProducto(helado, postres, { uid: 'u1', variante: 'Menta' })).toThrow(
      'Helado no tiene el gusto Menta',
    );
    expect(() => itemDeProducto(muzza, pizzas, { uid: 'u1', variante: 'Menta' })).toThrow(
      ProductoInvalidoError,
    );
  });
});

describe('agregar, cambiar cantidad y quitar', () => {
  const media = (uid: string) => itemDeProducto(muzza, pizzas, { uid, presentacion: 'Media' });

  it('lo mismo dos veces suma cantidad en un solo renglón', () => {
    const items = agregarItem(agregarItem([], media('u1')), media('u2'));
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({ uid: 'u1', cantidad: 2 });
    const conPostre = agregarItem(
      items,
      itemDeProducto(helado, postres, { uid: 'u3', variante: 'Rocklets' }),
    );
    expect(
      agregarItem(conPostre, itemDeProducto(helado, postres, { uid: 'u4', variante: 'Rocklets' })).map(
        (item) => item.cantidad,
      ),
    ).toEqual([2, 2]);
  });

  it('distinta presentación, gusto o con adicional va en otro renglón', () => {
    let items = agregarItem([], media('u1'));
    items = agregarItem(items, itemDeProducto(muzza, pizzas, { uid: 'u2', presentacion: 'Entera' }));
    items = agregarAdicional(items, 'u2', adicional);
    items = agregarItem(items, itemDeProducto(muzza, pizzas, { uid: 'u3', presentacion: 'Entera' }));
    items = agregarItem(items, itemDeProducto(fugazza, pizzas, { uid: 'u4', presentacion: 'Media' }));
    expect(items.map((item) => item.uid)).toEqual(['u1', 'u2', 'u3', 'u4']);
  });

  it('cambia la cantidad y en 0 quita el renglón', () => {
    let items = agregarItem([], media('u1'));
    items = cambiarCantidad(items, 'u1', 2);
    expect(items[0]?.cantidad).toBe(3);
    expect(cambiarCantidad(items, 'u1', -3)).toEqual([]);
    expect(cambiarCantidad(items, 'otro', -3)).toEqual(items);
  });

  it('la nota se pone, se cambia y se saca; con nota no se suma con otro igual', () => {
    let items = cambiarNota(agregarItem([], media('u1')), 'u1', '  adicional jamón ');
    expect(items[0]?.nota).toBe('adicional jamón');
    items = agregarItem(items, media('u2'));
    expect(items.map((item) => item.cantidad)).toEqual([1, 1]);
    expect(cambiarNota(items, 'u1', 'sin sal')[0]?.nota).toBe('sin sal');
    expect(cambiarNota(items, 'u1', '   ')[0]).not.toHaveProperty('nota');
    expect(cambiarNota(items, 'u2', 'x')[0]?.nota).toBe('adicional jamón');
  });

  it('quita un renglón', () => {
    const items = agregarItem(
      agregarItem([], media('u1')),
      itemDeProducto(helado, postres, { uid: 'u2', variante: 'Rocklets' }),
    );
    expect(quitarItem(items, 'u1').map((item) => item.uid)).toEqual(['u2']);
  });
});

describe('adicionales', () => {
  it('se suman y se quitan de una pizza', () => {
    let items = [itemDeProducto(muzza, pizzas, { uid: 'u1', presentacion: 'Entera' })];
    items = agregarAdicional(agregarAdicional(items, 'u1', adicional), 'u1', adicional);
    expect(items[0]?.adicionales).toEqual([
      { productoId: 'adic-panceta', nombre: 'Adic. Panceta', precio: 5600 },
      { productoId: 'adic-panceta', nombre: 'Adic. Panceta', precio: 5600 },
    ]);
    expect(quitarAdicional(items, 'u1', 0)[0]?.adicionales).toHaveLength(1);
    expect(quitarAdicional(items, 'otro', 0)).toEqual(items);
  });

  it('solo las pizzas los aceptan', () => {
    const postre = itemDeProducto(helado, postres, { uid: 'u1', variante: 'Rocklets' });
    expect(aceptaAdicionales(postre)).toBe(false);
    expect(() => agregarAdicional([postre], 'u1', adicional)).toThrow('Helado no lleva adicionales');
    expect(agregarAdicional([postre], 'otro', adicional)).toEqual([postre]);
  });
});

describe('nombreDelItem', () => {
  it('nunca dice pizza ni entera', () => {
    expect(nombreDelItem({ nombre: 'Muzzarella', presentacion: 'Entera' })).toBe('Muzzarella');
    expect(nombreDelItem({ nombre: 'Muzzarella', presentacion: 'Media' })).toBe('Media Muzzarella');
    expect(nombreDelItem({ nombre: 'Helado', variante: 'Rocklets' })).toBe('Helado Rocklets');
  });
});
