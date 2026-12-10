import { esquemaCajaOtraPc } from '@pirata/dominio';
import { CircleAlert, Pencil, Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { formatoNumero, formatoPesos, numeroEscrito } from '../../../lib/formato.js';
import { Boton, Modal } from '../../../ui/index.js';

import type { CajaOtraPc, MedioPago, Puesto } from '@pirata/dominio';

interface PropsOtras {
  /** Las otras PCs del local (todas menos esta). */
  otros: readonly Puesto[];
  cargadas: readonly CajaOtraPc[];
  medios: readonly MedioPago[];
  alGuardar: (otra: CajaOtraPc) => void;
  alQuitar: (puesto: string) => void;
}

const totalContable = (otra: CajaOtraPc, medios: readonly MedioPago[]) =>
  medios
    .filter((medio) => !medio.consumoInterno)
    .reduce((suma, medio) => suma + (otra.montos[medio.id] ?? 0), 0);

/** Caja global: lo que se copia del reporte impreso de cada otra PC. */
export function OtrasCajas({ otros, cargadas, medios, alGuardar, alQuitar }: PropsOtras) {
  const [editando, setEditando] = useState<Puesto | null>(null);
  const [quitando, setQuitando] = useState<Puesto | null>(null);
  return (
    <section aria-label="Cajas de otras PCs" className="flex flex-col gap-2">
      <h2 className="text-lg font-bold">Cajas de otras PCs</h2>
      <ul className="grid grid-cols-[repeat(auto-fill,minmax(300px,1fr))] gap-3">
        {otros.map((puesto) => {
          const cargada = cargadas.find((otra) => otra.puesto === puesto.codigo);
          return (
            <li
              key={puesto.codigo}
              aria-label={`Caja de ${puesto.nombre}`}
              className="flex items-center gap-3 rounded-caja border border-borde bg-superficie px-4 py-3"
            >
              <div className="flex flex-col">
                <b>{puesto.nombre}</b>
                {cargada === undefined ? (
                  <span className="flex items-center gap-1 text-sm font-semibold text-ambar">
                    <CircleAlert size={14} aria-hidden /> Falta cargar
                  </span>
                ) : (
                  <span className="text-sm text-texto-2 tabular-nums">
                    Esperado {formatoPesos(totalContable(cargada, medios))}
                  </span>
                )}
              </div>
              <span className="ml-auto flex gap-2">
                {cargada === undefined ? (
                  <Boton
                    aria-label={`Cargar caja de ${puesto.nombre}`}
                    onClick={() => {
                      setEditando(puesto);
                    }}
                  >
                    <Plus size={16} aria-hidden /> Cargar
                  </Boton>
                ) : (
                  <>
                    <Boton
                      aria-label={`Editar caja de ${puesto.nombre}`}
                      onClick={() => {
                        setEditando(puesto);
                      }}
                    >
                      <Pencil size={16} aria-hidden />
                    </Boton>
                    <Boton
                      aria-label={`Quitar caja de ${puesto.nombre}`}
                      onClick={() => {
                        setQuitando(puesto);
                      }}
                    >
                      <Trash2 size={16} aria-hidden />
                    </Boton>
                  </>
                )}
              </span>
            </li>
          );
        })}
      </ul>
      {editando !== null && (
        <VentanaOtraCaja
          puesto={editando}
          cargada={cargadas.find((otra) => otra.puesto === editando.codigo)}
          medios={medios}
          alGuardar={(otra) => {
            alGuardar(otra);
            setEditando(null);
          }}
          alCerrar={() => {
            setEditando(null);
          }}
        />
      )}
      {quitando !== null && (
        <Modal
          abierto
          alCambiar={(abierto) => {
            if (!abierto) setQuitando(null);
          }}
          titulo={`¿Quitar la caja de ${quitando.nombre}?`}
          acciones={
            <>
              <Boton
                onClick={() => {
                  setQuitando(null);
                }}
              >
                No, volver
              </Boton>
              <Boton
                variante="principal"
                onClick={() => {
                  alQuitar(quitando.codigo);
                  setQuitando(null);
                }}
              >
                Sí, quitar
              </Boton>
            </>
          }
        >
          <p>Se saca de la caja global lo copiado de su reporte. Lo podés volver a cargar.</p>
        </Modal>
      )}
    </section>
  );
}

/** Lo escrito en un monto: admite el signo menos (si en esa PC salió más de lo que entró). */
function montoEscrito(texto: string): number | null {
  const numero = numeroEscrito(texto);
  if (numero === null) return null;
  return texto.trim().startsWith('-') ? -numero : numero;
}

const textoDeMonto = (monto: number | undefined) =>
  monto === undefined ? '' : `${monto < 0 ? '-' : ''}${formatoNumero(Math.abs(monto))}`;

interface PropsVentana {
  puesto: Puesto;
  cargada: CajaOtraPc | undefined;
  medios: readonly MedioPago[];
  alGuardar: (otra: CajaOtraPc) => void;
  alCerrar: () => void;
}

/** Planilla para copiar el reporte impreso de otra PC: un monto por medio y el total para comparar. */
function VentanaOtraCaja({ puesto, cargada, medios, alGuardar, alCerrar }: PropsVentana) {
  const [textos, setTextos] = useState<Record<string, string>>(() =>
    Object.fromEntries(medios.map((medio) => [medio.id, textoDeMonto(cargada?.montos[medio.id])])),
  );
  const visibles = [...medios]
    .filter((medio) => medio.activo || cargada?.montos[medio.id] !== undefined)
    .sort((a, b) => a.orden - b.orden);
  const montos = Object.fromEntries(
    Object.entries(textos).flatMap(([medioId, texto]) => {
      const monto = montoEscrito(texto);
      return monto === null || monto === 0 ? [] : [[medioId, monto]];
    }),
  );
  const otra = esquemaCajaOtraPc.parse({ puesto: puesto.codigo, montos });
  const campo = (medio: MedioPago) => (
    <label key={medio.id} className="flex items-center justify-between gap-4">
      <span className="font-semibold">{medio.nombre}</span>
      <input
        aria-label={`Monto ${medio.nombre}`}
        inputMode="numeric"
        placeholder="$ 0"
        value={textos[medio.id] ?? ''}
        onChange={(evento) => {
          const monto = montoEscrito(evento.target.value);
          const texto = evento.target.value.trim() === '-' ? '-' : textoDeMonto(monto ?? undefined);
          setTextos({ ...textos, [medio.id]: texto });
        }}
        className="min-h-10 w-36 rounded-lg border border-borde-2 px-3 text-right tabular-nums"
      />
    </label>
  );
  return (
    <Modal
      abierto
      alCambiar={(abierto) => {
        if (!abierto) alCerrar();
      }}
      titulo={`Caja de ${puesto.nombre}`}
      acciones={
        <>
          <Boton onClick={alCerrar}>Volver</Boton>
          <Boton
            variante="principal"
            onClick={() => {
              alGuardar(otra);
            }}
          >
            Guardar
          </Boton>
        </>
      }
    >
      <p className="mb-3 text-sm text-texto-2">
        Copiá el monto de cada medio tal como sale en su reporte impreso.
      </p>
      <div className="flex flex-col gap-2">
        {visibles.filter((medio) => !medio.consumoInterno).map(campo)}
      </div>
      <div className="mt-4 flex items-baseline justify-between border-t border-borde pt-3">
        <span className="text-lg font-bold">Total</span>
        <b aria-label="Total copiado" className="text-2xl tabular-nums">
          {formatoPesos(totalContable(otra, medios))}
        </b>
      </div>
      <p className="mb-3 text-sm text-texto-3">Tiene que dar igual que el Total del reporte.</p>
      <p className="mb-2 text-sm font-semibold text-texto-3">Consumo interno</p>
      <div className="flex flex-col gap-2">{visibles.filter((medio) => medio.consumoInterno).map(campo)}</div>
    </Modal>
  );
}
