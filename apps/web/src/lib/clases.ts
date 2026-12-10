import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

import type { ClassValue } from 'clsx';

/** Une clases de Tailwind: la última gana cuando dos chocan (p. ej. un `className` que pisa el padding). */
export function clases(...valores: ClassValue[]): string {
  return twMerge(clsx(valores));
}
