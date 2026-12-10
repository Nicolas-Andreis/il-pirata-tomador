import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Inbox } from 'lucide-react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { Boton, Chip, EstadoVacio, Interruptor, Modal, Tabla } from './index.js';

describe('Boton', () => {
  it('es un botón común (no envía formularios) y responde al clic', async () => {
    const alTocar = vi.fn();
    render(
      <Boton variante="principal" onClick={alTocar}>
        Confirmar
      </Boton>,
    );
    const boton = screen.getByRole('button', { name: 'Confirmar' });
    expect(boton).toHaveAttribute('type', 'button');
    await userEvent.click(boton);
    expect(alTocar).toHaveBeenCalledOnce();
  });

  it('deshabilitado no responde', async () => {
    const alTocar = vi.fn();
    render(
      <Boton disabled onClick={alTocar}>
        Cobrar
      </Boton>,
    );
    await userEvent.click(screen.getByRole('button', { name: 'Cobrar' }));
    expect(alTocar).not.toHaveBeenCalled();
  });
});

describe('Chip y EstadoVacio', () => {
  it('muestran su texto', () => {
    render(
      <>
        <Chip tono="verde">Pagado</Chip>
        <EstadoVacio icono={Inbox} titulo="Todavía no hay pedidos">
          <Boton>Nuevo pedido</Boton>
        </EstadoVacio>
      </>,
    );
    expect(screen.getByText('Pagado')).toBeInTheDocument();
    expect(screen.getByText('Todavía no hay pedidos')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Nuevo pedido' })).toBeInTheDocument();
  });
});

describe('Interruptor', () => {
  function Ejemplo() {
    const [activo, setActivo] = useState(false);
    return <Interruptor activo={activo} alCambiar={setActivo} etiqueta="Simulacro" />;
  }

  it('se prende y se apaga tocando la etiqueta', async () => {
    render(<Ejemplo />);
    const interruptor = screen.getByRole('switch', { name: 'Simulacro' });
    expect(interruptor).not.toBeChecked();
    await userEvent.click(screen.getByText('Simulacro'));
    expect(interruptor).toBeChecked();
  });
});

describe('Modal', () => {
  function Ejemplo() {
    const [abierto, setAbierto] = useState(true);
    return (
      <Modal
        abierto={abierto}
        alCambiar={setAbierto}
        titulo="¿Desea cancelar el pedido A-007?"
        acciones={<Boton>Sí, cancelar</Boton>}
      >
        <p>Motivo</p>
      </Modal>
    );
  }

  it('muestra título, contenido y acciones, y se cierra con la X', async () => {
    render(<Ejemplo />);
    expect(screen.getByRole('dialog', { name: '¿Desea cancelar el pedido A-007?' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Sí, cancelar' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('se cierra con Esc', async () => {
    render(<Ejemplo />);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('sin acciones no muestra la fila de botones', () => {
    render(
      <Modal abierto alCambiar={vi.fn()} titulo="Aviso">
        <p>Hola</p>
      </Modal>,
    );
    expect(screen.getAllByRole('button')).toHaveLength(1);
  });
});

describe('Tabla', () => {
  const columnas = [
    { titulo: 'Pedido', celda: (fila: { numero: string }) => fila.numero },
    { titulo: 'Total', celda: () => '$ 1.000', alinear: 'der' as const },
  ];

  it('muestra una fila por elemento', () => {
    render(
      <Tabla
        columnas={columnas}
        filas={[{ numero: 'A-001' }, { numero: 'A-002' }]}
        clave={(f) => f.numero}
        vacio="Sin pedidos"
      />,
    );
    expect(screen.getAllByRole('row')).toHaveLength(3);
    expect(screen.getByText('A-002')).toBeInTheDocument();
  });

  it('sin filas muestra el estado vacío', () => {
    render(<Tabla columnas={columnas} filas={[]} clave={(f) => f.numero} vacio="Sin pedidos" />);
    expect(screen.getByText('Sin pedidos')).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });
});
