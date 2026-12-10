import { describe, expect, it } from 'vitest';

import { items, medios, pedidoDelivery, pedidoMostrador } from './pruebas/ejemplos.js';
import { textoPlano } from './pruebas/texto-plano.js';
import { armarTicketCliente } from './ticket-cliente.js';

const datos = { medios, local: 'Lamadrid 360 · Bahía Blanca', puesto: 'Mostrador 1' };

describe('armarTicketCliente', () => {
  it('mostrador cobrado con descuento: bebidas resaltadas y precio por renglón', () => {
    const pedido = pedidoMostrador({
      descuento: { tipo: 'porcentaje', valor: 25, alcance: ['pizzas'], nombre: 'Lunes', reglaId: 'lunes' },
      pagos: [{ medioId: 'transferencia-mp', monto: 49300 }],
    });
    const ticket = textoPlano(armarTicketCliente(pedido, datos));
    expect(ticket).toMatchSnapshot();
    expect(ticket).not.toMatch(/PIZZA|ENTERA/);
  });

  it('delivery a cobrar: dirección y teléfono grandes, vuelto invertido y LLEVAR POSNET al pie', () => {
    const pedido = pedidoDelivery({ posnet: true, pagaCon: 40000 });
    expect(textoPlano(armarTicketCliente(pedido, datos))).toMatchSnapshot();
  });

  it('el vuelto se calcula sobre lo pagado en efectivo cuando el pago es combinado', () => {
    const pedido = pedidoDelivery({
      pagaCon: 20000,
      pagos: [
        { medioId: 'efectivo', monto: 15000 },
        { medioId: 'clover', monto: 18500 },
      ],
    });
    expect(textoPlano(armarTicketCliente(pedido, datos))).toMatch(/VUELTO\s+\$5\.000/);
  });

  it('si lo que paga no alcanza no imprime vuelto', () => {
    const ticket = textoPlano(armarTicketCliente(pedidoDelivery({ pagaCon: 1000 }), datos));
    expect(ticket).toContain('PAGA CON');
    expect(ticket).not.toContain('VUELTO');
  });

  it('el regalo de la promo dice PROMO $0 y un descuento fijo no lleva porcentaje', () => {
    const pedido = pedidoMostrador({
      items: [items.muzzaConPanceta, items.regaloMuzza],
      descuento: { tipo: 'monto', valor: 1000, alcance: [], nombre: 'Manual' },
      cliente: { nombre: 'Juli' },
    });
    const ticket = textoPlano(armarTicketCliente(pedido, datos));
    expect(ticket).toContain('PROMO $0');
    expect(ticket).toMatch(/Desc\. Manual\s+-\$1\.000/);
    expect(ticket).not.toContain('Obs:');
  });

  it('delivery sin comentario y con envío quitado', () => {
    const pedido = pedidoDelivery({
      envio: 0,
      cliente: { direccion: 'Calle Prueba 123', telefono: '291 000-0000' },
    });
    const ticket = textoPlano(armarTicketCliente(pedido, datos));
    expect(ticket).not.toMatch(/OBS|Envío/);
  });

  it('si un medio ya no existe muestra su id', () => {
    const pedido = pedidoMostrador({ pagos: [{ medioId: 'posnet-viejo', monto: 64400 }] });
    expect(textoPlano(armarTicketCliente(pedido, datos))).toContain('posnet-viejo');
  });
});

describe('lo que va a cocina en el mismo ticket', () => {
  it('mostrador: nombre en triple y PARA LAS al pie', () => {
    const ticket = textoPlano(armarTicketCliente(pedidoMostrador(), datos));
    expect(ticket).toMatch(/triple\s+\|\s+JULI\s+\|/);
    expect(ticket).toMatch(/triple I\s+\| PARA LAS 21:30 \|/);
  });

  it('delivery: sin nombre al pie y sin horario si no hay', () => {
    const ticket = textoPlano(armarTicketCliente(pedidoDelivery(), datos));
    expect(ticket).not.toContain('triple');
  });

  it('la nota del producto sale debajo, en grande', () => {
    const ticket = textoPlano(
      armarTicketCliente(
        pedidoMostrador({ items: [{ ...items.muzzaConPanceta, nota: 'adicional jamón' }] }),
        datos,
      ),
    );
    expect(ticket.indexOf('* ADICIONAL JAMÓN')).toBeGreaterThan(ticket.indexOf('+ ADIC. PANCETA'));
    expect(ticket.indexOf('+ ADIC. PANCETA')).toBeGreaterThan(-1);
  });

  it('al editar sale marcado MODIFICADO arriba', () => {
    const ticket = textoPlano(armarTicketCliente(pedidoMostrador(), { ...datos, modificado: true }));
    expect(ticket.split('\n')[0]).toContain('MODIFICADO');
  });
});

describe('estado del pago en el ticket', () => {
  it('cobrado completo dice PAGADO', () => {
    const ticket = textoPlano(
      armarTicketCliente(pedidoMostrador({ pagos: [{ medioId: 'efectivo', monto: 63900 }] }), datos),
    );
    expect(ticket).toMatch(/doble {2}I\s+\|\s+PAGADO\s+\|/);
    expect(ticket).not.toContain('A COBRAR');
  });

  it('pagado de más también dice PAGADO', () => {
    const pedido = pedidoMostrador({ pagos: [{ medioId: 'efectivo', monto: 70000 }] });
    expect(textoPlano(armarTicketCliente(pedido, datos))).toContain('PAGADO');
  });

  it('pago incompleto dice cuánto falta', () => {
    const pedido = pedidoMostrador({ pagos: [{ medioId: 'efectivo', monto: 60000 }] });
    const ticket = textoPlano(armarTicketCliente(pedido, datos));
    expect(ticket).toMatch(/FALTA COBRAR\s+\$3\.900/);
    expect(ticket).not.toContain('PAGADO');
  });

  it('sin pago dice A COBRAR', () => {
    expect(textoPlano(armarTicketCliente(pedidoMostrador(), datos))).toContain('A COBRAR');
  });
});
