import 'fake-indexeddb/auto';
import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach, beforeEach, vi } from 'vitest';

import { traerPreciosFalso } from './precios-falsos.js';

// Ningún test sale a internet: los precios se leen del precios.json real del repo.
beforeEach(() => {
  vi.stubGlobal('fetch', traerPreciosFalso());
});

afterEach(() => {
  cleanup();
  window.location.hash = '';
  vi.unstubAllGlobals();
});
