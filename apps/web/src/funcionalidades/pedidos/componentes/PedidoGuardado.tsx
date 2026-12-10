import { faltaCobrar, totalPedido } from '@pirata/dominio';
import { Printer } from 'lucide-react';

import { formatoPesos } from '../../../lib/formato.js';
import { Boton } from '../../../ui/index.js';

import type { Pedido } from '@pirata/dominio';

/**
 * Pie del editor cuando el pedido ya está guardado: Confirmar se transforma en Cobrar
 * (o Cambiar cobro) e Imprimir pedido. Si se sale sin imprimir, el ticket se imprime solo.
 */
export function PedidoGuardado({
  pedido,
  alCobrar,
  alImprimir,
}: {
  pedido: Pedido;
  alCobrar: (pedido: Pedido) => void;
  alImprimir: (pedido: Pedido) => void;
}) {
  const aCobrar = faltaCobrar(pedido);
  return (
    <div className="grid grid-cols-2 gap-2 border-t border-borde px-4 py-3">
      <Boton
        variante={aCobrar ? 'principal' : 'normal'}
        tamano="grande"
        onClick={() => {
          alCobrar(pedido);
        }}
      >
        {aCobrar ? `Cobrar · ${formatoPesos(totalPedido(pedido))}` : 'Cambiar cobro'}
      </Boton>
      <Boton
        variante="oscuro"
        tamano="grande"
        onClick={() => {
          alImprimir(pedido);
        }}
      >
        <Printer size={18} aria-hidden />
        {pedido.impresoEn === undefined ? 'Imprimir pedido' : 'Reimprimir'}
      </Boton>
    </div>
  );
}
