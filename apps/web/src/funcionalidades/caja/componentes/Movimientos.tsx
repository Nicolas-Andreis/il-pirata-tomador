import { cancelarMovimiento, esquemaMovimiento } from '@pirata/dominio';
import { Plus, Trash2 } from 'lucide-react';
import { useState } from 'react';

import { guardarMovimiento, useBase } from '../../../datos/index.js';
import { clases } from '../../../lib/clases.js';
import { formatoHora, formatoNumero, formatoPesos, numeroEscrito } from '../../../lib/formato.js';
import { Boton, CampoTexto, Chip, Modal, useAvisos } from '../../../ui/index.js';

import type { MedioPago, Movimiento } from '@pirata/dominio';

interface PropsMovimientos {
  turnoId: string;
  movimientos: readonly Movimiento[];
  medios: readonly MedioPago[];
}

/** Ingresos y egresos que no son pedidos (ej. "detergente cocina"). Se cancelan con motivo, nunca se borran. */
export function Movimientos({ turnoId, movimientos, medios }: PropsMovimientos) {
  const [nuevo, setNuevo] = useState(false);
  const [aCancelar, setACancelar] = useState<Movimiento | null>(null);
  const nombreMedio = (id: string) => medios.find((medio) => medio.id === id)?.nombre ?? id;
  const ordenados = [...movimientos].sort((a, b) => b.creadoEn.localeCompare(a.creadoEn));
  return (
    <section aria-label="Movimientos de caja" className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Movimientos de caja</h2>
        <Boton
          onClick={() => {
            setNuevo(true);
          }}
        >
          <Plus size={18} aria-hidden />
          Nuevo movimiento
        </Boton>
      </div>
      {ordenados.length === 0 ? (
        <p className="rounded-caja border border-dashed border-borde-2 bg-superficie py-6 text-center text-texto-2">
          Todavía no hay movimientos en este turno.
        </p>
      ) : (
        <ul className="flex flex-col overflow-hidden rounded-caja border border-borde bg-superficie">
          {ordenados.map((movimiento) => {
            const cancelado = movimiento.cancelado !== undefined;
            return (
              <li
                key={movimiento.id}
                aria-label={`Movimiento ${movimiento.descripcion}`}
                className="flex items-center gap-4 border-b border-borde px-4 py-2.5 last:border-0"
              >
                <span className="w-12 text-texto-3">{formatoHora(movimiento.creadoEn)}</span>
                <Chip tono={movimiento.tipo === 'ingreso' ? 'verde' : 'rojo'}>
                  {movimiento.tipo === 'ingreso' ? 'Ingreso' : 'Egreso'}
                </Chip>
                <span className={clases('flex-1', cancelado && 'text-texto-3 line-through')}>
                  {movimiento.descripcion}
                </span>
                {cancelado && (
                  <span className="text-sm text-texto-3">
                    Cancelado
                    {movimiento.cancelado?.motivo === undefined ? '' : `: ${movimiento.cancelado.motivo}`}
                  </span>
                )}
                <span className="text-texto-2">{nombreMedio(movimiento.medioId)}</span>
                <b
                  className={clases('w-28 text-right tabular-nums', cancelado && 'text-texto-3 line-through')}
                >
                  {movimiento.tipo === 'ingreso' ? '+' : '-'}
                  {formatoPesos(movimiento.monto)}
                </b>
                {cancelado ? (
                  <span className="size-10" />
                ) : (
                  <Boton
                    variante="peligro"
                    tamano="icono"
                    aria-label={`Cancelar movimiento ${movimiento.descripcion}`}
                    onClick={() => {
                      setACancelar(movimiento);
                    }}
                  >
                    <Trash2 size={18} />
                  </Boton>
                )}
              </li>
            );
          })}
        </ul>
      )}
      {nuevo && (
        <VentanaMovimiento
          turnoId={turnoId}
          medios={medios}
          alTerminar={() => {
            setNuevo(false);
          }}
        />
      )}
      {aCancelar !== null && (
        <VentanaCancelarMovimiento
          movimiento={aCancelar}
          alTerminar={() => {
            setACancelar(null);
          }}
        />
      )}
    </section>
  );
}

function VentanaMovimiento({
  turnoId,
  medios,
  alTerminar,
}: {
  turnoId: string;
  medios: readonly MedioPago[];
  alTerminar: () => void;
}) {
  const base = useBase();
  const { avisar } = useAvisos();
  const opciones = medios.filter((medio) => medio.activo && !medio.consumoInterno);
  const [tipo, setTipo] = useState<'ingreso' | 'egreso'>('egreso');
  const [monto, setMonto] = useState<number | null>(null);
  const [medioId, setMedioId] = useState(opciones[0]?.id ?? '');
  const [descripcion, setDescripcion] = useState('');
  const [faltan, setFaltan] = useState<string[]>([]);
  const guardar = async () => {
    const problemas = [
      ...(monto === null || monto === 0 ? ['Falta el monto'] : []),
      ...(descripcion.trim() === '' ? ['Falta la descripción'] : []),
    ];
    setFaltan(problemas);
    if (problemas.length > 0) return;
    try {
      await guardarMovimiento(
        base,
        esquemaMovimiento.parse({
          id: crypto.randomUUID(),
          turnoId,
          tipo,
          monto,
          medioId,
          descripcion,
          creadoEn: new Date().toISOString(),
        }),
      );
      avisar(`${tipo === 'ingreso' ? 'Ingreso' : 'Egreso'} de ${formatoPesos(monto ?? 0)} guardado`);
      alTerminar();
    } catch {
      avisar('No se pudo guardar el movimiento. Probá de nuevo.', 'error');
    }
  };
  return (
    <Modal
      abierto
      alCambiar={(abierto) => {
        if (!abierto) alTerminar();
      }}
      titulo="Nuevo movimiento"
      acciones={
        <>
          <Boton onClick={alTerminar}>Volver</Boton>
          <Boton variante="principal" onClick={() => void guardar()}>
            Guardar movimiento
          </Boton>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        <div
          role="group"
          aria-label="Tipo de movimiento"
          className="grid grid-cols-2 gap-1 rounded-[10px] bg-superficie-2 p-1"
        >
          {(['egreso', 'ingreso'] as const).map((opcion) => (
            <button
              key={opcion}
              type="button"
              aria-pressed={tipo === opcion}
              onClick={() => {
                setTipo(opcion);
              }}
              className={clases(
                'min-h-10 rounded-lg font-semibold text-texto-2',
                tipo === opcion && 'bg-superficie text-texto shadow-suave',
              )}
            >
              {opcion === 'ingreso' ? 'Ingreso (entra plata)' : 'Egreso (sale plata)'}
            </button>
          ))}
        </div>
        <CampoTexto
          etiqueta="Monto"
          obligatorio
          inputMode="numeric"
          placeholder="$ 0"
          autoFocus
          value={monto === null ? '' : formatoNumero(monto)}
          onChange={(evento) => {
            setMonto(numeroEscrito(evento.target.value));
          }}
        />
        <label className="flex flex-col gap-1">
          <span className="text-sm font-semibold text-texto-2">Medio</span>
          <select
            value={medioId}
            onChange={(evento) => {
              setMedioId(evento.target.value);
            }}
            className="min-h-10 rounded-lg border border-borde-2 bg-superficie px-3"
          >
            {opciones.map((medio) => (
              <option key={medio.id} value={medio.id}>
                {medio.nombre}
              </option>
            ))}
          </select>
        </label>
        <CampoTexto
          etiqueta="Descripción"
          obligatorio
          placeholder="Ej.: detergente cocina"
          value={descripcion}
          onChange={(evento) => {
            setDescripcion(evento.target.value);
          }}
        />
        {faltan.length > 0 && (
          <p
            role="alert"
            className="rounded-lg bg-rojo-fondo px-3 py-2 text-sm font-semibold text-rojo-texto"
          >
            {faltan.join(' · ')}
          </p>
        )}
      </div>
    </Modal>
  );
}

function VentanaCancelarMovimiento({
  movimiento,
  alTerminar,
}: {
  movimiento: Movimiento;
  alTerminar: () => void;
}) {
  const base = useBase();
  const { avisar } = useAvisos();
  const [motivo, setMotivo] = useState('');
  const cancelar = async () => {
    try {
      await guardarMovimiento(base, cancelarMovimiento(movimiento, motivo, new Date()));
      avisar(`Movimiento "${movimiento.descripcion}" cancelado`);
    } catch {
      avisar('No se pudo cancelar el movimiento. Probá de nuevo.', 'error');
    }
    alTerminar();
  };
  return (
    <Modal
      abierto
      alCambiar={(abierto) => {
        if (!abierto) alTerminar();
      }}
      titulo={`¿Desea cancelar el movimiento "${movimiento.descripcion}"?`}
      acciones={
        <>
          <Boton onClick={alTerminar}>No, volver</Boton>
          <Boton variante="principal" onClick={() => void cancelar()}>
            Sí, cancelar movimiento
          </Boton>
        </>
      }
    >
      <CampoTexto
        etiqueta="Motivo (opcional)"
        value={motivo}
        onChange={(evento) => {
          setMotivo(evento.target.value);
        }}
      />
    </Modal>
  );
}
