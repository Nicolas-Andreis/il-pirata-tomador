import { NOMBRE_VISIBLE_TURNO, NOMBRES_TURNO, turnoSugerido } from '@pirata/dominio';
import { CircleAlert } from 'lucide-react';
import { useState } from 'react';

import { formatoPesos } from '../../../lib/formato.js';
import { Boton, Modal } from '../../../ui/index.js';

import type { ConfirmacionPedido } from '../hooks/useConfirmarPedido.js';

/** Botón rojo de abajo: dice qué falta y, si no hay turno abierto, pide abrirlo. */
export function ConfirmarPedido({
  confirmacion,
  total,
}: {
  confirmacion: ConfirmacionPedido;
  total: number;
}) {
  return (
    <div className="flex flex-col gap-2 border-t border-borde px-4 py-3">
      {confirmacion.faltan.length > 0 && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg bg-rojo-fondo px-3 py-2 text-sm font-semibold text-rojo-texto"
        >
          <CircleAlert size={18} className="mt-px shrink-0" aria-hidden />
          <ul>
            {confirmacion.faltan.map((falta) => (
              <li key={falta}>{falta}</li>
            ))}
          </ul>
        </div>
      )}
      <Boton
        variante="principal"
        tamano="grande"
        disabled={confirmacion.guardando}
        onClick={confirmacion.confirmar}
      >
        {confirmacion.editando ? 'Guardar cambios' : 'Confirmar pedido'} · {formatoPesos(total)}
      </Boton>
      {confirmacion.pidiendoTurno && <AbrirTurno confirmacion={confirmacion} />}
    </div>
  );
}

function AbrirTurno({ confirmacion }: { confirmacion: ConfirmacionPedido }) {
  const [sugerido] = useState(() => turnoSugerido(new Date()));
  return (
    <Modal
      abierto
      alCambiar={(abierto) => {
        if (!abierto) confirmacion.dejarDePedirTurno();
      }}
      titulo="No hay un turno abierto. ¿Qué turno abrís?"
    >
      <div className="grid grid-cols-2 gap-3">
        {NOMBRES_TURNO.map((nombre) => (
          <Boton
            key={nombre}
            tamano="grande"
            variante={nombre === sugerido ? 'oscuro' : 'normal'}
            onClick={() => void confirmacion.abrirTurnoYGuardar(nombre)}
          >
            {NOMBRE_VISIBLE_TURNO[nombre]}
          </Boton>
        ))}
      </div>
    </Modal>
  );
}
