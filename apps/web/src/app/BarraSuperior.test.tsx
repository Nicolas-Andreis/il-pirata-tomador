import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { BarraSuperior } from './BarraSuperior.js';

describe('BarraSuperior', () => {
  it('muestra el turno abierto y el nombre de la PC', () => {
    render(<BarraSuperior actual="caja" turno="Noche" pc="PC A · Caja" alVolver={() => undefined} />);
    expect(screen.getByText('Noche')).toBeInTheDocument();
    expect(screen.getByText('PC A · Caja')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Caja/ })).toHaveAttribute('aria-current', 'page');
  });

  it('sin PC elegida no muestra el chip de la PC', () => {
    render(<BarraSuperior actual="pedidos" turno={null} pc={null} alVolver={() => undefined} />);
    expect(screen.queryByText(/PC /)).not.toBeInTheDocument();
  });
});
