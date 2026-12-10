import { TriangleAlert } from 'lucide-react';

import { usePrecios } from '../datos/index.js';

/** Franja arriba de la pantalla cuando el archivo de precios tiene un error o no hay precios. */
export function AvisoPrecios() {
  const precios = usePrecios();
  if (precios === null || precios.estado === 'al_dia') return null;
  if (precios.estado === 'sin_conexion' && precios.precios !== null) return null;

  const titulo =
    precios.estado === 'sin_conexion'
      ? 'No se pudieron cargar los precios. Revisá la conexión a internet.'
      : precios.precios === null
        ? 'El archivo de precios tiene un error y esta PC no tiene precios anteriores.'
        : 'El archivo de precios tiene un error. Se usan los precios anteriores.';

  return (
    <div
      role="alert"
      className="mb-4 flex items-start gap-3 rounded-caja border border-ambar/30 bg-ambar-fondo px-4 py-3 text-ambar"
    >
      <TriangleAlert size={20} aria-hidden className="mt-0.5 shrink-0" />
      <div>
        <p className="font-semibold">{titulo}</p>
        {precios.estado === 'con_error' && <p className="text-sm">Dónde: {precios.error}</p>}
      </div>
    </div>
  );
}
