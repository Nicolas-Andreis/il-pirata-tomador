import { NOMBRE_VISIBLE_TURNO } from '@pirata/dominio';
import { lazy, Suspense, useState } from 'react';

import { ProveedorPrecios, ProveedorPuesto, ProveedorTurno, usePuesto, useTurno } from '../datos/index.js';
import { PedirPuestoPrimeraVez } from '../funcionalidades/ajustes/index.js';
import { useActualizacion } from '../lib/actualizacion.js';
import { useSeccion } from '../lib/navegacion.js';
import { LimiteDeError, ProveedorAvisos } from '../ui/index.js';

import { AvisoActualizacion } from './AvisoActualizacion.js';
import { AvisoPrecios } from './AvisoPrecios.js';
import { BarraSuperior } from './BarraSuperior.js';

import type { Seccion } from '../lib/navegacion.js';

// Cada sección se carga recién cuando se abre.
const PANTALLAS = {
  pedidos: lazy(() =>
    import('../funcionalidades/pedidos/index.js').then((m) => ({ default: m.PantallaPedidos })),
  ),
  caja: lazy(() => import('../funcionalidades/caja/index.js').then((m) => ({ default: m.PantallaCaja }))),
  ajustes: lazy(() =>
    import('../funcionalidades/ajustes/index.js').then((m) => ({ default: m.PantallaAjustes })),
  ),
} satisfies Record<Seccion, unknown>;

export function App() {
  return (
    <ProveedorPrecios>
      <ProveedorPuesto>
        <ProveedorTurno>
          <Contenido />
        </ProveedorTurno>
      </ProveedorPuesto>
    </ProveedorPrecios>
  );
}

function Contenido() {
  const { puesto } = usePuesto();
  const { turno } = useTurno();
  const seccion = useSeccion();
  const Pantalla = PANTALLAS[seccion];
  const actualizacion = useActualizacion();
  /** Cambia al tocar la sección en la que ya se está, para volver a su pantalla principal. */
  const [vuelta, setVuelta] = useState(0);
  return (
    <ProveedorAvisos>
      <div className="grid h-full min-w-[1280px] grid-rows-[56px_1fr]">
        <BarraSuperior
          actual={seccion}
          turno={turno === null ? null : NOMBRE_VISIBLE_TURNO[turno.nombre]}
          pc={puesto?.nombre ?? null}
          alVolver={() => {
            setVuelta((antes) => antes + 1);
          }}
        />
        <main className="min-h-0 overflow-auto p-6">
          <AvisoPrecios />
          {/* key: al cambiar de sección (o volver a tocarla) arranca de nuevo y un error no queda pegado. */}
          <LimiteDeError key={`${seccion}-${String(vuelta)}`}>
            <Suspense fallback={null}>
              <Pantalla />
            </Suspense>
          </LimiteDeError>
        </main>
      </div>
      <AvisoActualizacion {...actualizacion} />
      <PedirPuestoPrimeraVez />
    </ProveedorAvisos>
  );
}
