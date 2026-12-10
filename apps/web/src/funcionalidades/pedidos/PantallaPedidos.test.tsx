import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  guardarPedido,
  guardarPuesto,
  guardarTurno,
  pedidosDelTurno,
  turnoAbierto,
  ProveedorBase,
  ProveedorPrecios,
  ProveedorPuesto,
  ProveedorTurno,
} from '../../datos/index.js';
import { impresora } from '../../lib/impresion.js';
import { baseDePrueba, pedidoDePrueba, turnoDePrueba } from '../../pruebas/ejemplos.js';
import { traerPreciosFalso } from '../../pruebas/precios-falsos.js';
import { ProveedorAvisos } from '../../ui/index.js';

import { PantallaPedidos } from './index.js';

import type { BasePirata } from '../../datos/index.js';
import type { EntradaPedido, Pedido } from '@pirata/dominio';

/** La comandera de prueba: guarda lo que se mandó a imprimir. */
const imprimir = vi.fn<(html: string) => void>();
beforeEach(() => {
  imprimir.mockReset();
  vi.spyOn(impresora, 'imprimir').mockImplementation(imprimir);
});
/** Texto de cada ticket impreso, sin etiquetas. */
const impresos = () =>
  imprimir.mock.calls.map(([html]) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '));

/** La pantalla con todo lo que la rodea en la app: base, precios, puesto M1, turno y avisos. */
function Pantalla({ base }: { base: BasePirata }) {
  return (
    <ProveedorBase base={base}>
      <ProveedorPrecios>
        <ProveedorPuesto>
          <ProveedorTurno>
            <ProveedorAvisos>
              <PantallaPedidos />
            </ProveedorAvisos>
          </ProveedorTurno>
        </ProveedorPuesto>
      </ProveedorPrecios>
    </ProveedorBase>
  );
}

async function abrirEditor(base = baseDePrueba()) {
  await guardarPuesto(base, 'M1');
  render(<Pantalla base={base} />);
  const nuevo = screen.getByRole('button', { name: 'Nuevo pedido' });
  await vi.waitFor(() => {
    expect(nuevo).toBeEnabled();
  });
  await userEvent.click(nuevo);
  return base;
}

const clic = (nombre: string) => userEvent.click(screen.getByRole('button', { name: nombre }));
const pestana = (nombre: string) => userEvent.click(screen.getByRole('tab', { name: nombre }));
const lineas = () =>
  within(screen.getByRole('list', { name: 'Productos del pedido' }))
    .getAllByRole('listitem')
    .map((linea) => linea.textContent);
const subtotal = () => screen.getByLabelText('Subtotal').textContent;

/** Toca "Cobrar" en la ventana de cobro cuando ya está habilitado (en una PC lenta tarda un instante). */
async function cobrarEnVentana() {
  const boton = within(screen.getByRole('dialog')).getByRole('button', { name: 'Cobrar' });
  await vi.waitFor(() => {
    expect(boton).toBeEnabled();
  });
  await userEvent.click(boton);
}

describe('Pedidos · cargar un pedido', () => {
  it('sin precios no deja empezar un pedido', () => {
    vi.stubGlobal('fetch', traerPreciosFalso(null));
    render(<Pantalla base={baseDePrueba()} />);
    expect(screen.getByRole('button', { name: 'Nuevo pedido' })).toBeDisabled();
  });

  it('arranca vacío y Cancelar vuelve a la pantalla de pedidos', async () => {
    await abrirEditor();
    expect(screen.getByText('Todavía no hay productos.')).toBeInTheDocument();
    expect(subtotal()).toBe('$ 0');
    await clic('Cancelar');
    expect(screen.getByText('Todavía no hay pedidos en este turno')).toBeInTheDocument();
  });

  it('pizzas entera y media; lo mismo dos veces suma cantidad', async () => {
    await abrirEditor();
    expect(screen.getByRole('tab', { name: 'Pizzas' })).toHaveAttribute('aria-selected', 'true');
    await clic('Entera Muzzarella');
    await clic('Media Fugazza');
    await clic('Entera Muzzarella');
    expect(lineas()).toEqual([
      expect.stringContaining('2Muzzarella') as unknown,
      expect.stringContaining('1Media Fugazza') as unknown,
    ]);
    expect(subtotal()).toBe('$ 65.000');
    expect(screen.queryByText(/pizza|entera/i, { selector: 'li *' })).not.toBeInTheDocument();
  });

  it('adicionales: se suman a la pizza y se quitan', async () => {
    await abrirEditor();
    await clic('Entera Muzzarella');
    await clic('+ Adicional');
    await clic('Adic. Panceta $ 5.600');
    expect(screen.queryByRole('group', { name: 'Adicionales' })).not.toBeInTheDocument();
    expect(lineas()[0]).toContain('+ Adic. Panceta $ 5.600');
    expect(subtotal()).toBe('$ 30.800');
    await clic('Quitar Adic. Panceta');
    expect(subtotal()).toBe('$ 25.200');
  });

  it('notas: el "Adicional" a secas pide de qué; cualquier renglón puede llevar nota', async () => {
    const base = await abrirEditor();
    await userEvent.type(screen.getByRole('textbox', { name: 'Nombre' }), 'Ana');
    await clic('Entera Muzzarella');
    await clic('+ Adicional');
    await clic('Adicional $ 4.600');
    await userEvent.type(screen.getByRole('textbox', { name: 'Nota para Muzzarella' }), 'jamón{Enter}');
    expect(screen.getByRole('button', { name: 'Cambiar nota de Muzzarella' })).toHaveTextContent('jamón');
    await clic('Media Fugazza');
    await clic('Nota para Media Fugazza');
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Nota para Media Fugazza' }),
      'sin aceitunas{Enter}',
    );
    await clic('Cambiar nota de Muzzarella');
    await userEvent.clear(screen.getByRole('textbox', { name: 'Nota para Muzzarella' }));
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Nota para Muzzarella' }),
      'jamón y morrón{Enter}',
    );
    await clic('Confirmar pedido · $ 44.400');
    await clic('Noche');
    await screen.findByText('Pedido M1-001 guardado');
    const turno = await turnoAbierto(base);
    const [pedido] = await pedidosDelTurno(base, turno?.id ?? '');
    expect(pedido?.items.map((item) => item.nota)).toEqual(['jamón y morrón', 'sin aceitunas']);
  });

  it('la lista de adicionales se cierra al tocar afuera o con Esc', async () => {
    await abrirEditor();
    await clic('Entera Muzzarella');
    await clic('+ Adicional');
    await userEvent.click(screen.getByRole('heading', { name: 'Nuevo pedido' }));
    expect(screen.queryByRole('group', { name: 'Adicionales' })).not.toBeInTheDocument();
    await clic('+ Adicional');
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('group', { name: 'Adicionales' })).not.toBeInTheDocument();
  });

  it('empanadas juntas, con subtítulo y precio, sin el "Emp."', async () => {
    await abrirEditor();
    await pestana('Empanadas');
    expect(screen.getByRole('heading', { name: 'Clásicas $ 3.100 c/u' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Especiales $ 3.500 c/u' })).toBeInTheDocument();
    expect(screen.queryByText(/^Emp\./)).not.toBeInTheDocument();
    await clic('Agregar Emp. Carne');
    expect(screen.queryByRole('button', { name: '+ Adicional' })).not.toBeInTheDocument();
    expect(subtotal()).toBe('$ 3.100');
  });

  it('postres con gusto en un clic', async () => {
    await abrirEditor();
    await pestana('Postres');
    await clic('Helado Rocklets');
    expect(lineas()[0]).toContain('Helado Rocklets');
    expect(subtotal()).toBe('$ 10.000');
  });

  it('cambia cantidades y quita renglones', async () => {
    await abrirEditor();
    await clic('Media Muzzarella');
    await clic('Uno más de Media Muzzarella');
    expect(subtotal()).toBe('$ 26.400');
    await clic('Uno menos de Media Muzzarella');
    await clic('Uno menos de Media Muzzarella');
    expect(screen.getByText('Todavía no hay productos.')).toBeInTheDocument();
    await clic('Media Muzzarella');
    await clic('Quitar Media Muzzarella');
    expect(subtotal()).toBe('$ 0');
  });
});

describe('Pedidos · buscador', () => {
  const buscar = async (texto: string) => {
    const caja = screen.getByRole('searchbox', { name: 'Buscar producto' });
    await userEvent.clear(caja);
    await userEvent.type(caja, texto);
    return caja;
  };
  const resultados = () =>
    within(screen.getByRole('region', { name: 'Resultados de la búsqueda' })).queryAllByRole('button', {
      name: /^Agregar|^Entera|^Media|Helado/,
    });

  it('por número: Enter agrega la entera, o la media con m, y limpia el buscador', async () => {
    await abrirEditor();
    const caja = await buscar('14');
    expect(
      within(screen.getByRole('region', { name: 'Resultados de la búsqueda' })).getByRole('button', {
        name: 'Entera Huevo y Cebolla',
      }),
    ).toBeInTheDocument();
    await userEvent.keyboard('{Enter}');
    expect(caja).toHaveValue('');
    expect(screen.queryByRole('region', { name: 'Resultados de la búsqueda' })).not.toBeInTheDocument();
    await buscar('14m');
    await userEvent.keyboard('{Enter}');
    expect(lineas()).toEqual([
      expect.stringContaining('1Huevo y Cebolla') as unknown,
      expect.stringContaining('1Media Huevo y Cebolla') as unknown,
    ]);
  });

  it('por palabras, sin tildes: trae varios y se elige con clic', async () => {
    await abrirEditor();
    await buscar('carne');
    expect(resultados().length).toBeGreaterThan(2);
    await clic('Agregar Emp. Carne Picante');
    expect(lineas()[0]).toContain('Emp. Carne Picante');
    expect(screen.getByRole('searchbox', { name: 'Buscar producto' })).toHaveValue('');
  });

  it('los productos con gusto no se agregan con Enter: se elige el gusto', async () => {
    await abrirEditor();
    await buscar('helado');
    await userEvent.keyboard('{Enter}');
    expect(screen.getByText('Todavía no hay productos.')).toBeInTheDocument();
    await clic('Helado Rocklets');
    expect(lineas()[0]).toContain('Helado Rocklets');
  });

  it('sin resultados lo dice, y Enter no hace nada', async () => {
    await abrirEditor();
    await buscar('xyz');
    expect(screen.getByText('Sin resultados para “xyz”.')).toBeInTheDocument();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByText('Todavía no hay productos.')).toBeInTheDocument();
  });

  it('Esc y tocar afuera cierran los resultados', async () => {
    await abrirEditor();
    await buscar('muzza');
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('region', { name: 'Resultados de la búsqueda' })).not.toBeInTheDocument();
    await buscar('muzza');
    await userEvent.click(screen.getByRole('heading', { name: 'Nuevo pedido' }));
    expect(screen.queryByRole('region', { name: 'Resultados de la búsqueda' })).not.toBeInTheDocument();
  });
});

describe('Pedidos · datos del cliente', () => {
  const campo = (nombre: string) => screen.getByRole('textbox', { name: nombre });
  const tipo = (nombre: string) => screen.getByRole('radio', { name: nombre });

  it('arranca en mostrador con el nombre listo para escribir', async () => {
    await abrirEditor();
    expect(tipo('Mostrador')).toBeChecked();
    expect(campo('Nombre')).toHaveFocus();
    expect(campo('Nombre')).toBeRequired();
    expect(screen.queryByRole('textbox', { name: /Dirección/ })).not.toBeInTheDocument();
  });

  it('delivery pide dirección y teléfono, y tiene Posnet', async () => {
    await abrirEditor();
    await userEvent.click(tipo('Delivery'));
    expect(tipo('Delivery')).toBeChecked();
    expect(campo('Dirección')).toHaveFocus();
    expect(campo('Teléfono')).toBeRequired();
    expect(screen.getByRole('checkbox', { name: 'Posnet' })).not.toBeChecked();
  });

  it('mostrador completo con productos: queda en una línea con el horario, y "Datos" lo abre', async () => {
    await abrirEditor();
    await userEvent.type(campo('Nombre'), 'Juli');
    await userEvent.type(campo('Comentario'), 'para las 21.30');
    await clic('Entera Muzzarella');
    const resumen = screen.getByRole('group', { name: 'Datos del cliente' });
    expect(resumen).toHaveTextContent('Juli');
    expect(resumen).toHaveTextContent('para las 21.30');
    expect(resumen).toHaveTextContent('21:30');
    await clic('Datos');
    expect(campo('Nombre')).toHaveValue('Juli');
    await clic('Listo');
    expect(screen.getByRole('group', { name: 'Datos del cliente' })).toBeInTheDocument();
  });

  it('delivery completo con Posnet: dirección arriba y teléfono abajo', async () => {
    await abrirEditor();
    await userEvent.click(tipo('Delivery'));
    await userEvent.type(campo('Dirección'), 'Lamadrid 360');
    await userEvent.type(campo('Teléfono'), '291 000 0000');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Posnet' }));
    await clic('Entera Muzzarella');
    const resumen = screen.getByRole('group', { name: 'Datos del cliente' });
    expect(resumen).toHaveTextContent('Lamadrid 360');
    expect(resumen).toHaveTextContent('291 000 0000');
    expect(resumen).toHaveTextContent('POSNET');
  });

  it('con datos incompletos no se achica; al pasar a mostrador se olvida el Posnet', async () => {
    await abrirEditor();
    await userEvent.click(tipo('Delivery'));
    await userEvent.type(campo('Dirección'), 'Lamadrid 360');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Posnet' }));
    await clic('Entera Muzzarella');
    expect(screen.queryByRole('group', { name: 'Datos del cliente' })).not.toBeInTheDocument();
    await userEvent.click(tipo('Mostrador'));
    await userEvent.type(campo('Nombre'), 'Juli');
    expect(screen.getByRole('group', { name: 'Datos del cliente' })).not.toHaveTextContent('POSNET');
  });
});

describe('Pedidos · totales', () => {
  const LUNES = new Date('2026-12-07T15:00:00-03:00');
  const JUEVES = new Date('2026-12-10T15:00:00-03:00');
  const monto = (nombre: string) => screen.getByLabelText(nombre).textContent;
  const enDia = (fecha: Date) => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(fecha);
  };
  afterEach(() => {
    vi.useRealTimers();
  });

  it('lunes: el 25 % en pizzas se pone solo y se puede quitar', async () => {
    enDia(LUNES);
    await abrirEditor();
    expect(monto('Monto del descuento')).toBe('—');
    await clic('Entera Muzzarella');
    expect(screen.getByRole('button', { name: 'Lunes y martes · pizzas 25 %' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    expect(monto('Monto del descuento')).toBe('− $ 6.300');
    expect(monto('Total')).toBe('$ 18.900');
    await clic('Sin descuento');
    expect(monto('Total')).toBe('$ 25.200');
    expect(screen.getByRole('button', { name: 'Sin descuento' })).toHaveAttribute('aria-pressed', 'true');
  });

  it('jueves: no hay automático; Empleados se elige a mano', async () => {
    enDia(JUEVES);
    await abrirEditor();
    await clic('Entera Muzzarella');
    expect(monto('Total')).toBe('$ 25.200');
    const configurados = within(screen.getByRole('group', { name: 'Descuentos configurados' }));
    expect(configurados.queryByRole('button', { name: /Lunes/ })).not.toBeInTheDocument();
    await userEvent.click(configurados.getByRole('button', { name: 'Empleados 25 %' }));
    expect(monto('Total')).toBe('$ 18.900');
  });

  it('a mano en % o en $, nunca más que lo cargado', async () => {
    enDia(JUEVES);
    await abrirEditor();
    await clic('Entera Muzzarella');
    await clic('Descuento en porcentaje');
    await userEvent.type(screen.getByRole('textbox', { name: 'Porcentaje de descuento' }), '10');
    expect(monto('Total')).toBe('$ 22.680');
    await clic('Descuento en pesos');
    await userEvent.type(screen.getByRole('textbox', { name: 'Pesos de descuento' }), '99999');
    expect(monto('Monto del descuento')).toBe('− $ 25.200');
    expect(monto('Total')).toBe('$ 0');
    await clic('Sin descuento');
    expect(monto('Total')).toBe('$ 25.200');
  });

  it('delivery suma el envío, que se puede quitar y volver a cobrar', async () => {
    enDia(JUEVES);
    await abrirEditor();
    await clic('Entera Muzzarella');
    expect(screen.queryByRole('button', { name: 'Quitar envío' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('radio', { name: 'Delivery' }));
    expect(monto('Total')).toBe('$ 26.800');
    await clic('Quitar envío');
    expect(screen.getByText('Sin cargo')).toBeInTheDocument();
    expect(monto('Total')).toBe('$ 25.200');
    await clic('Cobrar envío');
    expect(monto('Total')).toBe('$ 26.800');
  });
});

describe('Pedidos · confirmar', () => {
  const nombre = () => screen.getByRole('textbox', { name: 'Nombre' });

  it('sin productos ni nombre dice qué falta y no guarda nada', async () => {
    const base = await abrirEditor();
    await clic('Confirmar pedido · $ 0');
    expect(screen.getByRole('alert')).toHaveTextContent('Agregá al menos un producto');
    expect(screen.getByRole('alert')).toHaveTextContent('Falta el nombre del cliente');
    expect(await turnoAbierto(base)).toBeNull();
  });

  it('sin turno abierto pide abrirlo y guarda el primer pedido', async () => {
    const base = await abrirEditor();
    await userEvent.type(nombre(), 'Juli');
    await clic('Entera Muzzarella');
    await clic('Confirmar pedido · $ 25.200');
    expect(
      screen.getByRole('dialog', { name: 'No hay un turno abierto. ¿Qué turno abrís?' }),
    ).toBeInTheDocument();
    await clic('Noche');
    expect(await screen.findByText('Pedido M1-001 guardado')).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    // Se queda en el pedido: Confirmar pasa a ser Cobrar, y nada se imprime solo todavía.
    expect(await screen.findByRole('heading', { name: 'Pedido M1-001' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Cobrar · $ 25.200' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Imprimir pedido' })).toBeInTheDocument();
    expect(imprimir).not.toHaveBeenCalled();
    const turno = await turnoAbierto(base);
    expect(turno?.nombre).toBe('noche');
    const [pedido] = await pedidosDelTurno(base, turno?.id ?? '');
    expect(pedido).toMatchObject({ numero: 1, puesto: 'M1', tipo: 'mostrador', cliente: { nombre: 'Juli' } });
    // Al salir sin imprimir, el ticket sale solo, A COBRAR.
    await clic('Cerrar');
    expect(await screen.findByRole('cell', { name: 'M1-001' })).toBeInTheDocument();
    await vi.waitFor(() => {
      expect(imprimir).toHaveBeenCalledOnce();
    });
    expect(impresos()[0]).toContain('A COBRAR');
    expect(impresos()[0]).toContain('JULI');
    expect(impresos()[0]).not.toContain('MODIFICADO');
    await vi.waitFor(async () => {
      expect((await pedidosDelTurno(base, turno?.id ?? ''))[0]?.impresoEn).toBeDefined();
    });
  });

  it('con turno abierto sigue la numeración, sin preguntar', async () => {
    const base = baseDePrueba();
    const turno = turnoDePrueba();
    await guardarTurno(base, turno);
    await guardarPedido(base, pedidoDePrueba(turno.id, 1));
    await guardarPedido(base, pedidoDePrueba(turno.id, 2));
    await abrirEditor(base);
    await userEvent.type(nombre(), 'Leo');
    await clic('Media Fugazza');
    await clic('Confirmar pedido · $ 14.600');
    expect(await screen.findByText('Pedido M1-003 guardado')).toBeInTheDocument();
    expect(screen.queryByRole('dialog', { name: /turno/ })).not.toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    // Pagó al pedir: se cobra ahí mismo y el ticket sale PAGADO.
    await clic('Cobrar · $ 14.600');
    expect(screen.getByRole('dialog', { name: 'Cobrar M1-003 · $ 14.600' })).toBeInTheDocument();
    await clic('Transferencia MP');
    await cobrarEnVentana();
    expect(await screen.findByRole('button', { name: 'Cambiar cobro' })).toBeInTheDocument();
    await clic('Imprimir pedido');
    await vi.waitFor(() => {
      expect(imprimir).toHaveBeenCalledOnce();
    });
    expect(impresos()[0]).toContain('PAGADO');
    expect(await screen.findByRole('button', { name: 'Reimprimir' })).toBeInTheDocument();
    // Ya impreso: el siguiente pedido no vuelve a imprimirlo.
    await clic('Nuevo pedido');
    expect(screen.getByRole('heading', { name: 'Nuevo pedido' })).toBeInTheDocument();
    expect(imprimir).toHaveBeenCalledOnce();
  });

  it('delivery guarda dirección, teléfono, posnet, envío y descuento', async () => {
    const base = baseDePrueba();
    const turno = turnoDePrueba();
    await guardarTurno(base, turno);
    await abrirEditor(base);
    await userEvent.click(screen.getByRole('radio', { name: 'Delivery' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Dirección' }), 'Lamadrid 360');
    await userEvent.type(screen.getByRole('textbox', { name: 'Teléfono' }), '291 000 0000');
    await userEvent.click(screen.getByRole('checkbox', { name: 'Posnet' }));
    await clic('Entera Muzzarella');
    await clic('Descuento en pesos');
    await userEvent.type(screen.getByRole('textbox', { name: 'Pesos de descuento' }), '200');
    await clic('Confirmar pedido · $ 26.600');
    await screen.findByText('Pedido M1-001 guardado');
    const [pedido] = await pedidosDelTurno(base, turno.id);
    expect(pedido).toMatchObject({
      tipo: 'delivery',
      cliente: { direccion: 'Lamadrid 360', telefono: '291 000 0000' },
      posnet: true,
      envio: 1600,
      descuento: { tipo: 'monto', valor: 200 },
      estado: 'en_cocina',
      pagos: [],
    });
    await clic('Cerrar');
    await vi.waitFor(() => {
      expect(imprimir).toHaveBeenCalledOnce();
    });
    expect(impresos()[0]).toContain('LLEVAR POSNET');
  });

  it('si se cierra el cartel del turno no guarda y sigue cargando', async () => {
    const base = await abrirEditor();
    await userEvent.type(nombre(), 'Juli');
    await clic('Entera Muzzarella');
    await clic('Confirmar pedido · $ 25.200');
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(lineas()).toHaveLength(1);
    expect(await turnoAbierto(base)).toBeNull();
  });
});

const AHORA = new Date('2026-12-09T21:30:00-03:00');
/** Con la lista entera la fila se toca; con el detalle abierto, el botón de la lista angosta. */
const abrir = (numero: string) =>
  userEvent.click(
    screen.queryByRole('row', { name: `Abrir ${numero}` }) ??
      screen.getByRole('button', { name: `Abrir ${numero}` }),
  );
const hace = (minutos: number) => new Date(AHORA.getTime() - minutos * 60_000).toISOString();

/** Turno con pedidos ya guardados; la pantalla abre en la lista (sin el editor). */
async function conPedidos(crear: (turnoId: string) => Pedido[]) {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(AHORA);
  const base = baseDePrueba();
  const turno = turnoDePrueba();
  await guardarTurno(base, turno);
  for (const pedido of crear(turno.id)) await guardarPedido(base, pedido);
  await guardarPuesto(base, 'M1');
  render(<Pantalla base={base} />);
  await screen.findByRole('group', { name: 'Filtro' });
  return { base, turno };
}
describe('Pedidos · lista', () => {
  const filas = () => screen.getAllByRole('row', { name: /^Abrir / }).map((fila) => fila.textContent);
  afterEach(() => {
    vi.useRealTimers();
  });

  const delivery = (turnoId: string, numero: number, cambios: Partial<EntradaPedido> = {}) =>
    pedidoDePrueba(turnoId, numero, {
      tipo: 'delivery',
      cliente: { direccion: 'Lamadrid 360', telefono: '291 000 0000', comentario: 'para las 22' },
      envio: 1600,
      posnet: true,
      ...cambios,
    });

  it('pestañas con cantidad y demorados; del más nuevo al más viejo', async () => {
    await conPedidos((turnoId) => [
      pedidoDePrueba(turnoId, 1, { creadoEn: hace(45) }),
      pedidoDePrueba(turnoId, 2, { creadoEn: hace(25), cliente: { nombre: 'Leo' } }),
      pedidoDePrueba(turnoId, 3, { creadoEn: hace(5), cancelado: { en: hace(1) } }),
      delivery(turnoId, 4, { creadoEn: hace(10) }),
    ]);
    expect(screen.getByText('2 pedidos')).toBeInTheDocument();
    const mostrador = screen.getByRole('tab', { name: /Mostrador/ });
    expect(mostrador).toHaveAttribute('aria-selected', 'true');
    expect(mostrador).toHaveTextContent(/^Mostrador1$/);
    expect(within(mostrador).getByLabelText('1 demorados')).toBeInTheDocument();
    expect(filas().map((fila) => fila.slice(0, 6))).toEqual(['M1-002', 'M1-001', 'M1-003']);
    expect(
      within(screen.getByRole('region', { name: 'Cancelados' })).getByRole('row', { name: 'Abrir M1-003' }),
    ).toHaveTextContent('Cancelado');
    expect(filas()[2]).not.toContain('min');
    expect(filas()[0]).toContain('25 min');
    expect(filas()[1]).toContain('45 min');
    await pestana('Delivery');
    expect(filas()[0]).toContain('Lamadrid 360');
    expect(filas()[0]).toContain('291 000 0000');
    expect(filas()[0]).toContain('POSNET');
    expect(filas()[0]).toContain('22:00');
    expect(filas()[0]).toContain('$ 26.800');
  });

  it('pago: A COBRAR, el medio, o lo que falta', async () => {
    await conPedidos((turnoId) => [
      pedidoDePrueba(turnoId, 1),
      pedidoDePrueba(turnoId, 2, { pagos: [{ medioId: 'efectivo', monto: 25200 }] }),
      pedidoDePrueba(turnoId, 3, { pagos: [{ medioId: 'clover', monto: 20000 }] }),
    ]);
    expect(filas()[2]).toContain('A COBRAR');
    expect(filas()[1]).toContain('Efectivo');
    expect(filas()[0]).toContain('Falta $ 5.200');
  });

  it('el botón Cobrar de la fila abre el cobro; los cobrados no lo tienen', async () => {
    await conPedidos((turnoId) => [
      pedidoDePrueba(turnoId, 1, { pagos: [{ medioId: 'efectivo', monto: 25200 }] }),
      pedidoDePrueba(turnoId, 2),
    ]);
    expect(screen.queryByRole('button', { name: 'Cobrar M1-001' })).not.toBeInTheDocument();
    await clic('Cobrar M1-002');
    expect(screen.getByRole('dialog', { name: 'Cobrar M1-002 · $ 25.200' })).toBeInTheDocument();
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
  });

  it('subfiltros: sin entregar y sin pago', async () => {
    await conPedidos((turnoId) => [
      pedidoDePrueba(turnoId, 1, { pagos: [{ medioId: 'efectivo', monto: 25200 }] }),
      pedidoDePrueba(turnoId, 2, { estado: 'entregado', entregadoEn: hace(1) }),
    ]);
    await clic('Sin entregar');
    expect(filas().map((fila) => fila.slice(0, 6))).toEqual(['M1-001']);
    await clic('Sin pago');
    expect(filas().map((fila) => fila.slice(0, 6))).toEqual(['M1-002']);
    expect(screen.getByRole('region', { name: 'Entregados' })).toHaveTextContent('Entregados (1)');
    expect(screen.queryByText('No hay pedidos de mostrador con este filtro.')).not.toBeInTheDocument();
    await clic('Todos');
    expect(filas().map((fila) => fila.slice(0, 6))).toEqual(['M1-001', 'M1-002']);
    await pestana('Delivery');
    expect(screen.getByText('No hay pedidos de delivery todavía.')).toBeInTheDocument();
  });

  it('estado rápido: delivery pasa por en camino hasta entregado', async () => {
    const { base, turno } = await conPedidos((turnoId) => [delivery(turnoId, 1)]);
    await pestana('Delivery');
    for (const estado of ['Listo', 'En camino', 'Entregado']) {
      await userEvent.click(await screen.findByRole('button', { name: `Pasar M1-001 a ${estado}` }));
      await vi.waitFor(async () => {
        expect((await pedidosDelTurno(base, turno.id))[0]?.estado).toBe(
          estado.toLowerCase().replace(' ', '_'),
        );
      });
    }
    expect(await screen.findByText('Entregado')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Pasar M1-001/ })).not.toBeInTheDocument();
  });

  it('"Nuevo pedido" arranca del tipo de la pestaña y al confirmar vuelve a esa pestaña', async () => {
    await conPedidos((turnoId) => [pedidoDePrueba(turnoId, 1)]);
    await pestana('Delivery');
    await clic('Nuevo pedido');
    expect(screen.getByRole('radio', { name: 'Delivery' })).toBeChecked();
    await userEvent.click(screen.getByRole('radio', { name: 'Mostrador' }));
    await userEvent.type(screen.getByRole('textbox', { name: 'Nombre' }), 'Ana');
    await clic('Entera Muzzarella');
    await clic('Confirmar pedido · $ 25.200');
    await userEvent.click(await screen.findByRole('button', { name: 'Cerrar' }));
    expect(await screen.findByRole('cell', { name: 'M1-002' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: /Mostrador/ })).toHaveAttribute('aria-selected', 'true');
  });
});

describe('Pedidos · detalle', () => {
  const detalle = () => screen.getByRole('article');
  afterEach(() => {
    vi.useRealTimers();
  });

  it('tocar una fila abre el detalle; tocarla de nuevo o cerrar vuelve a la lista', async () => {
    await conPedidos((turnoId) => [
      pedidoDePrueba(turnoId, 1, {
        cliente: { nombre: 'Juli', comentario: 'para las 22' },
        items: [
          {
            uid: 'a',
            productoId: 'pizza-02-fugazza',
            nombre: 'Fugazza',
            categoriaId: 'pizzas',
            presentacion: 'Media',
            precioUnitario: 14600,
            cantidad: 2,
            adicionales: [{ productoId: 'adic-panceta', nombre: 'Adic. Panceta', precio: 5600 }],
            vaACocina: true,
          },
        ],
        descuento: { tipo: 'porcentaje', valor: 25, alcance: [], nombre: 'Empleados', reglaId: 'empleados' },
        creadoEn: hace(15),
      }),
      pedidoDePrueba(turnoId, 2, { creadoEn: hace(2) }),
    ]);
    await abrir('M1-001');
    expect(detalle()).toHaveAccessibleName('Pedido M1-001');
    expect(window.location.hash.startsWith('#/pedidos/')).toBe(true);
    const texto = detalle().textContent;
    expect(texto).toContain('Juli');
    expect(texto).toContain('para las 22');
    expect(texto).toContain('2×Media Fugazza+ Adic. Panceta ($ 5.600)$ 40.400');
    expect(texto).toContain('Descuento Empleados 25 %− $ 10.100');
    expect(texto).toContain('Total$ 30.300');
    expect(texto).toContain('15 min');
    expect(within(detalle()).getByText('A COBRAR')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Abrir M1-001' })).toHaveAttribute('aria-pressed', 'true');
    await abrir('M1-002');
    expect(detalle()).toHaveAccessibleName('Pedido M1-002');
    await abrir('M1-002');
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
    await abrir('M1-001');
    await clic('Cerrar detalle');
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
    expect(window.location.hash).toBe('#/pedidos');
  });

  it('delivery cobrado: medios, paga con y vuelto; historial plegado', async () => {
    await conPedidos((turnoId) => [
      pedidoDePrueba(turnoId, 1, {
        tipo: 'delivery',
        cliente: { direccion: 'Lamadrid 360', telefono: '291 000 0000' },
        envio: 1600,
        posnet: true,
        pagos: [{ medioId: 'efectivo', monto: 26800 }],
        pagaCon: 30000,
        historial: [
          { en: hace(20), texto: 'Tomado' },
          { en: hace(19), texto: 'Cobrado' },
        ],
      }),
    ]);
    await pestana('Delivery');
    await abrir('M1-001');
    const texto = detalle().textContent;
    expect(texto).toContain('Lamadrid 360');
    expect(texto).toContain('Llevar posnet');
    expect(texto).toContain('Envío$ 1.600');
    expect(texto).toContain('Efectivo$ 26.800');
    expect(texto).toContain('Paga con$ 30.000');
    expect(texto).toContain('Vuelto$ 3.200');
    const historial = within(detalle()).getByText('Historial (2)');
    expect(within(detalle()).getByText('Cobrado')).not.toBeVisible();
    await userEvent.click(historial);
    expect(within(detalle()).getByText('Cobrado')).toBeVisible();
    expect(within(detalle()).getByRole('button', { name: 'Cambiar cobro' })).toBeInTheDocument();
  });

  it('desde el detalle se cobra y se avanza el estado', async () => {
    const { base, turno } = await conPedidos((turnoId) => [pedidoDePrueba(turnoId, 1)]);
    await abrir('M1-001');
    await userEvent.click(within(detalle()).getByRole('button', { name: 'Cobrar' }));
    await clic('Transferencia MP');
    await cobrarEnVentana();
    expect(await within(detalle()).findByText('Transferencia MP')).toBeInTheDocument();
    await clic('Marcar como listo →');
    await vi.waitFor(async () => {
      expect((await pedidosDelTurno(base, turno.id))[0]?.estado).toBe('listo');
    });
  });

  it('un cancelado muestra el motivo y no deja cobrar ni avanzar', async () => {
    await conPedidos((turnoId) => [
      pedidoDePrueba(turnoId, 1, { cancelado: { en: hace(1), motivo: 'Se arrepintió' } }),
    ]);
    await abrir('M1-001');
    expect(within(detalle()).getByRole('alert')).toHaveTextContent(
      'Cancelado: Se arrepintió. No suma en la caja.',
    );
    expect(within(detalle()).queryByRole('button', { name: 'Cobrar' })).not.toBeInTheDocument();
    expect(within(detalle()).queryByRole('button', { name: /Marcar como/ })).not.toBeInTheDocument();
  });

  it('Enter sobre una fila también la abre, y el estado rápido no la abre', async () => {
    await conPedidos((turnoId) => [pedidoDePrueba(turnoId, 1)]);
    await clic('Pasar M1-001 a Listo');
    expect(screen.queryByRole('article')).not.toBeInTheDocument();
    screen.getByRole('row', { name: 'Abrir M1-001' }).focus();
    await userEvent.keyboard('{Enter}');
    expect(detalle()).toHaveAccessibleName('Pedido M1-001');
  });
});

describe('Pedidos · editar', () => {
  const detalle = () => screen.getByRole('article');
  afterEach(() => {
    vi.useRealTimers();
  });

  it('el lápiz abre el pedido cargado; guardar suma lo nuevo con el mismo número', async () => {
    const { base, turno } = await conPedidos((turnoId) => [
      pedidoDePrueba(turnoId, 1, { cliente: { nombre: 'Juli', comentario: 'sin sal' } }),
    ]);
    await abrir('M1-001');
    await clic('Editar M1-001');
    expect(screen.getByRole('heading', { name: 'Editar M1-001' })).toBeInTheDocument();
    expect(
      within(screen.getByRole('list', { name: 'Productos del pedido' })).getByText('Muzzarella'),
    ).toBeInTheDocument();
    await clic('Datos');
    expect(screen.getByRole('textbox', { name: 'Nombre' })).toHaveValue('Juli');
    await clic('Media Fugazza');
    await clic('Guardar cambios · $ 39.800');
    expect(await screen.findByRole('heading', { name: 'Pedido M1-001' })).toBeInTheDocument();
    const [guardado] = await pedidosDelTurno(base, turno.id);
    expect(guardado?.numero).toBe(1);
    expect(guardado?.historial.at(-1)?.texto).toBe('Modificado: +1 Media Fugazza');
    // Un cambio más vuelve a mostrar Guardar cambios.
    await clic('Media Fugazza');
    expect(screen.getByRole('button', { name: 'Guardar cambios · $ 54.400' })).toBeInTheDocument();
    await clic('Cancelar');
    expect(within(await screen.findByRole('article')).getByText('Modificado')).toBeInTheDocument();
    expect(within(detalle()).getAllByText('$ 39.800').length).toBeGreaterThan(0);
  });

  it('si estaba cobrado y cambió el total, queda lo que falta y se cobra con el botón', async () => {
    await conPedidos((turnoId) => [
      pedidoDePrueba(turnoId, 1, { pagos: [{ medioId: 'efectivo', monto: 25200 }] }),
    ]);
    await abrir('M1-001');
    await clic('Editar M1-001');
    await clic('Media Fugazza');
    await clic('Guardar cambios · $ 39.800');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await userEvent.click(await screen.findByRole('button', { name: 'Cobrar · $ 39.800' }));
    expect(screen.getByRole('dialog', { name: /Cobrar M1-001/ })).toBeInTheDocument();
    await clic('Cobrar después');
    await userEvent.click(await screen.findByRole('button', { name: 'Cerrar' }));
    await vi.waitFor(
      () => {
        expect(imprimir).toHaveBeenCalledOnce();
      },
      { timeout: 5000 },
    );
  });

  it('sin cambios no guarda nada; desde el detalle también se edita', async () => {
    const { base, turno } = await conPedidos((turnoId) => [pedidoDePrueba(turnoId, 1)]);
    await userEvent.click(screen.getByRole('row', { name: 'Abrir M1-001' }));
    await userEvent.click(within(detalle()).getByRole('button', { name: 'Editar M1-001' }));
    expect(screen.getByRole('heading', { name: 'Editar M1-001' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Guardar cambios/ })).not.toBeInTheDocument();
    await clic('Cerrar');
    expect((await pedidosDelTurno(base, turno.id))[0]?.historial).toEqual([]);
    expect(imprimir).not.toHaveBeenCalled();
  });

  it('impreso y después editado: al salir se reimprime marcado MODIFICADO', async () => {
    await conPedidos((turnoId) => [pedidoDePrueba(turnoId, 1, { impresoEn: hace(5) })]);
    await abrir('M1-001');
    await clic('Editar M1-001');
    await clic('Media Fugazza');
    await clic('Guardar cambios · $ 39.800');
    await userEvent.click(await screen.findByRole('button', { name: 'Reimprimir' }));
    await vi.waitFor(() => {
      expect(imprimir).toHaveBeenCalledOnce();
    });
    expect(impresos()[0]).toContain('MODIFICADO');
    await clic('Cerrar');
    expect(imprimir).toHaveBeenCalledOnce();
  });

  it('Reimprimir desde el detalle', async () => {
    await conPedidos((turnoId) => [pedidoDePrueba(turnoId, 1)]);
    await abrir('M1-001');
    await userEvent.click(within(detalle()).getByRole('button', { name: 'Reimprimir M1-001' }));
    await vi.waitFor(() => {
      expect(imprimir).toHaveBeenCalledOnce();
    });
    expect(await screen.findByText('Ticket M1-001 impreso')).toBeInTheDocument();
    await userEvent.click(within(detalle()).getByText(/Historial/));
    expect(within(detalle()).getByText('Ticket impreso')).toBeInTheDocument();
  });

  it('si la impresión falla, avisa', async () => {
    imprimir.mockImplementation(() => {
      throw new Error('sin impresora');
    });
    await conPedidos((turnoId) => [pedidoDePrueba(turnoId, 1)]);
    await abrir('M1-001');
    await userEvent.click(within(detalle()).getByRole('button', { name: 'Reimprimir M1-001' }));
    expect(
      await screen.findByText('No se pudo imprimir el ticket. Probá con Reimprimir.'),
    ).toBeInTheDocument();
  });

  it('un cancelado no tiene lápiz', async () => {
    await conPedidos((turnoId) => [pedidoDePrueba(turnoId, 1, { cancelado: { en: hace(1) } })]);
    await abrir('M1-001');
    expect(screen.queryByRole('button', { name: 'Editar M1-001' })).not.toBeInTheDocument();
  });
});

describe('Pedidos · cancelar', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('el tacho pregunta; "No, volver" no cambia nada', async () => {
    const { base, turno } = await conPedidos((turnoId) => [pedidoDePrueba(turnoId, 1)]);
    expect(screen.queryByRole('button', { name: 'Cancelar M1-001' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Editar M1-001' })).not.toBeInTheDocument();
    await abrir('M1-001');
    await clic('Cancelar M1-001');
    expect(screen.getByRole('dialog', { name: '¿Desea cancelar el pedido M1-001?' })).toBeInTheDocument();
    await clic('No, volver');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect((await pedidosDelTurno(base, turno.id))[0]?.cancelado).toBeUndefined();
  });

  it('cancelar con motivo: queda tachado, deja de contar y no se edita', async () => {
    const { base, turno } = await conPedidos((turnoId) => [
      pedidoDePrueba(turnoId, 1, { creadoEn: hace(50) }),
      pedidoDePrueba(turnoId, 2),
    ]);
    expect(screen.getByText('2 pedidos')).toBeInTheDocument();
    expect(screen.getByLabelText('1 demorados')).toBeInTheDocument();
    await abrir('M1-001');
    await clic('Cancelar M1-001');
    await userEvent.type(screen.getByRole('textbox', { name: 'Motivo (opcional)' }), 'Se arrepintió');
    await clic('Sí, cancelar pedido');
    await vi.waitFor(async () => {
      expect((await pedidosDelTurno(base, turno.id)).find((p) => p.numero === 1)?.cancelado?.motivo).toBe(
        'Se arrepintió',
      );
    });
    expect(await screen.findByText('1 pedido')).toBeInTheDocument();
    expect(screen.queryByLabelText('1 demorados')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Editar M1-001' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Cancelar M1-001' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Abrir M1-001' })).toHaveTextContent('Cancelado');
  });

  it('desde el detalle; si estaba cobrado avisa cuánto hay que devolver', async () => {
    await conPedidos((turnoId) => [
      pedidoDePrueba(turnoId, 1, { pagos: [{ medioId: 'efectivo', monto: 25200 }] }),
    ]);
    await userEvent.click(screen.getByRole('row', { name: 'Abrir M1-001' }));
    await clic('Cancelar M1-001');
    expect(screen.getByRole('dialog')).toHaveTextContent('Ya se cobraron $ 25.200: hay que devolverlos.');
    await clic('Sí, cancelar pedido');
    const detalle = await screen.findByRole('article');
    expect(await within(detalle).findByText('Cancelado. No suma en la caja.')).toBeInTheDocument();
    expect(within(detalle).queryByRole('button', { name: 'Editar M1-001' })).not.toBeInTheDocument();
  });
});
