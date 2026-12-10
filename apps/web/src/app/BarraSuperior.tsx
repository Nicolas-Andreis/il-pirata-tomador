import { ClipboardList, Monitor, Settings, Wallet } from 'lucide-react';

import { clases } from '../lib/clases.js';
import { hashDeSeccion, SECCION_INICIAL } from '../lib/navegacion.js';
import logo from '../recursos/logo-il-pirata.png';
import { Chip } from '../ui/index.js';

import type { Seccion } from '../lib/navegacion.js';
import type { LucideIcon } from 'lucide-react';

const MENU: readonly { seccion: Seccion; titulo: string; icono: LucideIcon }[] = [
  { seccion: 'pedidos', titulo: 'Pedidos', icono: ClipboardList },
  { seccion: 'caja', titulo: 'Caja', icono: Wallet },
  { seccion: 'ajustes', titulo: 'Ajustes', icono: Settings },
];

interface PropsBarra {
  actual: Seccion;
  /** "Noche", "Mediodía" o `null` si no hay turno abierto. */
  turno: string | null;
  /** Nombre de esta PC ("PC A · Caja"), o `null` si todavía no se eligió. */
  pc: string | null;
  /** Se tocó la sección en la que ya se está: vuelve a empezar (cierra el pedido en carga). */
  alVolver: () => void;
}

/** Barra de arriba: el logo vuelve siempre a la pantalla principal. */
export function BarraSuperior({ actual, turno, pc, alVolver }: PropsBarra) {
  return (
    <header className="flex h-14 items-center gap-3 border-b border-borde bg-superficie px-4">
      <a
        href={hashDeSeccion(SECCION_INICIAL)}
        onClick={() => {
          if (actual === SECCION_INICIAL) alVolver();
        }}
        className="flex shrink-0 items-center gap-2.5 rounded-lg"
      >
        <img src={logo} alt="Il Pirata" className="h-[34px]" />
        <span className="leading-tight">
          <b className="block font-marca text-[19px] font-normal tracking-wide">Tomador de pedidos</b>
          <small className="block text-[11px] font-semibold uppercase tracking-wider text-texto-3">
            Lamadrid 360
          </small>
        </span>
      </a>
      <Chip tono="oscuro">CONTINGENCIA</Chip>
      <nav aria-label="Secciones" className="flex min-w-0 flex-1 gap-0.5">
        {MENU.map(({ seccion, titulo, icono: Icono }) => (
          <a
            key={seccion}
            href={hashDeSeccion(seccion)}
            aria-current={seccion === actual ? 'page' : undefined}
            onClick={() => {
              if (seccion === actual) alVolver();
            }}
            className={clases(
              'flex min-h-10 items-center gap-2 whitespace-nowrap rounded-lg px-2.5 font-semibold text-texto-2 hover:bg-fondo',
              seccion === actual && 'bg-rojo-fondo text-rojo-texto hover:bg-rojo-fondo',
            )}
          >
            <Icono size={17} aria-hidden />
            {titulo}
          </a>
        ))}
      </nav>
      <Chip tono={turno === null ? 'rojo' : 'verde'}>{turno ?? 'Sin turno abierto'}</Chip>
      {pc !== null && (
        <Chip>
          <Monitor size={14} aria-hidden />
          {pc}
        </Chip>
      )}
    </header>
  );
}
