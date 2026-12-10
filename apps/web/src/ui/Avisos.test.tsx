import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { Boton, DURACION_AVISO_MS, ProveedorAvisos, useAvisos } from './index.js';

function Disparador() {
  const { avisar } = useAvisos();
  return (
    <>
      <Boton
        onClick={() => {
          avisar('Pedido A-007 guardado');
        }}
      >
        ok
      </Boton>
      <Boton
        onClick={() => {
          avisar('No se pudo imprimir', 'error');
        }}
      >
        error
      </Boton>
    </>
  );
}

describe('Avisos', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  const tocar = (nombre: string) => {
    act(() => {
      screen.getByRole('button', { name: nombre }).click();
    });
  };

  it('muestra el aviso y se va solo', () => {
    render(
      <ProveedorAvisos>
        <Disparador />
      </ProveedorAvisos>,
    );
    tocar('ok');
    expect(screen.getByRole('status')).toHaveTextContent('Pedido A-007 guardado');
    act(() => {
      vi.advanceTimersByTime(DURACION_AVISO_MS);
    });
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('un error se ve y se puede cerrar a mano', () => {
    render(
      <ProveedorAvisos>
        <Disparador />
      </ProveedorAvisos>,
    );
    tocar('error');
    expect(screen.getByRole('status')).toHaveTextContent('No se pudo imprimir');
    tocar('Cerrar aviso');
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });

  it('fuera del proveedor avisa del error de programación', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    expect(() => render(<Disparador />)).toThrow('useAvisos se usa dentro de <ProveedorAvisos>');
  });
});
