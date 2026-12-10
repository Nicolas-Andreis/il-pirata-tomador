import { describe, expect, it } from 'vitest';

import { baseDePrueba } from '../pruebas/ejemplos.js';
import { preciosPublicados, traerPreciosFalso } from '../pruebas/precios-falsos.js';

import { cargarPrecios, RUTA_PRECIOS } from './index.js';

const conEnvio = (precio: unknown) => JSON.stringify({ ...preciosPublicados(), envio: { nombre: 'Envío', precio } });

describe('cargarPrecios', () => {
  it('lee el archivo publicado sin usar copias viejas del navegador', async () => {
    const traer = traerPreciosFalso();
    const resultado = await cargarPrecios(baseDePrueba(), traer);
    expect(resultado.estado).toBe('al_dia');
    expect(resultado.precios?.envio.precio).toBe(1600);
    expect(traer).toHaveBeenCalledWith(RUTA_PRECIOS, { cache: 'no-cache' });
    // El precios.json publicado: medios de pago del local, los dos descuentos cargados y ninguna promo todavía.
    expect(resultado.precios?.mediosPago.map((medio) => medio.nombre)).toEqual([
      'Efectivo',
      'Transferencia MP',
      'Clover',
      'Posnet MP',
      'Posnet Coca Cola',
      'Efectivo cadetes',
      'Efectivo Pedidos Ya',
      'Tuna/Pedro',
      'Empleados',
    ]);
    expect(resultado.precios?.descuentos.map((descuento) => descuento.nombre)).toEqual(['Empleados', 'Lunes y martes · pizzas']);
    expect(resultado.precios?.promos).toEqual([]);
  });

  it('si el archivo tiene un error sigue con los últimos precios buenos y dice dónde está', async () => {
    const base = baseDePrueba();
    await cargarPrecios(base, traerPreciosFalso(conEnvio(1800)));
    const resultado = await cargarPrecios(base, traerPreciosFalso(conEnvio('1.900')));
    expect(resultado).toMatchObject({ estado: 'con_error', error: expect.stringMatching(/^envio › precio: /) as unknown });
    expect(resultado.precios?.envio.precio).toBe(1800);
  });

  it('si el archivo está mal escrito lo explica en palabras', async () => {
    const resultado = await cargarPrecios(baseDePrueba(), traerPreciosFalso('{ "envio": , }'));
    expect(resultado).toEqual({
      estado: 'con_error',
      precios: null,
      error: 'El archivo no está bien escrito (falta o sobra una coma, una comilla o una llave)',
    });
  });

  it('sin internet usa los últimos precios buenos de la PC', async () => {
    const base = baseDePrueba();
    await cargarPrecios(base, traerPreciosFalso());
    const resultado = await cargarPrecios(base, traerPreciosFalso(null));
    expect(resultado.estado).toBe('sin_conexion');
    expect(resultado.precios?.envio.precio).toBe(1600);
  });

  it('si el sitio responde con error es como estar sin conexión', async () => {
    expect(await cargarPrecios(baseDePrueba(), traerPreciosFalso('no está', 404))).toEqual({
      estado: 'sin_conexion',
      precios: null,
    });
  });

  it('ignora unos precios guardados que se rompieron', async () => {
    const base = baseDePrueba();
    await base.config.put({ clave: 'ultimos-precios', valor: { roto: true } });
    expect(await cargarPrecios(base, traerPreciosFalso(null))).toEqual({ estado: 'sin_conexion', precios: null });
  });
});
