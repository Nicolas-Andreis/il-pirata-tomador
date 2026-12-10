import { z } from 'zod';

import { esquemaId, textoObligatorio } from '../comunes.js';

/**
 * Categoría del catálogo. `vaACocina` decide si sus productos salen en la comanda
 * (bebidas y postres no). Las categorías con el mismo `grupo` se muestran juntas
 * en el tomador (Empanadas = clásicas + especiales, cada una con su precio).
 */
export const esquemaCategoria = z
  .strictObject({
    id: esquemaId,
    nombre: textoObligatorio('Falta el nombre de la categoría'),
    vaACocina: z.boolean(),
    orden: z.int().nonnegative(),
    grupo: esquemaId.optional(),
    grupoNombre: textoObligatorio('Falta el nombre del grupo').optional(),
  })
  .refine((categoria) => (categoria.grupo === undefined) === (categoria.grupoNombre === undefined), {
    error: 'El grupo y su nombre van juntos',
    path: ['grupoNombre'],
  });

export type Categoria = z.infer<typeof esquemaCategoria>;
