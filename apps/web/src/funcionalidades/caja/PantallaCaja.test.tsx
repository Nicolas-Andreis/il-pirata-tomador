import { leerRespaldo } from '@pirata/dominio';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  guardarMovimiento,
  guardarPedido,
  guardarPuesto,
  guardarTurno,
  listarTurnos,
  movimientosDelTurno,
  ProveedorBase,
  ProveedorPrecios,
  ProveedorPuesto,
  ProveedorTurno,
  turnoAbierto,
} from '../../datos/index.js';
import { descargas } from '../../lib/descarga.js';
import { impresora } from '../../lib/impresion.js';
import { baseDePrueba, movimientoDePrueba, pedidoDePrueba, turnoDePrueba } from '../../pruebas/ejemplos.js';
import { ProveedorAvisos } from '../../ui/index.js';

import { PantallaCaja } from './index.js';

import type { BasePirata } from '../../datos/index.js';
import type { Pedido, Turno } from '@pirata/dominio';

const AHORA = new Date('2026-12-09T23:50:00-03:00');
const imprimir = vi.fn<(html: string) => void>();
const descargar = vi.fn<(nombre: string, contenido: string) => void>();
beforeEach(() => {
  imprimir.mockReset();
  descargar.mockReset();
  vi.spyOn(impresora, 'imprimir').mockImplementation(imprimir);
  vi.spyOn(descargas, 'descargar').mockImplementation(descargar);
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(AHORA);
});
afterEach(() => {
  vi.useRealTimers();
});
const texto = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ');

function Pantalla({ base }: { base: BasePirata }) {
  return (
    <ProveedorBase base={base}>
      <ProveedorPrecios>
        <ProveedorPuesto>
          <ProveedorTurno>
            <ProveedorAvisos>
              <PantallaCaja />
            </ProveedorAvisos>
          </ProveedorTurno>
        </ProveedorPuesto>
      </ProveedorPrecios>
    </ProveedorBase>
  );
}

const pago = (medioId: string, monto: number) => ({ pagos: [{ medioId, monto }] });

/** Turno de la noche con: efectivo, clover, uno sin cobrar, uno cancelado, consumo interno y un egreso. */
async function conTurno(
  crear?: (turnoId: string) => Pedido[],
  turno: Turno = turnoDePrueba(),
  puesto = 'M1',
) {
  const base = baseDePrueba();
  await guardarTurno(base, turno);
  const pedidos = crear?.(turno.id) ?? [
    pedidoDePrueba(turno.id, 1, pago('efectivo', 25200)),
    pedidoDePrueba(turno.id, 2, pago('clover', 25200)),
    pedidoDePrueba(turno.id, 3),
    pedidoDePrueba(turno.id, 4, {
      ...pago('efectivo', 25200),
      cancelado: { en: '2026-12-09T21:30:00-03:00' },
    }),
    pedidoDePrueba(turno.id, 5, pago('tuna-pedro', 25200)),
  ];
  for (const pedido of pedidos) await guardarPedido(base, pedido);
  if (crear === undefined) await guardarMovimiento(base, movimientoDePrueba(turno.id));
  await guardarPuesto(base, puesto);
  render(<Pantalla base={base} />);
  await screen.findByRole('heading', { name: 'Caja · Turno Noche' });
  return { base, turno };
}

const fila = (medio: string) => screen.getByRole('rowheader', { name: medio }).closest('tr') as HTMLElement;
const clic = (nombre: string) => userEvent.click(screen.getByRole('button', { name: nombre }));

describe('Caja · turno actual', () => {
  it('sin turno deja abrir uno', async () => {
    const base = baseDePrueba();
    render(<Pantalla base={base} />);
    expect(await screen.findByText('No hay un turno abierto')).toBeInTheDocument();
    await clic('Abrir turno Noche');
    expect(await screen.findByRole('heading', { name: 'Caja · Turno Noche' })).toBeInTheDocument();
    expect((await turnoAbierto(base))?.nombre).toBe('noche');
  });

  it('sistema, movimientos, esperado; sin cobrar y consumo interno aparte', async () => {
    await conTurno();
    expect(screen.getByText('09/12/2026 · abierto 19:00')).toBeInTheDocument();
    expect(fila('Efectivo')).toHaveTextContent('$ 25.200-$ 3.500$ 21.700');
    expect(fila('Clover')).toHaveTextContent('$ 25.200—$ 25.200');
    expect(fila('Total')).toHaveTextContent('$ 50.400$ 46.900');
    expect(screen.getByText(/1 pedido sin cobrar/)).toHaveTextContent(
      '1 pedido sin cobrar o con pago incompleto ($ 25.200)',
    );
    expect(screen.getByText('Consumo interno · se informa, no se cuenta')).toBeInTheDocument();
    expect(fila('Tuna/Pedro')).toHaveTextContent('No entra plata a la caja');
    expect(screen.getByText('1 cancelados aparte')).toBeInTheDocument();
  });

  it('el real se escribe, muestra la diferencia y queda guardado en el turno', async () => {
    const { base } = await conTurno();
    const real = screen.getByRole('textbox', { name: 'Contado Efectivo' });
    await userEvent.type(real, '21700');
    expect(within(fila('Efectivo')).getByText('Cuadra')).toBeInTheDocument();
    await userEvent.clear(real);
    await userEvent.type(real, '20000');
    expect(real).toHaveValue('20.000');
    expect(within(fila('Efectivo')).getByText('-$ 1.700 faltante')).toBeInTheDocument();
    expect(within(fila('Total')).getByText('-$ 1.700 faltante')).toBeInTheDocument();
    await vi.waitFor(async () => {
      expect((await turnoAbierto(base))?.estado === 'abierto' && (await turnoAbierto(base))).toMatchObject({
        borrador: { reales: { efectivo: 20000 } },
      });
    });
    await userEvent.clear(real);
    expect(within(fila('Efectivo')).queryByText(/faltante/)).not.toBeInTheDocument();
  });

  it('los billetes se leen de arriba a abajo, de mayor a menor', async () => {
    await conTurno();
    await clic('Contar Efectivo');
    const campos = screen.getAllByLabelText(/^Billetes de/).map((campo) => campo.getAttribute('aria-label'));
    expect(campos.slice(0, 3)).toEqual([
      'Billetes de $ 20.000',
      'Billetes de $ 10.000',
      'Billetes de $ 2.000',
    ]);
    const grilla = screen.getByLabelText('Billetes de $ 20.000').closest('div');
    expect(grilla).toHaveClass('grid-flow-col');
  });

  it('conteo de billetes: suma sola, compara y al terminar pasa a Contado', async () => {
    const { base } = await conTurno();
    await clic('Contar Efectivo');
    const ventana = screen.getByRole('dialog', { name: 'Billetes · Efectivo' });
    await userEvent.type(within(ventana).getByLabelText('Billetes de $ 10.000'), '2');
    await userEvent.type(within(ventana).getByLabelText('Billetes de $ 1.000'), '1');
    expect(within(ventana).queryByLabelText('Monedas y otros')).not.toBeInTheDocument();
    await userEvent.type(within(ventana).getByLabelText('Billetes de $ 500'), '1');
    await userEvent.type(within(ventana).getByLabelText('Billetes de $ 200'), '1');
    expect(within(ventana).getByLabelText('Total contado')).toHaveTextContent('$ 21.700');
    expect(within(ventana).getByText('Cuadra')).toBeInTheDocument();
    await userEvent.clear(within(ventana).getByLabelText('Billetes de $ 1.000'));
    expect(within(ventana).getByText('-$ 1.000 faltante')).toBeInTheDocument();
    await clic('Listo');
    expect(screen.getByRole('textbox', { name: 'Contado Efectivo' })).toHaveValue('20.700');
    await vi.waitFor(async () => {
      const turno = await turnoAbierto(base);
      expect(turno?.estado === 'abierto' && turno.borrador?.conteos['efectivo']).toEqual({
        billetes: { '10000': 2, '500': 1, '200': 1 },
        otros: 0,
        tickets: [],
      });
    });
    // Se vuelve a abrir con lo contado; vaciarlo no borra lo que ya pasó a Contado.
    await clic('Contar Efectivo');
    expect(screen.getByLabelText('Billetes de $ 10.000')).toHaveValue('2');
    expect(screen.queryByRole('button', { name: 'Usar como real' })).not.toBeInTheDocument();
    await clic('Limpiar');
    expect(screen.getByLabelText('Total contado')).toHaveTextContent('$ 0');
    await clic('Listo');
    expect(screen.getByRole('textbox', { name: 'Contado Efectivo' })).toHaveValue('20.700');
  });

  it('cupones de posnet: Enter agrega, se pueden quitar y al terminar pasan a Contado', async () => {
    await conTurno();
    await clic('Contar Clover');
    const monto = screen.getByRole('textbox', { name: 'Monto del ticket' });
    await userEvent.type(monto, '25200{Enter}');
    await userEvent.type(monto, '100{Enter}');
    await userEvent.type(monto, '{Enter}');
    expect(
      within(screen.getByRole('list', { name: 'Tickets cargados' })).getAllByRole('listitem'),
    ).toHaveLength(2);
    expect(screen.getByText('+$ 100 sobrante')).toBeInTheDocument();
    await clic('Quitar ticket 2');
    await userEvent.type(monto, '0');
    await clic('Agregar');
    expect(screen.getByText('1 ticket')).toBeInTheDocument();
    await clic('Listo');
    expect(within(fila('Clover')).getByText('Cuadra')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Contar Clover' })).toHaveTextContent('Tickets (1)');
  });

  it('movimientos: pide monto y descripción, suma en su medio y se cancela con motivo', async () => {
    const { base, turno } = await conTurno((turnoId) => [
      pedidoDePrueba(turnoId, 1, pago('efectivo', 25200)),
    ]);
    expect(screen.getByText('Todavía no hay movimientos en este turno.')).toBeInTheDocument();
    await clic('Nuevo movimiento');
    await clic('Guardar movimiento');
    expect(screen.getByRole('alert')).toHaveTextContent('Falta el monto · Falta la descripción');
    await clic('Ingreso (entra plata)');
    await userEvent.type(screen.getByRole('textbox', { name: /Monto/ }), '5000');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Medio' }), 'efectivo');
    await userEvent.type(screen.getByRole('textbox', { name: /Descripción/ }), 'Cambio extra');
    await clic('Guardar movimiento');
    expect(await screen.findByText('Ingreso de $ 5.000 guardado')).toBeInTheDocument();
    expect(await screen.findByRole('listitem', { name: 'Movimiento Cambio extra' })).toHaveTextContent(
      '+$ 5.000',
    );
    expect(fila('Efectivo')).toHaveTextContent('$ 25.200+$ 5.000$ 30.200');
    await clic('Cancelar movimiento Cambio extra');
    await clic('No, volver');
    await clic('Cancelar movimiento Cambio extra');
    await userEvent.type(screen.getByRole('textbox', { name: 'Motivo (opcional)' }), 'era de ayer');
    await clic('Sí, cancelar movimiento');
    expect(await screen.findByText('Cancelado: era de ayer')).toBeInTheDocument();
    expect(fila('Efectivo')).toHaveTextContent('$ 25.200—$ 25.200');
    expect((await movimientosDelTurno(base, turno.id))[0]?.cancelado?.motivo).toBe('era de ayer');
  });

  it('imprimir caja sin cerrar', async () => {
    await conTurno();
    await clic('Imprimir caja');
    expect(imprimir).toHaveBeenCalledOnce();
    expect(texto(imprimir.mock.calls[0]?.[0] ?? '')).toContain('CAJA NOCHE');
  });
});

describe('Caja · cerrar turno', () => {
  it('avisa lo que falta; Volver no cierra', async () => {
    await conTurno();
    await clic('Cerrar turno');
    const ventana = screen.getByRole('dialog', { name: 'Cerrar turno Noche' });
    expect(ventana).toHaveTextContent('Hay 1 pedido sin cobrar o con pago incompleto ($ 25.200).');
    expect(ventana).toHaveTextContent('Sin contar: Efectivo, Clover.');
    await clic('Volver');
    expect(screen.getByRole('heading', { name: 'Caja · Turno Noche' })).toBeInTheDocument();
  });

  it('cierra con lo contado, imprime, descarga el respaldo y borra lo de más de 7 días', async () => {
    const viejo = turnoDePrueba({
      fecha: '2026-11-30',
      abiertoEn: '2026-11-30T19:00:00-03:00',
      estado: 'cerrado',
      cerradoEn: '2026-11-30T23:30:00-03:00',
      cierre: { reales: {}, conteos: {} },
    });
    const base = baseDePrueba();
    await guardarTurno(base, viejo);
    const turno = turnoDePrueba();
    await guardarTurno(base, turno);
    await guardarPedido(base, pedidoDePrueba(turno.id, 1, pago('efectivo', 25200)));
    await guardarPuesto(base, 'M1');
    render(<Pantalla base={base} />);
    await userEvent.type(await screen.findByRole('textbox', { name: 'Contado Efectivo' }), '25200');
    await clic('Cerrar turno');
    expect(screen.getByRole('dialog')).not.toHaveTextContent('Sin contar');
    await clic('Cerrar turno e imprimir');
    expect(
      await screen.findByText('Turno Noche cerrado: se imprimió la caja y se descargó el respaldo'),
    ).toBeInTheDocument();
    expect(screen.getByText('No hay un turno abierto')).toBeInTheDocument();
    expect(texto(imprimir.mock.calls[0]?.[0] ?? '')).toContain('CAJA NOCHE');
    const [nombre, contenido] = descargar.mock.calls[0] ?? ['', ''];
    expect(nombre).toBe('respaldo-M1-2026-12-09-noche.json');
    const respaldo = leerRespaldo(contenido);
    expect(respaldo.pedidos).toHaveLength(1);
    expect(respaldo.turno).toMatchObject({ estado: 'cerrado', cierre: { reales: { efectivo: 25200 } } });
    const turnos = await listarTurnos(base);
    expect(turnos.map((guardado) => guardado.id)).toEqual([turno.id]);
  });
});

describe('Caja · turnos anteriores', () => {
  const cerrado = (cambios = {}) =>
    turnoDePrueba({
      estado: 'cerrado',
      cerradoEn: '2026-12-09T23:40:00-03:00',
      cierre: {
        reales: { efectivo: 25000 },
        conteos: { efectivo: { billetes: { '10000': 2, '1000': 5 }, otros: 0, tickets: [] } },
      },
      ...cambios,
    });

  async function anteriores(turnos: Turno[]) {
    const base = baseDePrueba();
    for (const turno of turnos) {
      await guardarTurno(base, turno);
      await guardarPedido(base, pedidoDePrueba(turno.id, 1, pago('efectivo', 25200)));
    }
    await guardarPuesto(base, 'M1');
    render(<Pantalla base={base} />);
    await userEvent.click(screen.getByRole('tab', { name: 'Turnos anteriores' }));
    await screen.findByRole('heading', { name: 'Caja · Turnos anteriores' });
    return base;
  }

  it('vacío lo dice', async () => {
    await anteriores([]);
    expect(await screen.findByText('Todavía no hay turnos cerrados en esta PC.')).toBeInTheDocument();
  });

  it('lista los cerrados con su diferencia; Ver caja muestra la tabla y reimprime', async () => {
    await anteriores([cerrado(), turnoDePrueba()]);
    const filaTurno = (await screen.findByRole('button', { name: 'Ver caja Noche 09/12/2026' })).closest(
      'tr',
    );
    expect(filaTurno).toHaveTextContent('09/12/2026Noche19:00 – 23:401$ 25.200-$ 200 faltante');
    await clic('Ver caja Noche 09/12/2026');
    const ventana = screen.getByRole('dialog', { name: 'Caja · Noche 09/12/2026' });
    expect(within(ventana).queryByRole('textbox')).not.toBeInTheDocument();
    expect(within(ventana).getByRole('rowheader', { name: 'Efectivo' }).closest('tr')).toHaveTextContent(
      '$ 25.000',
    );
    await userEvent.click(within(ventana).getByRole('button', { name: 'Reimprimir caja' }));
    expect(texto(imprimir.mock.calls[0]?.[0] ?? '')).toContain('DIFERENCIA TOTAL');
    await userEvent.click(within(ventana).getByRole('button', { name: 'Cerrar' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('importa un respaldo después de confirmar; un archivo cualquiera se rechaza', async () => {
    const base = await anteriores([]);
    const turno = cerrado();
    const respaldo = {
      app: 'il-pirata-tomador',
      version: 1,
      puesto: 'M2',
      creadoEn: '2026-12-09T23:45:00-03:00',
      turno,
      pedidos: [pedidoDePrueba(turno.id, 1, pago('efectivo', 25200))],
      movimientos: [],
    };
    const archivo = screen.getByLabelText('Archivo de respaldo');
    await userEvent.upload(archivo, new File(['hola'], 'otro.json', { type: 'application/json' }));
    expect(
      await screen.findByText('Ese archivo no es un respaldo de esta app o está dañado.'),
    ).toBeInTheDocument();
    await userEvent.upload(
      archivo,
      new File([JSON.stringify(respaldo)], 'r.json', { type: 'application/json' }),
    );
    const ventana = await screen.findByRole('dialog', { name: '¿Importar este respaldo?' });
    expect(ventana).toHaveTextContent('Turno Noche 09/12/2026 de M2 · 1 pedidos · 0 movimientos.');
    await clic('No, volver');
    await userEvent.upload(
      archivo,
      new File([JSON.stringify(respaldo)], 'r.json', { type: 'application/json' }),
    );
    await userEvent.click(await screen.findByRole('button', { name: 'Importar' }));
    expect(await screen.findByText('Respaldo del turno Noche 09/12/2026 importado')).toBeInTheDocument();
    expect(await screen.findByRole('button', { name: 'Ver caja Noche 09/12/2026' })).toBeInTheDocument();
    await userEvent.upload(
      archivo,
      new File([JSON.stringify(respaldo)], 'r.json', { type: 'application/json' }),
    );
    expect(await screen.findByText('Ese turno ya está en esta PC: se reemplaza.')).toBeInTheDocument();
    expect(await listarTurnos(base)).toHaveLength(1);
  });
});

describe('Caja global en Mostrador 1', () => {
  it('Mostrador 2 solo ve lo del sistema e imprime el reporte para pasar', async () => {
    await conTurno(undefined, turnoDePrueba(), 'M2');
    expect(screen.queryByRole('textbox', { name: 'Contado Efectivo' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Contar Efectivo' })).not.toBeInTheDocument();
    expect(screen.queryByRole('columnheader', { name: 'Diferencia' })).not.toBeInTheDocument();
    expect(screen.getByRole('columnheader', { name: 'Para pasar' })).toBeInTheDocument();
    expect(screen.getByText(/La plata se cuenta en la caja de Mostrador 1/)).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Cajas de otras PCs' })).not.toBeInTheDocument();
    await clic('Imprimir reporte');
    const ticket = texto(imprimir.mock.calls[0]?.[0] ?? '');
    expect(ticket).toContain('PASAR A MOSTRADOR 1');
    expect(ticket).toContain('M2 · Impreso');
    await clic('Cerrar turno');
    const ventana = screen.getByRole('dialog', { name: 'Cerrar turno Noche' });
    expect(ventana).not.toHaveTextContent('Sin contar');
    expect(ventana).toHaveTextContent('Al cerrar se imprime el reporte para pasar a Mostrador 1');
    await clic('Cerrar turno e imprimir');
    expect(
      await screen.findByText('Turno Noche cerrado: llevá el reporte impreso a Mostrador 1'),
    ).toBeInTheDocument();
    expect(descargar.mock.calls[0]?.[0]).toBe('respaldo-M2-2026-12-09-noche.json');
  });

  it('Mostrador 1 copia la caja de otra PC, la suma a lo esperado y la puede editar o quitar', async () => {
    const { base } = await conTurno((turnoId) => [pedidoDePrueba(turnoId, 1, pago('efectivo', 25200))]);
    const otras = screen.getByRole('region', { name: 'Cajas de otras PCs' });
    expect(within(otras).getByRole('listitem', { name: 'Caja de Mostrador 2' })).toHaveTextContent(
      'Falta cargar',
    );
    await clic('Cerrar turno');
    expect(screen.getByRole('dialog')).toHaveTextContent('Falta cargar la caja de: Mostrador 2, PC PeYa.');
    await clic('Volver');

    await clic('Cargar caja de Mostrador 2');
    const ventana = screen.getByRole('dialog', { name: 'Caja de Mostrador 2' });
    await userEvent.type(within(ventana).getByRole('textbox', { name: 'Monto Efectivo' }), '10000');
    await userEvent.type(within(ventana).getByRole('textbox', { name: 'Monto Clover' }), '5000');
    await userEvent.type(within(ventana).getByRole('textbox', { name: 'Monto Empleados' }), '2000');
    expect(within(ventana).getByLabelText('Total copiado')).toHaveTextContent('$ 15.000');
    await userEvent.click(within(ventana).getByRole('button', { name: 'Guardar' }));

    expect(within(otras).getByRole('listitem', { name: 'Caja de Mostrador 2' })).toHaveTextContent(
      'Esperado $ 15.000',
    );
    expect(screen.getByRole('columnheader', { name: 'Otras PCs' })).toBeInTheDocument();
    expect(fila('Efectivo')).toHaveTextContent('$ 25.200—$ 10.000$ 35.200');
    expect(fila('Clover')).toHaveTextContent('$ 5.000$ 5.000');
    expect(fila('Empleados')).toHaveTextContent('$ 2.000');
    await userEvent.type(screen.getByRole('textbox', { name: 'Contado Efectivo' }), '35200');
    expect(within(fila('Efectivo')).getByText('Cuadra')).toBeInTheDocument();
    await vi.waitFor(async () => {
      const turno = await turnoAbierto(base);
      expect(turno?.estado === 'abierto' && turno.borrador?.otras).toEqual([
        { puesto: 'M2', montos: { efectivo: 10000, clover: 5000, empleados: 2000 } },
      ]);
    });

    await clic('Editar caja de Mostrador 2');
    const monto = screen.getByRole('textbox', { name: 'Monto Efectivo' });
    expect(monto).toHaveValue('10.000');
    await userEvent.clear(monto);
    await userEvent.type(monto, '-500');
    expect(monto).toHaveValue('-500');
    await clic('Guardar');
    expect(fila('Efectivo')).toHaveTextContent('-$ 500$ 24.700');

    await clic('Quitar caja de Mostrador 2');
    await clic('No, volver');
    await clic('Quitar caja de Mostrador 2');
    await clic('Sí, quitar');
    expect(screen.queryByRole('columnheader', { name: 'Otras PCs' })).not.toBeInTheDocument();
    expect(within(otras).getByRole('listitem', { name: 'Caja de Mostrador 2' })).toHaveTextContent(
      'Falta cargar',
    );
  });

  it('la caja global cerrada imprime y guarda lo de las otras PCs', async () => {
    await conTurno((turnoId) => [pedidoDePrueba(turnoId, 1, pago('efectivo', 25200))]);
    await clic('Cargar caja de PC PeYa');
    await userEvent.type(screen.getByRole('textbox', { name: 'Monto Efectivo' }), '3000');
    await clic('Guardar');
    await clic('Cerrar turno');
    expect(screen.getByRole('dialog')).toHaveTextContent('Falta cargar la caja de: Mostrador 2.');
    await clic('Cerrar turno e imprimir');
    await screen.findByText('No hay un turno abierto');
    const ticket = texto(imprimir.mock.calls[0]?.[0] ?? '');
    expect(ticket).toContain('Incluye las cajas de PY');
    expect(ticket).toContain('PY');
    const respaldo = leerRespaldo(descargar.mock.calls[0]?.[1] ?? '');
    expect(respaldo.turno).toMatchObject({
      cierre: { otras: [{ puesto: 'PY', montos: { efectivo: 3000 } }] },
    });
  });
});
