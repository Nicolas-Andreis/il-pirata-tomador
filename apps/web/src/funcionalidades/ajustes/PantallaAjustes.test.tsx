import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import {
  guardarPuesto,
  guardarTurno,
  leerPuesto,
  listarTurnos,
  ProveedorBase,
  ProveedorPrecios,
  ProveedorPuesto,
} from '../../datos/index.js';
import { baseDePrueba, turnoDePrueba } from '../../pruebas/ejemplos.js';
import { ProveedorAvisos } from '../../ui/index.js';

import { PantallaAjustes } from './index.js';

function mostrar(base = baseDePrueba(), persiste = true) {
  Object.defineProperty(navigator, 'storage', {
    configurable: true,
    value: { persisted: () => Promise.resolve(persiste), persist: () => Promise.resolve(persiste) },
  });
  render(
    <ProveedorBase base={base}>
      <ProveedorPrecios>
        <ProveedorPuesto>
          <ProveedorAvisos>
            <PantallaAjustes />
          </ProveedorAvisos>
        </ProveedorPuesto>
      </ProveedorPrecios>
    </ProveedorBase>,
  );
  return base;
}

describe('Ajustes → Datos de esta PC', () => {
  it('muestra si Chrome protege los datos', async () => {
    mostrar();
    expect(await screen.findByText('Protegidos')).toBeInTheDocument();
  });

  it('avisa si quedaron sin proteger', async () => {
    mostrar(baseDePrueba(), false);
    expect(await screen.findByText('Sin proteger')).toBeInTheDocument();
  });

  it('borra todo solo después de confirmar', async () => {
    const base = baseDePrueba();
    await guardarTurno(base, turnoDePrueba());
    mostrar(base);
    await userEvent.click(screen.getByRole('button', { name: 'Borrar datos de esta PC' }));
    await userEvent.click(screen.getByRole('button', { name: 'No, volver' }));
    expect(await listarTurnos(base)).toHaveLength(1);

    await userEvent.click(screen.getByRole('button', { name: 'Borrar datos de esta PC' }));
    expect(screen.getByRole('dialog', { name: '¿Borrar todos los datos de esta PC?' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Sí, borrar todo' }));
    expect(await screen.findByText('Se borraron los datos de esta PC')).toBeInTheDocument();
    expect(await listarTurnos(base)).toEqual([]);
  });
});

describe('Ajustes → Esta PC', () => {
  it('muestra el puesto y lo deja cambiar', async () => {
    const base = baseDePrueba();
    await guardarPuesto(base, 'M1');
    mostrar(base);
    expect(await screen.findByText('Mostrador 1 (M1)')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar puesto' }));
    expect(screen.getByRole('button', { name: 'Mostrador 1' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: 'Mostrador 2' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Mostrador 2 (M2)')).toBeInTheDocument();
    expect(await leerPuesto(base)).toBe('M2');
  });

  it('se puede cerrar sin cambiar', async () => {
    const base = baseDePrueba();
    await guardarPuesto(base, 'M1');
    mostrar(base);
    await screen.findByText('Mostrador 1 (M1)');
    await userEvent.click(screen.getByRole('button', { name: 'Cambiar puesto' }));
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(await leerPuesto(base)).toBe('M1');
  });

  it('sin puesto muestra una raya', async () => {
    mostrar();
    expect(await screen.findByText('—')).toBeInTheDocument();
  });
});
