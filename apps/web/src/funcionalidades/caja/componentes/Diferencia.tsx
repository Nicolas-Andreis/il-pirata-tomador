import { formatoPesos } from '../../../lib/formato.js';

/** Diferencia de caja con texto (nunca solo color): cuadra, sobrante o faltante. */
export function Diferencia({ monto }: { monto: number | null }) {
  if (monto === null) return <span className="text-texto-3">—</span>;
  if (monto === 0) return <span className="font-semibold text-verde">Cuadra</span>;
  return monto > 0 ? (
    <span className="font-semibold text-verde">+{formatoPesos(monto)} sobrante</span>
  ) : (
    <span className="font-semibold text-rojo-texto">-{formatoPesos(Math.abs(monto))} faltante</span>
  );
}
