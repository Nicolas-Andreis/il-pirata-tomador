import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import catalogo from '../../../../datos/catalogo-lamadrid.json' with { type: 'json' };

import { esquemaArchivoPrecios, explicarError } from './archivo-precios.js';

const medio = (id: string, nombre: string) => ({
  id,
  nombre,
  cuentaComoEfectivo: id === 'efectivo',
  consumoInterno: false,
  conteo: id === 'efectivo' ? 'billetes' : null,
  activo: true,
  orden: 1,
});

/** Archivo de precios de ejemplo armado con el catálogo real. */
const precios = {
  ...catalogo,
  puestos: [
    { codigo: 'M1', nombre: 'Mostrador 1' },
    { codigo: 'PY', nombre: 'PC PeYa' },
  ],
  mediosPago: [medio('efectivo', 'Efectivo'), medio('transferencia-mp', 'Transferencia MP')],
  descuentos: [
    {
      id: 'empleados',
      tipo: 'porcentaje',
      valor: 25,
      nombre: 'Empleados',
      alcance: [],
      dias: [],
      automatico: false,
      activo: true,
    },
    {
      id: 'lunes-martes-pizzas',
      tipo: 'porcentaje',
      valor: 25,
      nombre: 'Lunes y martes · pizzas',
      alcance: ['pizzas'],
      dias: [1, 2],
      automatico: true,
      activo: true,
    },
  ],
  promos: [],
};

const conCambios = (cambios: Record<string, unknown>) => ({ ...structuredClone(precios), ...cambios });
const errorDe = (archivo: unknown) => {
  const resultado = esquemaArchivoPrecios.safeParse(archivo);
  if (resultado.success) throw new Error('Se esperaba un error');
  return explicarError(resultado.error);
};

describe('archivo de precios publicado', () => {
  it('un archivo completo es válido', () => {
    const archivo = esquemaArchivoPrecios.parse(precios);
    expect(archivo.envio.precio).toBe(1600);
    expect(archivo.mediosPago.map((medio) => medio.nombre)).toContain('Efectivo');
    expect(archivo.descuentos.map((descuento) => descuento.nombre)).toEqual([
      'Empleados',
      'Lunes y martes · pizzas',
    ]);
    expect(archivo.promos).toEqual([]);
  });

  it('dice dónde está un precio mal escrito', () => {
    const productos = structuredClone(precios.productos) as Record<string, unknown>[];
    productos[0] = { ...productos[0], presentaciones: [{ nombre: 'Entera', precio: '25.200' }] };
    expect(errorDe(conCambios({ productos }))).toMatch(/^productos › 1: /);
  });

  it('solo un puesto hace la caja global', () => {
    const puestos = [
      { codigo: 'M1', nombre: 'Mostrador 1', cajaGlobal: true },
      { codigo: 'PY', nombre: 'PC PeYa', cajaGlobal: true },
    ];
    expect(errorDe(conCambios({ puestos }))).toBe('puestos: Solo un puesto puede tener cajaGlobal');
    const unaSola = conCambios({ puestos: [puestos[0], { codigo: 'PY', nombre: 'PC PeYa' }] });
    expect(esquemaArchivoPrecios.safeParse(unaSola).success).toBe(true);
  });

  it('no deja puestos con el mismo código', () => {
    const puestos = [
      { codigo: 'M1', nombre: 'Mostrador 1' },
      { codigo: 'M1', nombre: 'Mostrador 2' },
    ];
    expect(errorDe(conCambios({ puestos }))).toBe('puestos › 2 › codigo: Id repetido: M1');
  });

  it('no deja medios de pago repetidos', () => {
    const [primero] = precios.mediosPago;
    expect(errorDe(conCambios({ mediosPago: [primero, primero] }))).toBe(
      'mediosPago › 2 › id: Id repetido: efectivo',
    );
  });

  it('un descuento solo puede usar categorías que existen', () => {
    const descuentos = [{ ...precios.descuentos[1], alcance: ['pizas'] }];
    expect(errorDe(conCambios({ descuentos }))).toBe(
      'descuentos › 1 › alcance › 1: La categoría pizas no existe',
    );
  });

  it('una promo tiene que usar una categoría y un producto que existen', () => {
    const promo = {
      id: 'muzza-de-regalo',
      nombre: 'Pizza + Muzzarella de regalo',
      condicion: { categoriaId: 'pizza', presentacion: 'Entera', cantidad: 1 },
      regalo: { productoId: 'no-existe', presentacion: 'Entera', cantidad: 1 },
      repetir: false,
      activo: false,
    };
    const resultado = esquemaArchivoPrecios.safeParse(
      conCambios({ promos: [promo, { ...promo, id: 'muzza-de-regalo' }] }),
    );
    expect(resultado.success).toBe(false);
    expect(resultado.error?.issues.map((problema) => problema.message)).toEqual([
      'Id repetido: muzza-de-regalo',
      'La categoría pizza no existe',
      'El producto no-existe no existe',
      'La categoría pizza no existe',
      'El producto no-existe no existe',
    ]);
  });

  it('acepta una promo bien armada', () => {
    const promo = {
      id: 'muzza-de-regalo',
      nombre: 'Pizza + Muzzarella de regalo',
      condicion: { categoriaId: 'pizzas', presentacion: 'Entera', cantidad: 1 },
      regalo: { productoId: 'pizza-01-muzzarella', presentacion: 'Entera', cantidad: 1 },
      repetir: false,
      activo: false,
    };
    expect(esquemaArchivoPrecios.parse(conCambios({ promos: [promo] })).promos).toHaveLength(1);
  });

  it('un error vacío igual se explica', () => {
    expect(explicarError(new z.ZodError([]))).toBe('El archivo no es válido');
  });

  it('explica un error sin ubicación', () => {
    expect(errorDe(null)).not.toContain('›');
  });
});
