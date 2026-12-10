import { TriangleAlert } from 'lucide-react';
import { Component } from 'react';

import { Boton } from './Boton.js';

import type { ReactNode } from 'react';

interface Estado {
  conError: boolean;
}

/** Si una sección falla, el resto de la app sigue andando y se puede reintentar. */
export class LimiteDeError extends Component<{ children: ReactNode }, Estado> {
  override state: Estado = { conError: false };

  static getDerivedStateFromError(): Estado {
    return { conError: true };
  }

  override render() {
    if (!this.state.conError) return this.props.children;
    return (
      <div
        role="alert"
        className="m-6 flex items-center gap-4 rounded-caja border border-rojo/30 bg-rojo-fondo p-5 text-rojo-texto"
      >
        <TriangleAlert size={22} aria-hidden />
        <span className="flex-1 font-semibold">Esta sección tuvo un error</span>
        <Boton
          onClick={() => {
            this.setState({ conError: false });
          }}
        >
          Reintentar
        </Boton>
      </div>
    );
  }
}
