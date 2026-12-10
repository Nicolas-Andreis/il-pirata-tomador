import { NOMBRE_VISIBLE_TURNO } from '@pirata/dominio';
import { armarTicketCaja } from '@pirata/tickets';
import { useCallback } from 'react';

import { usePuesto } from '../../../datos/index.js';
import { formatoFecha } from '../../../lib/formato.js';
import { impresora, ticketHtml } from '../../../lib/impresion.js';
import logo from '../../../recursos/logo-il-pirata.png';
import { useAvisos } from '../../../ui/index.js';

import { useRolCaja } from './useRolCaja.js';

import type { Caja, Conteo, Turno } from '@pirata/dominio';

/**
 * Imprime la caja del turno (abierto o cerrado) en la comandera, con el conteo de billetes y cupones.
 * En una PC que no hace la caja global sale el reporte para pasar a la global.
 */
export function useImprimirCaja() {
  const { avisar } = useAvisos();
  const { puesto } = usePuesto();
  const rol = useRolCaja();
  const pasarA = rol.tipo === 'parcial' ? rol.global.nombre : undefined;
  const codigo = puesto?.codigo;
  return useCallback(
    (turno: Turno, caja: Caja, conteos: Readonly<Record<string, Conteo>>) => {
      try {
        const renglones = armarTicketCaja({
          turno,
          caja,
          impresoEn: new Date(),
          conteos,
          ...(codigo === undefined ? {} : { puesto: codigo }),
          ...(pasarA === undefined ? {} : { pasarA }),
        });
        const titulo = `Caja ${NOMBRE_VISIBLE_TURNO[turno.nombre]} ${formatoFecha(turno.fecha)}`;
        impresora.imprimir(ticketHtml(renglones, titulo, logo));
      } catch {
        avisar('No se pudo imprimir la caja. Probá de nuevo.', 'error');
      }
    },
    [avisar, codigo, pasarA],
  );
}
