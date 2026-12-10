import { z } from 'zod';

import { esquemaId, textoObligatorio } from '../comunes.js';
import { esquemaPrecio } from '../plata/pesos.js';

/** Las pizzas se venden enteras o medias (mitad y mitad = dos medias). */
export const PRESENTACIONES = ['Entera', 'Media'] as const;
export const esquemaPresentacion = z.enum(PRESENTACIONES);
export type Presentacion = z.infer<typeof esquemaPresentacion>;

const esquemaPrecioPresentacion = z.strictObject({
  nombre: esquemaPresentacion,
  precio: esquemaPrecio,
});

const camposComunes = {
  id: esquemaId,
  categoria: esquemaId,
  /** Número de pizza de la carta: se usa en el buscador. */
  numero: z.int().positive().optional(),
  nombre: textoObligatorio('Falta el nombre del producto'),
  descripcion: z.string().trim().optional(),
  vegetariana: z.boolean().optional(),
  /** Gustos que se eligen con un clic (Imperial variedades, Porción de torta, Helado). */
  variantes: z.array(textoObligatorio('La variante no puede estar vacía')).min(1).optional(),
};

/** Producto con un solo precio (empanadas, bebidas, postres, combos). */
const esquemaProductoConPrecio = z.strictObject({
  ...camposComunes,
  precio: esquemaPrecio,
});

/** Producto con precio por presentación (pizzas: entera y media). */
const esquemaProductoConPresentaciones = z.strictObject({
  ...camposComunes,
  presentaciones: z
    .array(esquemaPrecioPresentacion)
    .min(1, 'Falta al menos una presentación')
    .refine((lista) => new Set(lista.map((p) => p.nombre)).size === lista.length, {
      error: 'Hay presentaciones repetidas',
    }),
});

/** Un producto tiene precio único o precios por presentación, nunca los dos. */
export const esquemaProducto = z.union([esquemaProductoConPrecio, esquemaProductoConPresentaciones], {
  error: 'El producto tiene que tener precio o presentaciones (y no los dos)',
});

export type Producto = z.infer<typeof esquemaProducto>;
