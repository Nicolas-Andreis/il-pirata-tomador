import {
  calcularCaja,
  contadoDelTurno,
  guardarBorrador,
  MedioDePagoDesconocidoError,
  NOMBRE_VISIBLE_TURNO,
  NOMBRES_TURNO,
  pesos,
  turnoSugerido,
} from '@pirata/dominio';
import { CircleAlert, Printer, Wallet } from 'lucide-react';
import { useState } from 'react';

import { useMovimientosDelTurno, usePedidosDelTurno, usePrecios, useTurno } from '../../../datos/index.js';
import { formatoFecha, formatoHora, formatoPesos } from '../../../lib/formato.js';
import { Boton, EstadoVacio, useAvisos } from '../../../ui/index.js';
import { useImprimirCaja } from '../hooks/useImprimirCaja.js';
import { useRolCaja } from '../hooks/useRolCaja.js';

import { Movimientos } from './Movimientos.js';
import { OtrasCajas } from './OtrasCajas.js';
import { TablaCaja } from './TablaCaja.js';
import { VentanaCerrarTurno } from './VentanaCerrarTurno.js';
import { VentanaConteo } from './VentanaConteo.js';

import type { Caja, CajaOtraPc, CierreTurno, Conteo, MedioPago, Turno } from '@pirata/dominio';

/** Caja del turno abierto; sin turno, deja abrir uno (Mediodía o Noche, sin monto inicial). */
export function TurnoActual() {
  const { cargando, turno, abrir } = useTurno();
  const precios = usePrecios()?.precios ?? null;
  const [sugerido] = useState(() => turnoSugerido(new Date()));
  if (cargando || precios === null) return null;
  if (turno === null) {
    return (
      <EstadoVacio icono={Wallet} titulo="No hay un turno abierto">
        <div className="flex gap-3">
          {NOMBRES_TURNO.map((nombre) => (
            <Boton
              key={nombre}
              tamano="grande"
              variante={nombre === sugerido ? 'oscuro' : 'normal'}
              onClick={() => void abrir(nombre)}
            >
              Abrir turno {NOMBRE_VISIBLE_TURNO[nombre]}
            </Boton>
          ))}
        </div>
      </EstadoVacio>
    );
  }
  return <CajaAbierta key={turno.id} turno={turno} medios={precios.mediosPago} />;
}

function CajaAbierta({ turno, medios }: { turno: Turno; medios: readonly MedioPago[] }) {
  const { guardar } = useTurno();
  const { avisar } = useAvisos();
  const pedidos = usePedidosDelTurno(turno.id);
  const movimientos = useMovimientosDelTurno(turno.id);
  const imprimirCaja = useImprimirCaja();
  const rol = useRolCaja();
  const parcial = rol.tipo === 'parcial';
  // Lo contado vive acá mientras se escribe y se guarda en el turno en cada cambio.
  const [contado, setContado] = useState<CierreTurno>(() => contadoDelTurno(turno));
  const [contando, setContando] = useState<MedioPago | null>(null);
  const [cerrando, setCerrando] = useState(false);
  if (pedidos === null || movimientos === null) return null;

  let caja: Caja;
  try {
    const otras = rol.tipo === 'global' ? contado.otras : [];
    caja = calcularCaja(pedidos, movimientos, medios, contado.reales, otras);
  } catch (error) {
    if (!(error instanceof MedioDePagoDesconocidoError)) throw error;
    return (
      <EstadoVacio
        icono={CircleAlert}
        titulo={`Un cobro usa el medio "${error.medioId}", que ya no está en los precios`}
      >
        <p>Volvé a agregarlo (desactivado) en el archivo de precios para poder hacer la caja.</p>
      </EstadoVacio>
    );
  }

  const cambiar = (nuevo: CierreTurno) => {
    setContado(nuevo);
    guardar(guardarBorrador(turno, nuevo)).catch(() => {
      avisar('No se pudo guardar lo contado. Probá de nuevo.', 'error');
    });
  };
  const cambiarReal = (medioId: string, real: number | null) => {
    const { [medioId]: _anterior, ...resto } = contado.reales;
    cambiar({ ...contado, reales: real === null ? resto : { ...resto, [medioId]: pesos(real) } });
  };
  const guardarConteo = (medioId: string, conteo: Conteo, real?: number) => {
    cambiar({
      ...contado,
      reales: real === undefined ? contado.reales : { ...contado.reales, [medioId]: pesos(real) },
      conteos: { ...contado.conteos, [medioId]: conteo },
    });
  };
  const guardarOtra = (otra: CajaOtraPc) => {
    const resto = contado.otras.filter((cargada) => cargada.puesto !== otra.puesto);
    cambiar({ ...contado, otras: [...resto, otra] });
  };
  const quitarOtra = (codigo: string) => {
    cambiar({ ...contado, otras: contado.otras.filter((cargada) => cargada.puesto !== codigo) });
  };
  const nombre = NOMBRE_VISIBLE_TURNO[turno.nombre];
  const kpis = [
    {
      titulo: rol.tipo === 'global' ? 'Pedidos (esta PC)' : 'Pedidos',
      valor: String(caja.pedidos),
      detalle: caja.cancelados > 0 ? `${String(caja.cancelados)} cancelados aparte` : undefined,
    },
    {
      titulo: rol.tipo === 'global' ? 'Vendido (esta PC)' : 'Vendido (sistema)',
      valor: formatoPesos(caja.vendido),
      detalle: 'incluye envíos',
    },
    { titulo: 'Descuentos', valor: formatoPesos(caja.descuentos) },
  ];

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-end gap-3">
        <div>
          <p className="text-sm text-texto-3">
            {formatoFecha(turno.fecha)} · abierto {formatoHora(turno.abiertoEn)}
          </p>
          <h1 className="text-2xl font-bold">Caja · Turno {nombre}</h1>
        </div>
        <Boton
          className="ml-auto"
          onClick={() => {
            imprimirCaja(turno, caja, contado.conteos);
          }}
        >
          <Printer size={18} aria-hidden />
          {parcial ? 'Imprimir reporte' : 'Imprimir caja'}
        </Boton>
        <Boton
          variante="principal"
          onClick={() => {
            setCerrando(true);
          }}
        >
          Cerrar turno
        </Boton>
      </div>

      {caja.sinCobrar.length > 0 && (
        <p
          role="status"
          className="flex items-center gap-2 rounded-lg bg-ambar-fondo px-4 py-3 font-semibold text-ambar"
        >
          <CircleAlert size={18} aria-hidden />
          {caja.sinCobrar.length === 1
            ? '1 pedido sin cobrar'
            : `${String(caja.sinCobrar.length)} pedidos sin cobrar`}{' '}
          o con pago incompleto ({formatoPesos(caja.montoSinCobrar)}). No suman en ningún medio: cobralos
          desde Pedidos.
        </p>
      )}

      <div className="grid grid-cols-3 gap-3">
        {kpis.map((kpi) => (
          <div
            key={kpi.titulo}
            className="flex flex-col rounded-caja border border-borde bg-superficie px-4 py-3"
          >
            <small className="text-sm text-texto-3">{kpi.titulo}</small>
            <b className="text-2xl tabular-nums">{kpi.valor}</b>
            {kpi.detalle !== undefined && <span className="text-sm text-texto-3">{kpi.detalle}</span>}
          </div>
        ))}
      </div>

      {rol.tipo === 'global' && (
        <OtrasCajas
          otros={rol.otros}
          cargadas={contado.otras}
          medios={medios}
          alGuardar={guardarOtra}
          alQuitar={quitarOtra}
        />
      )}

      {parcial ? (
        <>
          <TablaCaja caja={caja} medios={medios} contado={contado} soloSistema />
          <p className="text-sm text-texto-3">
            La plata se cuenta en la caja de {rol.global.nombre}. Al cerrar el turno sale el reporte impreso:
            llevalo para copiarlo allá.
          </p>
        </>
      ) : (
        <>
          <TablaCaja
            caja={caja}
            medios={medios}
            contado={contado}
            alCambiarReal={cambiarReal}
            alContar={setContando}
          />
          <p className="text-sm text-texto-3">
            El turno arranca en cero: separá el cambio y contá solo el efectivo de lo vendido.
          </p>
        </>
      )}

      <Movimientos turnoId={turno.id} movimientos={movimientos} medios={medios} />

      {contando !== null && (
        <VentanaConteo
          medio={contando}
          conteo={contado.conteos[contando.id]}
          esperado={caja.medios.find((fila) => fila.medioId === contando.id)?.esperado ?? 0}
          alGuardar={(conteo, total) => {
            // Lo contado pasa solo a la columna Contado; un conteo vacío no la toca.
            guardarConteo(contando.id, conteo, total > 0 ? total : undefined);
          }}
          alCerrar={() => {
            setContando(null);
          }}
        />
      )}
      {cerrando && (
        <VentanaCerrarTurno
          turno={guardarBorrador(turno, contado)}
          caja={caja}
          pedidos={pedidos}
          movimientos={movimientos}
          alVolver={() => {
            setCerrando(false);
          }}
        />
      )}
    </div>
  );
}
