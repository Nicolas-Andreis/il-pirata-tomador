const HORA = '([01]?\\d|2[0-3])';

/**
 * Formas en que el personal escribe un horario en el comentario, de la más precisa a la menos:
 * "21:30" / "21.30", "22 hs" / "22hs" / "22 h", "a las 22".
 */
const FORMAS_DE_HORARIO = [
  new RegExp(`(?<![\\d.:])${HORA}[:.]([0-5]\\d)(?![\\d.:])`),
  new RegExp(`(?<![\\d.:])${HORA}\\s*(?:hs|h|horas)\\b`, 'i'),
  new RegExp(`\\blas\\s+${HORA}(?![\\d.:])`, 'i'),
];

/**
 * Detecta un horario en el comentario ("para las 21:30", "21.30", "22 hs") y lo devuelve
 * como `HH:MM`. Va al final de la comanda de cocina ("PARA LAS 21:30"). Sin horario → `null`.
 */
export function horaDelComentario(comentario: string | undefined): string | null {
  if (comentario === undefined) return null;
  for (const forma of FORMAS_DE_HORARIO) {
    const encontrado = forma.exec(comentario);
    if (encontrado?.[1] !== undefined) {
      const horas = encontrado[1].padStart(2, '0');
      const minutos = encontrado[2] ?? '00';
      return `${horas}:${minutos}`;
    }
  }
  return null;
}
