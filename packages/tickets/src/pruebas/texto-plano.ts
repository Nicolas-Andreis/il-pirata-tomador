import { maquetar } from '../maquetar.js';

import type { Renglon } from '../renglon.js';

const MARCAS = { negrita: 'N', subrayado: 'S', invertido: 'I', tachado: 'T' } as const;

/**
 * Ticket como texto para los snapshots: cada línea con su tamaño y estilos
 * (N negrita, S subrayado, I invertido, T tachado) y el texto entre barras.
 */
export function textoPlano(renglones: readonly Renglon[] | null): string {
  if (renglones === null) return '(no se imprime)';
  return maquetar(renglones)
    .map((linea) => {
      if (linea.tipo !== 'texto') return `[${linea.tipo.toUpperCase()}]`;
      const marcas = (Object.keys(MARCAS) as (keyof typeof MARCAS)[])
        .filter((estilo) => linea[estilo] === true)
        .map((estilo) => MARCAS[estilo])
        .join('');
      return `${linea.tam.padEnd(6)} ${marcas.padEnd(4)} |${linea.texto}|`;
    })
    .join('\n');
}
