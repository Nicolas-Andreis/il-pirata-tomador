import { describe, expect, it } from 'vitest';

import { ETIQUETA_SEGURIDAD, POLITICA_SEGURIDAD } from './seguridad.js';

describe('regla de seguridad (CSP)', () => {
  it('solo deja conectarse con el propio sitio: nunca a otra dirección', () => {
    expect(POLITICA_SEGURIDAD).toContain("connect-src 'self'");
    expect(POLITICA_SEGURIDAD).toContain("default-src 'self'");
    expect(POLITICA_SEGURIDAD).not.toMatch(/https?:|\*/);
  });

  it('no deja enviar formularios ni cargar plugins', () => {
    expect(POLITICA_SEGURIDAD).toContain("form-action 'none'");
    expect(POLITICA_SEGURIDAD).toContain("object-src 'none'");
  });

  it('se agrega como etiqueta del index.html', () => {
    expect(ETIQUETA_SEGURIDAD).toBe(
      `<meta http-equiv="Content-Security-Policy" content="${POLITICA_SEGURIDAD}" />`,
    );
  });
});
