import { HardDrive, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { borrarTodo, useBase } from '../../../datos/index.js';
import { Boton, Chip, Modal, useAvisos } from '../../../ui/index.js';
import { useEstadoAlmacenamiento } from '../hooks/useEstadoAlmacenamiento.js';

import type { EstadoAlmacenamiento } from '../../../datos/index.js';
import type { TonoChip } from '../../../ui/index.js';

const ESTADOS: Record<EstadoAlmacenamiento, { tono: TonoChip; texto: string }> = {
  protegido: { tono: 'verde', texto: 'Protegidos' },
  sin_proteger: { tono: 'ambar', texto: 'Sin proteger' },
  no_disponible: { tono: 'rojo', texto: 'Este navegador no los puede proteger' },
};

/** Ajustes → Datos de esta PC: si Chrome los protege y el botón para borrar todo. */
export function DatosDeLaPc() {
  const estado = useEstadoAlmacenamiento();
  const base = useBase();
  const { avisar } = useAvisos();
  const [confirmando, setConfirmando] = useState(false);

  const borrar = async () => {
    await borrarTodo(base);
    setConfirmando(false);
    avisar('Se borraron los datos de esta PC');
  };

  return (
    <section className="flex flex-col gap-4 rounded-caja border border-borde bg-superficie p-6 shadow-suave">
      <h2 className="flex items-center gap-2 text-lg font-bold">
        <HardDrive size={20} aria-hidden />
        Datos de esta PC
      </h2>
      <p className="flex items-center gap-3">
        <span className="font-semibold">Estado:</span>
        {estado === null ? (
          <Chip>Revisando…</Chip>
        ) : (
          <Chip tono={ESTADOS[estado].tono}>{ESTADOS[estado].texto}</Chip>
        )}
      </p>
      <p className="text-texto-2">Los turnos de más de 7 días se borran solos al cerrar la caja.</p>
      <div>
        <Boton
          variante="peligro"
          onClick={() => {
            setConfirmando(true);
          }}
        >
          <Trash2 size={18} aria-hidden />
          Borrar datos de esta PC
        </Boton>
      </div>
      <Modal
        abierto={confirmando}
        alCambiar={setConfirmando}
        titulo="¿Borrar todos los datos de esta PC?"
        acciones={
          <>
            <Boton
              onClick={() => {
                setConfirmando(false);
              }}
            >
              No, volver
            </Boton>
            <Boton variante="principal" onClick={() => void borrar()}>
              Sí, borrar todo
            </Boton>
          </>
        }
      >
        <p>Se borran los pedidos, los turnos y la caja guardados en esta PC. No se puede deshacer.</p>
      </Modal>
    </section>
  );
}
