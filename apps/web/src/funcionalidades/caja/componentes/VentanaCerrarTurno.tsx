import {
  armarRespaldo,
  cerrarTurno,
  contadoDelTurno,
  NOMBRE_VISIBLE_TURNO,
  nombreRespaldo,
} from '@pirata/dominio';
import { CircleAlert } from 'lucide-react';
import { useState } from 'react';

import { borrarTurnosVencidos, useBase, usePuesto, useTurno } from '../../../datos/index.js';
import { descargas } from '../../../lib/descarga.js';
import { formatoPesos } from '../../../lib/formato.js';
import { Boton, Modal, useAvisos } from '../../../ui/index.js';
import { useImprimirCaja } from '../hooks/useImprimirCaja.js';
import { useRolCaja } from '../hooks/useRolCaja.js';

import type { Caja, Movimiento, Pedido, Turno } from '@pirata/dominio';

interface PropsCerrar {
  /** El turno abierto con lo contado hasta ahora. */
  turno: Turno;
  caja: Caja;
  pedidos: readonly Pedido[];
  movimientos: readonly Movimiento[];
  alVolver: () => void;
}

/**
 * Cerrar el turno: avisa lo que falta, imprime la caja, descarga el respaldo y borra de la PC
 * los turnos de más de 7 días (ya tienen su respaldo).
 */
export function VentanaCerrarTurno({ turno, caja, pedidos, movimientos, alVolver }: PropsCerrar) {
  const base = useBase();
  const { puesto } = usePuesto();
  const { guardar } = useTurno();
  const { avisar } = useAvisos();
  const imprimirCaja = useImprimirCaja();
  const [cerrando, setCerrando] = useState(false);
  const rol = useRolCaja();
  const sinContar =
    rol.tipo === 'parcial'
      ? []
      : caja.medios.filter((fila) => fila.real === null && fila.esperado !== 0).map((fila) => fila.nombre);
  const cargadas = new Set(contadoDelTurno(turno).otras.map((otra) => otra.puesto));
  const faltanCargar =
    rol.tipo === 'global'
      ? rol.otros.filter((otro) => !cargadas.has(otro.codigo)).map((otro) => otro.nombre)
      : [];

  const cerrar = async () => {
    setCerrando(true);
    const ahora = new Date();
    try {
      const cerrado = cerrarTurno(turno, ahora);
      await guardar(cerrado);
      imprimirCaja(cerrado, caja, contadoDelTurno(cerrado).conteos);
      const respaldo = armarRespaldo({
        puesto: puesto?.codigo ?? pedidos[0]?.puesto ?? 'PC',
        turno: cerrado,
        pedidos,
        movimientos,
        ahora,
      });
      descargas.descargar(nombreRespaldo(respaldo), JSON.stringify(respaldo, null, 2));
      await borrarTurnosVencidos(base, ahora);
      avisar(
        rol.tipo === 'parcial'
          ? `Turno ${NOMBRE_VISIBLE_TURNO[turno.nombre]} cerrado: llevá el reporte impreso a ${rol.global.nombre}`
          : `Turno ${NOMBRE_VISIBLE_TURNO[turno.nombre]} cerrado: se imprimió la caja y se descargó el respaldo`,
      );
    } catch {
      avisar('No se pudo cerrar el turno. Probá de nuevo.', 'error');
      setCerrando(false);
    }
  };

  return (
    <Modal
      abierto
      alCambiar={(abierto) => {
        if (!abierto) alVolver();
      }}
      titulo={`Cerrar turno ${NOMBRE_VISIBLE_TURNO[turno.nombre]}`}
      acciones={
        <>
          <Boton onClick={alVolver}>Volver</Boton>
          <Boton variante="principal" disabled={cerrando} onClick={() => void cerrar()}>
            Cerrar turno e imprimir
          </Boton>
        </>
      }
    >
      <dl className="mb-4 grid grid-cols-[auto_1fr] gap-x-6 gap-y-1">
        <dt className="text-texto-3">Pedidos</dt>
        <dd className="font-semibold">{caja.pedidos}</dd>
        <dt className="text-texto-3">Vendido</dt>
        <dd className="font-semibold">{formatoPesos(caja.vendido)}</dd>
      </dl>
      <div className="flex flex-col gap-2">
        {caja.sinCobrar.length > 0 && (
          <Aviso>
            {caja.sinCobrar.length === 1 ? 'Hay 1 pedido' : `Hay ${String(caja.sinCobrar.length)} pedidos`}{' '}
            sin cobrar o con pago incompleto ({formatoPesos(caja.montoSinCobrar)}).
          </Aviso>
        )}
        {faltanCargar.length > 0 && <Aviso>Falta cargar la caja de: {faltanCargar.join(', ')}.</Aviso>}
        {sinContar.length > 0 && <Aviso>Sin contar: {sinContar.join(', ')}.</Aviso>}
      </div>
      <p className="mt-4 text-sm text-texto-2">
        {rol.tipo === 'parcial'
          ? `Al cerrar se imprime el reporte para pasar a ${rol.global.nombre} y se descarga el respaldo.`
          : 'Al cerrar se imprime la caja y se descarga el respaldo.'}{' '}
        El turno no se puede volver a abrir; los pedidos quedan guardados.
      </p>
    </Modal>
  );
}

function Aviso({ children }: { children: React.ReactNode }) {
  return (
    <p className="flex items-start gap-2 rounded-lg bg-ambar-fondo px-3 py-2 text-sm font-semibold text-ambar">
      <CircleAlert size={16} className="mt-0.5 shrink-0" aria-hidden />
      <span>{children}</span>
    </p>
  );
}
