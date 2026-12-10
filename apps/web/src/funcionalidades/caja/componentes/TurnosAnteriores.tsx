import { calcularCaja, leerRespaldo, NOMBRE_VISIBLE_TURNO } from '@pirata/dominio';
import { Printer, Upload } from 'lucide-react';
import { useRef, useState } from 'react';

import { importarRespaldo, useBase, usePrecios, useTodoLoGuardado } from '../../../datos/index.js';
import { formatoFecha, formatoHora, formatoPesos } from '../../../lib/formato.js';
import { Boton, Modal, Tabla, useAvisos } from '../../../ui/index.js';
import { useImprimirCaja } from '../hooks/useImprimirCaja.js';
import { useRolCaja } from '../hooks/useRolCaja.js';

import { Diferencia } from './Diferencia.js';
import { TablaCaja } from './TablaCaja.js';

import type { Caja, MedioPago, Respaldo, Turno } from '@pirata/dominio';

type TurnoCerrado = Extract<Turno, { estado: 'cerrado' }>;

interface CajaCerrada {
  turno: TurnoCerrado;
  /** `null` si un cobro usa un medio que ya no está en los precios. */
  caja: Caja | null;
}

const nombreTurno = (turno: Turno) => `${NOMBRE_VISIBLE_TURNO[turno.nombre]} ${formatoFecha(turno.fecha)}`;

/** Cajas cerradas de esta PC (los últimos 7 días), de solo lectura, y la importación de un respaldo. */
export function TurnosAnteriores() {
  const todo = useTodoLoGuardado();
  const medios = usePrecios()?.precios?.mediosPago ?? null;
  const [viendo, setViendo] = useState<CajaCerrada | null>(null);
  if (todo === null || medios === null) return null;
  const cajaViendo = viendo?.caja ?? null;
  const cerradas: CajaCerrada[] = todo.turnos.flatMap((turno) => {
    if (turno.estado !== 'cerrado') return [];
    try {
      const pedidos = todo.pedidos.filter((pedido) => pedido.turnoId === turno.id);
      const movimientos = todo.movimientos.filter((movimiento) => movimiento.turnoId === turno.id);
      const caja: Caja | null = calcularCaja(
        pedidos,
        movimientos,
        medios,
        turno.cierre.reales,
        turno.cierre.otras,
      );
      return [{ turno, caja }];
    } catch {
      return [{ turno, caja: null as Caja | null }];
    }
  });
  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Caja · Turnos anteriores</h1>
        <ImportarRespaldo turnos={todo.turnos} />
      </div>
      <Tabla
        columnas={[
          { titulo: 'Fecha', celda: ({ turno }) => <b>{formatoFecha(turno.fecha)}</b> },
          { titulo: 'Turno', celda: ({ turno }) => NOMBRE_VISIBLE_TURNO[turno.nombre] },
          {
            titulo: 'Horario',
            celda: ({ turno }) => (
              <span className="text-texto-2">
                {formatoHora(turno.abiertoEn)} – {formatoHora(turno.cerradoEn)}
              </span>
            ),
          },
          {
            titulo: 'Pedidos',
            alinear: 'der',
            celda: ({ caja }) =>
              caja === null ? (
                '—'
              ) : (
                <>
                  {caja.pedidos}
                  {caja.cancelados > 0 && (
                    <span className="text-sm text-texto-3"> ({caja.cancelados} cancel.)</span>
                  )}
                </>
              ),
          },
          {
            titulo: 'Vendido',
            alinear: 'der',
            celda: ({ caja }) => (
              <b className="tabular-nums">{caja === null ? '—' : formatoPesos(caja.vendido)}</b>
            ),
          },
          {
            titulo: 'Diferencia',
            alinear: 'der',
            celda: ({ caja }) => <Diferencia monto={caja?.conReal === true ? caja.diferencia : null} />,
          },
          {
            titulo: 'Caja',
            alinear: 'der',
            celda: (cerrada) => (
              <Boton
                aria-label={`Ver caja ${nombreTurno(cerrada.turno)}`}
                disabled={cerrada.caja === null}
                onClick={() => {
                  setViendo(cerrada);
                }}
              >
                Ver caja
              </Boton>
            ),
          },
        ]}
        filas={cerradas}
        clave={({ turno }) => turno.id}
        vacio={
          <p className="rounded-caja border border-dashed border-borde-2 bg-superficie py-10 text-center text-texto-2">
            Todavía no hay turnos cerrados en esta PC.
          </p>
        }
      />
      {viendo !== null && cajaViendo !== null && (
        <VentanaCajaCerrada
          turno={viendo.turno}
          caja={cajaViendo}
          medios={medios}
          alCerrar={() => {
            setViendo(null);
          }}
        />
      )}
    </div>
  );
}

function VentanaCajaCerrada({
  turno,
  caja,
  medios,
  alCerrar,
}: {
  turno: TurnoCerrado;
  caja: Caja;
  medios: readonly MedioPago[];
  alCerrar: () => void;
}) {
  const rol = useRolCaja();
  const imprimirCaja = useImprimirCaja();
  return (
    <Modal
      abierto
      ancho="ancha"
      alCambiar={(abierto) => {
        if (!abierto) alCerrar();
      }}
      titulo={`Caja · ${nombreTurno(turno)}`}
      acciones={
        <>
          <Boton
            variante="principal"
            onClick={() => {
              imprimirCaja(turno, caja, turno.cierre.conteos);
            }}
          >
            <Printer size={18} aria-hidden />
            Reimprimir caja
          </Boton>
        </>
      }
    >
      <p className="mb-3 text-sm text-texto-2">
        {formatoHora(turno.abiertoEn)} – {formatoHora(turno.cerradoEn)} · {caja.pedidos} pedidos · vendido{' '}
        {formatoPesos(caja.vendido)} · descuentos {formatoPesos(caja.descuentos)}
      </p>
      <TablaCaja caja={caja} medios={medios} contado={turno.cierre} soloSistema={rol.tipo === 'parcial'} />
    </Modal>
  );
}

/** Elegir un archivo de respaldo, ver qué trae y confirmar antes de cargarlo. */
function ImportarRespaldo({ turnos }: { turnos: readonly Turno[] }) {
  const base = useBase();
  const { avisar } = useAvisos();
  const archivo = useRef<HTMLInputElement>(null);
  const [leido, setLeido] = useState<Respaldo | null>(null);
  const importar = async (respaldo: Respaldo) => {
    try {
      await importarRespaldo(base, respaldo);
      avisar(`Respaldo del turno ${nombreTurno(respaldo.turno)} importado`);
    } catch {
      avisar('No se pudo importar el respaldo. Probá de nuevo.', 'error');
    }
    setLeido(null);
  };
  return (
    <>
      <Boton
        onClick={() => {
          archivo.current?.click();
        }}
      >
        <Upload size={18} aria-hidden />
        Importar respaldo
      </Boton>
      <input
        ref={archivo}
        type="file"
        accept=".json,application/json"
        aria-label="Archivo de respaldo"
        className="hidden"
        onChange={(evento) => {
          const elegido = evento.target.files?.[0];
          evento.target.value = '';
          if (elegido === undefined) return;
          void elegido.text().then((texto) => {
            try {
              setLeido(leerRespaldo(texto));
            } catch {
              avisar('Ese archivo no es un respaldo de esta app o está dañado.', 'error');
            }
          });
        }}
      />
      {leido !== null && (
        <Modal
          abierto
          alCambiar={(abierto) => {
            if (!abierto) setLeido(null);
          }}
          titulo="¿Importar este respaldo?"
          acciones={
            <>
              <Boton
                onClick={() => {
                  setLeido(null);
                }}
              >
                No, volver
              </Boton>
              <Boton variante="principal" onClick={() => void importar(leido)}>
                Importar
              </Boton>
            </>
          }
        >
          <p>
            Turno <b>{nombreTurno(leido.turno)}</b> de {leido.puesto} · {leido.pedidos.length} pedidos ·{' '}
            {leido.movimientos.length} movimientos.
          </p>
          {turnos.some((turno) => turno.id === leido.turno.id) && (
            <p className="mt-2 text-sm font-semibold text-ambar">
              Ese turno ya está en esta PC: se reemplaza.
            </p>
          )}
        </Modal>
      )}
    </>
  );
}
