import { X } from 'lucide-react';
import { Dialog } from 'radix-ui';

import { Boton } from './Boton.js';

import type { ReactNode } from 'react';

interface PropsModal {
  abierto: boolean;
  alCambiar: (abierto: boolean) => void;
  titulo: string;
  children: ReactNode;
  /** Botones de abajo a la derecha (la acción principal al final). */
  acciones?: ReactNode;
  /** Sin X, sin Esc y sin cerrar al tocar afuera: hay que elegir una de las acciones. */
  obligatorio?: boolean;
  /** `ancha` para tablas (la caja de un turno cerrado). */
  ancho?: 'normal' | 'ancha';
}

/** Ventana propia (nunca `alert`/`confirm` del navegador). Esc o la X la cierran; el foco queda adentro. */
export function Modal({
  abierto,
  alCambiar,
  titulo,
  children,
  acciones,
  obligatorio = false,
  ancho = 'normal',
}: PropsModal) {
  const frenar = (evento: Event) => {
    if (obligatorio) evento.preventDefault();
  };
  return (
    <Dialog.Root open={abierto} onOpenChange={alCambiar}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 bg-black/40" />
        <Dialog.Content
          aria-describedby={undefined}
          onEscapeKeyDown={frenar}
          onPointerDownOutside={frenar}
          className={`fixed left-1/2 top-1/2 max-h-[92vh] overflow-auto ${ancho === 'ancha' ? 'w-[min(960px,94vw)]' : 'w-[min(520px,92vw)]'} -translate-x-1/2 -translate-y-1/2 rounded-caja border border-borde bg-superficie p-6 shadow-suave`}
        >
          <div className="mb-4 flex items-start justify-between gap-4">
            <Dialog.Title className="text-xl font-bold">{titulo}</Dialog.Title>
            {!obligatorio && (
              <Dialog.Close asChild>
                <Boton variante="fantasma" tamano="icono" aria-label="Cerrar">
                  <X size={18} />
                </Boton>
              </Dialog.Close>
            )}
          </div>
          {children}
          {acciones !== undefined && <div className="mt-6 flex justify-end gap-2">{acciones}</div>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
