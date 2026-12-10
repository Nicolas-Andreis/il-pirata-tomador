import { DatosDeLaPc } from './componentes/DatosDeLaPc.js';
import { PuestoDeLaPc } from './componentes/PuestoDeLaPc.js';

export default function PantallaAjustes() {
  return (
    <div className="mx-auto flex max-w-3xl flex-col gap-6">
      <h1 className="text-2xl font-bold">Ajustes de esta PC</h1>
      <PuestoDeLaPc />
      <DatosDeLaPc />
    </div>
  );
}
