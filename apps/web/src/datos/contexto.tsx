import { createContext, use } from 'react';

import { BasePirata } from './base.js';

import type { ReactNode } from 'react';


let basePorDefecto: BasePirata | null = null;
const ContextoBase = createContext<BasePirata | null>(null);

/** La base de esta PC. Los tests la reemplazan con `<ProveedorBase base={…}>`. */
export function useBase(): BasePirata {
  const base = use(ContextoBase);
  if (base !== null) return base;
  basePorDefecto ??= new BasePirata();
  return basePorDefecto;
}

export function ProveedorBase({ base, children }: { base: BasePirata; children: ReactNode }) {
  return <ContextoBase value={base}>{children}</ContextoBase>;
}
