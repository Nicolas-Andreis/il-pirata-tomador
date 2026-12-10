/**
 * Regla de seguridad del navegador (CSP) de la app publicada: solo puede pedir archivos de su propio sitio.
 * Aunque hubiera un error en el código, Chrome bloquea cualquier envío de datos a otra dirección.
 */
export const POLITICA_SEGURIDAD = [
  "default-src 'self'",
  "script-src 'self'",
  // Radix posiciona ventanas y menús con estilos en línea.
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "worker-src 'self'",
  "manifest-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'none'",
].join('; ');

/** Etiqueta que se agrega al `<head>` del index.html publicado (en desarrollo no, porque Vite usa scripts en línea). */
export const ETIQUETA_SEGURIDAD = `<meta http-equiv="Content-Security-Policy" content="${POLITICA_SEGURIDAD}" />`;
