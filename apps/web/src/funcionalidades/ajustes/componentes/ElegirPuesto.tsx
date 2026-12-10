import { usePuesto } from '../../../datos/index.js';
import { Boton, Modal } from '../../../ui/index.js';

interface PropsElegirPuesto {
  abierto: boolean;
  alCerrar: () => void;
  /** La primera vez no se puede cerrar sin elegir. */
  obligatorio?: boolean;
}

export function ElegirPuesto({ abierto, alCerrar, obligatorio = false }: PropsElegirPuesto) {
  const { puesto, puestos, cambiarPuesto } = usePuesto();
  const elegir = async (codigo: string) => {
    await cambiarPuesto(codigo);
    alCerrar();
  };
  return (
    <Modal
      abierto={abierto}
      alCambiar={(abrir) => {
        if (!abrir) alCerrar();
      }}
      titulo="¿Qué puesto es esta PC?"
      obligatorio={obligatorio}
    >
      <div className="grid grid-cols-1 gap-2">
        {puestos.map((opcion) => (
          <Boton
            key={opcion.codigo}
            tamano="grande"
            variante={opcion.codigo === puesto?.codigo ? 'principal' : 'normal'}
            aria-pressed={opcion.codigo === puesto?.codigo}
            onClick={() => void elegir(opcion.codigo)}
          >
            {opcion.nombre}
          </Boton>
        ))}
      </div>
    </Modal>
  );
}

/** Al abrir la app por primera vez en una PC, pide el puesto antes de seguir. */
export function PedirPuestoPrimeraVez() {
  const { cargando, puesto, puestos } = usePuesto();
  return (
    <ElegirPuesto
      abierto={!cargando && puesto === null && puestos.length > 0}
      alCerrar={() => undefined}
      obligatorio
    />
  );
}
