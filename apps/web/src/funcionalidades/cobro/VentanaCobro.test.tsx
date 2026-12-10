import { esquemaArchivoPrecios } from '@pirata/dominio';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { guardarPedido, guardarTurno, pedidosDelTurno, ProveedorBase } from '../../datos/index.js';
import { baseDePrueba, pedidoDePrueba, turnoDePrueba } from '../../pruebas/ejemplos.js';
import { preciosPublicados } from '../../pruebas/precios-falsos.js';
import { ProveedorAvisos } from '../../ui/index.js';

import { VentanaCobro } from './index.js';

const { mediosPago } = esquemaArchivoPrecios.parse(preciosPublicados());

/** Pedido de $ 25.200 (una muzzarella) guardado en un turno abierto. */
async function abrirCobro() {
  const base = baseDePrueba();
  const turno = turnoDePrueba();
  const pedido = pedidoDePrueba(turno.id, 1);
  await guardarTurno(base, turno);
  await guardarPedido(base, pedido);
  const alTerminar = vi.fn();
  render(
    <ProveedorBase base={base}>
      <ProveedorAvisos>
        <VentanaCobro pedido={pedido} medios={mediosPago} alTerminar={alTerminar} />
      </ProveedorAvisos>
    </ProveedorBase>,
  );
  const guardado = async () => (await pedidosDelTurno(base, turno.id))[0];
  return { alTerminar, guardado, base };
}

const clic = (nombre: string) => userEvent.click(screen.getByRole('button', { name: nombre }));
const monto = (medio: string) => screen.getByRole('textbox', { name: `Monto en ${medio}` });
const cobrar = () => screen.getByRole('button', { name: 'Cobrar' });

describe('Cobro', () => {
  it('muestra el total, los medios en orden y el consumo interno aparte', async () => {
    await abrirCobro();
    expect(screen.getByRole('dialog', { name: 'Cobrar M1-001 · $ 25.200' })).toBeInTheDocument();
    const medios = within(screen.getByRole('group', { name: 'Medios de pago' })).getAllByRole('button');
    expect(medios.map((boton) => boton.textContent).slice(0, 3)).toEqual([
      'Efectivo',
      'Transferencia MP',
      'Clover',
    ]);
    const internos = within(screen.getByRole('group', { name: 'Consumo interno' })).getAllByRole('button');
    expect(internos.map((boton) => boton.textContent)).toEqual(['Tuna/Pedro', 'Empleados']);
    expect(cobrar()).toBeDisabled();
  });

  it('un medio se carga con el total y cobra', async () => {
    const { alTerminar, guardado } = await abrirCobro();
    await clic('Transferencia MP');
    expect(monto('Transferencia MP')).toHaveValue('25200');
    expect(screen.getByText('Completo')).toBeInTheDocument();
    await userEvent.click(cobrar());
    expect(await screen.findByText('Pedido M1-001 cobrado')).toBeInTheDocument();
    expect(alTerminar).toHaveBeenCalled();
    expect((await guardado())?.pagos).toEqual([{ medioId: 'transferencia-mp', monto: 25200 }]);
  });

  it('pago combinado: el segundo medio trae lo que falta y con dos medios se ajustan solos', async () => {
    const { guardado } = await abrirCobro();
    await clic('Clover');
    await userEvent.clear(monto('Clover'));
    await userEvent.type(monto('Clover'), '20000');
    expect(screen.getByText('Falta $ 5.200')).toBeInTheDocument();
    expect(cobrar()).toBeDisabled();
    await clic('Efectivo');
    expect(monto('Efectivo')).toHaveValue('5200');
    expect(screen.getByText('Completo')).toBeInTheDocument();
    await userEvent.clear(monto('Efectivo'));
    await userEvent.type(monto('Efectivo'), '10000');
    expect(monto('Clover')).toHaveValue('15200');
    await userEvent.click(cobrar());
    await screen.findByText('Pedido M1-001 cobrado');
    expect((await guardado())?.pagos).toEqual([
      { medioId: 'clover', monto: 15200 },
      { medioId: 'efectivo', monto: 10000 },
    ]);
  });

  it('con tres medios no se ajusta nada solo: dice cuánto sobra', async () => {
    await abrirCobro();
    await clic('Clover');
    await clic('Efectivo');
    await clic('Transferencia MP');
    await userEvent.type(monto('Transferencia MP'), '1000');
    expect(monto('Clover')).toHaveValue('25200');
    expect(screen.getByText('Sobra $ 1.000')).toBeInTheDocument();
  });

  it('tocar de nuevo un medio lo saca', async () => {
    await abrirCobro();
    await clic('Clover');
    await clic('Clover');
    expect(screen.queryByRole('textbox', { name: 'Monto en Clover' })).not.toBeInTheDocument();
  });

  it('efectivo: "paga con" con montos redondos, vuelto y se guarda', async () => {
    const { guardado } = await abrirCobro();
    await clic('Efectivo');
    expect(screen.getAllByRole('button', { name: /^\d/ }).map((boton) => boton.textContent)).toEqual([
      '26.000',
      '30.000',
      '40.000',
    ]);
    await clic('30.000');
    expect(screen.getByLabelText('Vuelto')).toHaveTextContent('Vuelto $ 4.800');
    await userEvent.clear(screen.getByRole('textbox', { name: 'Paga con' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Paga con' }), '20000');
    expect(screen.getByLabelText('Vuelto')).toHaveTextContent('No alcanza: faltan $ 5.200');
    await userEvent.type(screen.getByRole('textbox', { name: 'Paga con' }), '0');
    await userEvent.click(cobrar());
    await screen.findByText('Pedido M1-001 cobrado');
    expect(await guardado()).toMatchObject({ pagaCon: 200000 });
  });

  it('"Cobrar después" no guarda pagos', async () => {
    const { alTerminar, guardado } = await abrirCobro();
    await clic('Efectivo');
    await clic('Cobrar después');
    expect(alTerminar).toHaveBeenCalled();
    expect((await guardado())?.pagos).toEqual([]);
  });

  it('si no se puede guardar, avisa y deja reintentar', async () => {
    const { alTerminar, base } = await abrirCobro();
    await clic('Transferencia MP');
    base.close({ disableAutoOpen: true });
    await userEvent.click(cobrar());
    expect(await screen.findByText('No se pudo guardar el cobro. Probá de nuevo.')).toBeInTheDocument();
    expect(alTerminar).not.toHaveBeenCalled();
    expect(cobrar()).toBeEnabled();
  });
});
