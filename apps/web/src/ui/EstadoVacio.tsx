import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';

/** Pantalla o sección sin datos todavía: ícono, título y, si hace falta, una acción. */
export function EstadoVacio({
  icono: Icono,
  titulo,
  children,
}: {
  icono: LucideIcon;
  titulo: string;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-caja border border-dashed border-borde-2 bg-superficie px-6 py-16 text-center text-texto-2">
      <Icono size={32} strokeWidth={1.5} aria-hidden />
      <p className="text-lg font-semibold text-texto">{titulo}</p>
      {children}
    </div>
  );
}
