import { describe, expect, it } from 'vitest';

import { pesos } from '../plata/pesos.js';
import { item } from '../pruebas/ejemplos.js';

import { cambiosCocina, hayCambiosCocina } from './cambios-cocina.js';

const muzza = item();
const napo = item({ uid: 'n', productoId: 'pizza-05-napolitana', nombre: 'Napolitana' });
const coca = item({
  uid: 'c',
  productoId: 'coca',
  nombre: 'Coca Cola 500 cc',
  categoriaId: 'gaseosas',
  presentacion: undefined,
  precioUnitario: 3200,
  vaACocina: false,
});
const panceta = { productoId: 'adicionales-adic-panceta', nombre: 'Adic. Panceta', precio: pesos(5600) };

describe('cambiosCocina', () => {
  it('sin cambios no imprime nada', () => {
    const cambios = cambiosCocina([muzza, napo], [napo, muzza]);
    expect(cambios).toEqual({ agregados: [], sacados: [] });
    expect(hayCambiosCocina(cambios)).toBe(false);
  });

  it('un producto nuevo sale como agregado', () => {
    const cambios = cambiosCocina([muzza], [muzza, napo]);
    expect(cambios.agregados).toEqual([napo]);
    expect(cambios.sacados).toEqual([]);
    expect(hayCambiosCocina(cambios)).toBe(true);
  });

  it('subir la cantidad agrega solo la diferencia; bajarla saca la diferencia', () => {
    expect(cambiosCocina([muzza], [{ ...muzza, cantidad: 3 }]).agregados).toEqual([
      { ...muzza, cantidad: 2 },
    ]);
    expect(cambiosCocina([{ ...muzza, cantidad: 3 }], [muzza]).sacados).toEqual([{ ...muzza, cantidad: 2 }]);
  });

  it('cambiar un adicional es sacar la pizza sin él y agregarla con él', () => {
    const conPanceta = { ...muzza, adicionales: [panceta] };
    expect(cambiosCocina([muzza], [conPanceta])).toEqual({ agregados: [conPanceta], sacados: [muzza] });
  });

  it('una entera y una media del mismo gusto son cosas distintas', () => {
    const media = { ...muzza, uid: 'm', presentacion: 'Media' as const };
    expect(cambiosCocina([muzza], [media])).toEqual({ agregados: [media], sacados: [muzza] });
  });

  it('agregar empanadas a un pedido de pizzas', () => {
    const empanadas = item({
      uid: 'e',
      productoId: 'emp-carne',
      nombre: 'Carne',
      categoriaId: 'empanadas-clasicas',
      presentacion: undefined,
      precioUnitario: 3100,
      cantidad: 6,
    });
    expect(cambiosCocina([muzza], [muzza, empanadas]).agregados).toEqual([empanadas]);
  });

  it('las bebidas y postres no cuentan para cocina', () => {
    expect(cambiosCocina([muzza], [muzza, coca])).toEqual({ agregados: [], sacados: [] });
  });

  it('cambiar la nota es sacar sin nota y agregar con nota', () => {
    const conNota = { ...muzza, nota: 'bien cocida' };
    const cambios = cambiosCocina([muzza], [conNota]);
    expect(cambios.agregados).toEqual([conNota]);
    expect(cambios.sacados).toEqual([muzza]);
  });

  it('distingue variantes y regalos', () => {
    const conVariante = { ...muzza, variante: 'Roja' };
    const media = item({ uid: 'mm', presentacion: 'Media' });
    const regalo = {
      ...muzza,
      precioUnitario: muzza.precioUnitario,
      regalo: { promoId: 'p', promoNombre: 'Promo' },
    };
    expect(cambiosCocina([muzza], [conVariante, media, regalo]).agregados).toHaveLength(3);
  });

  it('renglones repartidos con el mismo contenido se suman', () => {
    const otraMuzza = { ...muzza, uid: 'otra' };
    expect(cambiosCocina([{ ...muzza, cantidad: 2 }], [muzza, otraMuzza])).toEqual({
      agregados: [],
      sacados: [],
    });
  });
});
