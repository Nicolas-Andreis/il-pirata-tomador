import { describe, expect, it } from 'vitest';

import { mensajesDeError } from '../pruebas/mensajes.js';

import { esquemaCategoria } from './categoria.js';

const empanadasClasicas = {
  id: 'empanadas-clasicas',
  nombre: 'Empanadas clásicas',
  vaACocina: true,
  orden: 2,
  grupo: 'empanadas',
  grupoNombre: 'Empanadas',
};

describe('esquemaCategoria', () => {
  it('acepta una categoría con grupo y otra sin grupo', () => {
    expect(esquemaCategoria.safeParse(empanadasClasicas).success).toBe(true);
    expect(
      esquemaCategoria.safeParse({ id: 'postres', nombre: 'Postres', vaACocina: false, orden: 11 }).success,
    ).toBe(true);
  });

  it('exige que el grupo y su nombre vengan juntos', () => {
    const { grupoNombre: _sinNombre, ...sinNombreDeGrupo } = empanadasClasicas;
    const { grupo: _sinGrupo, ...sinGrupo } = empanadasClasicas;
    expect(mensajesDeError(esquemaCategoria.safeParse(sinNombreDeGrupo))).toEqual([
      'El grupo y su nombre van juntos',
    ]);
    expect(mensajesDeError(esquemaCategoria.safeParse(sinGrupo))).toEqual([
      'El grupo y su nombre van juntos',
    ]);
  });

  it('rechaza campos desconocidos (errores de tipeo al importar)', () => {
    expect(esquemaCategoria.safeParse({ ...empanadasClasicas, va_a_cocina: true }).success).toBe(false);
  });
});
