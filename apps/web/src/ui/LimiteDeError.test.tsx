import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { LimiteDeError } from './index.js';

let fallar = true;
function Seccion() {
  if (fallar) throw new Error('falla de prueba');
  return <p>Caja</p>;
}

describe('LimiteDeError', () => {
  it('muestra el error de la sección y permite reintentar', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    render(
      <LimiteDeError>
        <Seccion />
      </LimiteDeError>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Esta sección tuvo un error');
    fallar = false;
    await userEvent.click(screen.getByRole('button', { name: 'Reintentar' }));
    expect(screen.getByText('Caja')).toBeInTheDocument();
  });
});
