import { Switch } from 'radix-ui';

interface PropsInterruptor {
  activo: boolean;
  alCambiar: (activo: boolean) => void;
  etiqueta: string;
}

/** Interruptor de sí/no con su etiqueta visible (se toca la etiqueta o el interruptor). */
export function Interruptor({ activo, alCambiar, etiqueta }: PropsInterruptor) {
  return (
    <label className="inline-flex min-h-10 cursor-pointer items-center gap-3 font-semibold">
      <Switch.Root
        checked={activo}
        onCheckedChange={alCambiar}
        className="relative h-6 w-11 shrink-0 rounded-full bg-borde-2 transition-colors data-[state=checked]:bg-verde"
      >
        <Switch.Thumb className="block size-5 translate-x-0.5 rounded-full bg-white shadow-suave transition-transform data-[state=checked]:translate-x-[22px]" />
      </Switch.Root>
      {etiqueta}
    </label>
  );
}
