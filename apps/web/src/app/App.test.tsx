import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { BasePirata, borrarTodo, cargarPrecios, guardarPuesto } from '../datos/index.js';
import { preciosPublicados, traerPreciosFalso } from '../pruebas/precios-falsos.js';
import { pwaFalso } from '../pruebas/pwa-falso.js';

import { App } from './App.js';

const irA = (hash: string) => {
  act(() => {
    window.location.hash = hash;
    window.dispatchEvent(new HashChangeEvent('hashchange'));
  });
};

// La app usa la base de siempre: cada caso arranca vacío, salvo el puesto de la PC ya elegido.
beforeEach(async () => {
  const base = new BasePirata();
  await borrarTodo(base);
  await guardarPuesto(base, 'M1');
});

describe('App', () => {
  it('arranca en Pedidos, con la barra, CONTINGENCIA y sin turno abierto', async () => {
    render(<App />);
    expect(await screen.findByText('Todavía no hay pedidos en este turno')).toBeInTheDocument();
    expect(screen.getByText('CONTINGENCIA')).toBeInTheDocument();
    expect(screen.getByText('Sin turno abierto')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Pedidos/ })).toHaveAttribute('aria-current', 'page');
  });

  it('cambia de sección con el menú y el logo vuelve a Pedidos', async () => {
    render(<App />);
    irA('#/caja');
    expect(await screen.findByText('No hay un turno abierto')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Caja/ })).toHaveAttribute('aria-current', 'page');
    irA('#/ajustes');
    expect(await screen.findByText('Ajustes de esta PC')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Tomador de pedidos/ })).toHaveAttribute('href', '#/pedidos');
  });

  it('tocar Pedidos o el logo estando en Pedidos sale del pedido en carga, aunque esté vacío', async () => {
    render(<App />);
    irA('#/pedidos');
    const nuevo = await screen.findByRole('button', { name: 'Nuevo pedido' });
    await vi.waitFor(() => {
      expect(nuevo).toBeEnabled();
    });
    await userEvent.click(nuevo);
    expect(await screen.findByRole('heading', { name: 'Nuevo pedido' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: /Pedidos/ }));
    expect(await screen.findByText('Todavía no hay pedidos en este turno')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Nuevo pedido' }));
    expect(await screen.findByRole('heading', { name: 'Nuevo pedido' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: /Tomador de pedidos/ }));
    expect(await screen.findByText('Todavía no hay pedidos en este turno')).toBeInTheDocument();
  });
});

describe('versión nueva', () => {
  afterEach(() => {
    pwaFalso.hayVersionNueva = false;
    vi.useRealTimers();
  });

  it('sin versión nueva no hay aviso', async () => {
    render(<App />);
    await screen.findByText('Todavía no hay pedidos en este turno');
    expect(screen.queryByText('Hay una versión nueva')).not.toBeInTheDocument();
  });

  it('avisa y se aplica recién al tocar Actualizar', async () => {
    pwaFalso.hayVersionNueva = true;
    render(<App />);
    expect(await screen.findByText('Hay una versión nueva')).toBeInTheDocument();
    expect(pwaFalso.actualizar).not.toHaveBeenCalled();
    await userEvent.click(screen.getByRole('button', { name: 'Actualizar' }));
    expect(pwaFalso.actualizar).toHaveBeenCalledWith(true);
  });

  it('se fija cada 15 minutos si hay una versión nueva', () => {
    vi.useFakeTimers();
    render(<App />);
    expect(pwaFalso.registro?.update).not.toHaveBeenCalled();
    act(() => {
      vi.advanceTimersByTime(15 * 60 * 1000);
    });
    expect(pwaFalso.registro?.update).toHaveBeenCalledOnce();
  });

  it('si el navegador no registró nada, no revisa', () => {
    const registro = pwaFalso.registro;
    pwaFalso.registro = undefined;
    vi.useFakeTimers();
    render(<App />);
    act(() => {
      vi.advanceTimersByTime(15 * 60 * 1000);
    });
    pwaFalso.registro = registro;
    expect(registro?.update).not.toHaveBeenCalled();
  });
});

describe('App · aviso de precios', () => {
  const avisoCon = async (traer: typeof fetch) => {
    vi.stubGlobal('fetch', traer);
    render(<App />);
    return screen.findByRole('alert');
  };

  it('sin aviso si los precios están bien', async () => {
    render(<App />);
    expect(await screen.findByText('Todavía no hay pedidos en este turno')).toBeInTheDocument();
    await act(() => Promise.resolve());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('si el archivo tiene un error lo dice y dónde', async () => {
    const aviso = await avisoCon(traerPreciosFalso('{ roto'));
    expect(aviso).toHaveTextContent(
      'El archivo de precios tiene un error y esta PC no tiene precios anteriores.',
    );
    expect(aviso).toHaveTextContent('Dónde: El archivo no está bien escrito');
  });

  it('con precios anteriores avisa que se usan esos', async () => {
    await cargarPrecios(new BasePirata(), traerPreciosFalso());
    const aviso = await avisoCon(
      traerPreciosFalso(JSON.stringify({ ...preciosPublicados(), mediosPago: [] })),
    );
    expect(aviso).toHaveTextContent('El archivo de precios tiene un error. Se usan los precios anteriores.');
    expect(aviso).toHaveTextContent('Dónde: mediosPago: No hay medios de pago');
  });

  it('sin internet y sin precios guardados pide revisar la conexión', async () => {
    const aviso = await avisoCon(traerPreciosFalso(null));
    expect(aviso).toHaveTextContent('No se pudieron cargar los precios. Revisá la conexión a internet.');
  });

  it('sin internet pero con precios guardados no molesta', async () => {
    await cargarPrecios(new BasePirata(), traerPreciosFalso());
    vi.stubGlobal('fetch', traerPreciosFalso(null));
    render(<App />);
    expect(await screen.findByText('Todavía no hay pedidos en este turno')).toBeInTheDocument();
    await act(() => Promise.resolve());
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});

describe('App · puesto de la PC', () => {
  it('la primera vez pide el puesto y no deja seguir sin elegirlo', async () => {
    await borrarTodo(new BasePirata());
    render(<App />);
    const ventana = await screen.findByRole('dialog', { name: '¿Qué puesto es esta PC?' });
    expect(screen.queryByRole('button', { name: 'Cerrar' })).not.toBeInTheDocument();
    await userEvent.keyboard('{Escape}');
    expect(ventana).toBeInTheDocument();

    expect(screen.getAllByRole('button').map((boton) => boton.textContent)).toEqual([
      'Mostrador 1',
      'Mostrador 2',
      'PC PeYa',
    ]);
    await userEvent.click(screen.getByRole('button', { name: 'PC PeYa' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('PC PeYa')).toBeInTheDocument();
  });

  it('con el puesto ya elegido no pregunta y lo muestra arriba', async () => {
    render(<App />);
    expect(await screen.findByText('Mostrador 1')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});
