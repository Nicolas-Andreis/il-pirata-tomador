import { maquetar } from '@pirata/tickets';

import type { LineaPapel, Renglon } from '@pirata/tickets';

/**
 * Tamaño de letra para que entren 48 / 24 / 16 columnas en los 72 mm que imprime una comandera
 * de 80 mm (la letra monoespaciada ocupa 0,6 de su alto a lo ancho).
 */
const LETRA_MM = { normal: 2.5, doble: 5, triple: 7.5 } as const;

const escapar = (texto: string) =>
  texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

function lineaHtml(linea: LineaPapel, logo: string): string {
  switch (linea.tipo) {
    case 'logo':
      return `<img class="logo" src="${escapar(logo)}" alt="Il Pirata" />`;
    case 'separador':
      return '<hr />';
    case 'corte':
      return '';
    case 'texto': {
      const clases = [
        linea.tam,
        linea.negrita === true && 'negrita',
        linea.subrayado === true && 'subrayado',
        linea.invertido === true && 'invertido',
        linea.tachado === true && 'tachado',
      ].filter(Boolean);
      return `<div class="${clases.join(' ')}">${escapar(linea.texto)}</div>`;
    }
  }
}

/** Página de 80 mm con el ticket, lista para `print()`. `logo`: dirección de la imagen del logo. */
export function ticketHtml(renglones: readonly Renglon[], titulo: string, logo: string): string {
  const estilos = `
    @page { size: 80mm auto; margin: 0; }
    * { box-sizing: border-box; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    body { margin: 0; padding: 2mm 4mm; width: 80mm; font-family: 'Courier New', monospace; color: #000; }
    div { white-space: pre; line-height: 1.45; overflow: hidden; }
    .normal { font-size: ${String(LETRA_MM.normal)}mm; font-weight: bold; }
    .doble { font-size: ${String(LETRA_MM.doble)}mm; font-weight: bold; }
    .triple { font-size: ${String(LETRA_MM.triple)}mm; font-weight: bold; }
    .negrita { font-weight: bold; }
    .subrayado { text-decoration: underline; }
    .tachado { text-decoration: line-through; }
    .invertido { background: #000; color: #fff; }
    hr { border: 0; border-top: 0.4mm dashed #000; margin: 2.5mm 0; }
    .logo { display: block; width: 30mm; margin: 0 auto 1mm; filter: grayscale(1); }
  `;
  const cuerpo = maquetar(renglones)
    .map((linea) => lineaHtml(linea, logo))
    .join('\n');
  return `<!doctype html><html lang="es"><head><meta charset="utf-8" /><title>${escapar(titulo)}</title><style>${estilos}</style></head><body>${cuerpo}</body></html>`;
}

/**
 * Manda una página a imprimir desde un marco oculto. Con el acceso directo de Chrome con
 * `--kiosk-printing` sale directo en la impresora predeterminada (la comandera), sin cuadro.
 * Se puede reemplazar en las pruebas.
 */
export const impresora = {
  imprimir(html: string): void {
    const marco = document.createElement('iframe');
    marco.setAttribute('aria-hidden', 'true');
    marco.style.cssText = 'position:fixed;width:0;height:0;border:0;opacity:0';
    document.body.append(marco);
    const ventana = marco.contentWindow;
    if (ventana === null) {
      marco.remove();
      throw new Error('No se pudo preparar la impresión');
    }
    const pagina = new DOMParser().parseFromString(html, 'text/html');
    ventana.document.replaceChild(
      ventana.document.importNode(pagina.documentElement, true),
      ventana.document.documentElement,
    );
    const imprimir = () => {
      ventana.focus();
      ventana.print();
      setTimeout(() => {
        marco.remove();
      }, 1000);
    };
    // Espera al logo antes de imprimir.
    const imagenes = [...ventana.document.images].filter((imagen) => !imagen.complete);
    if (imagenes.length === 0) imprimir();
    else
      Promise.all(
        imagenes.map(
          (imagen) =>
            new Promise((listo) => {
              imagen.addEventListener('load', listo, { once: true });
            }),
        ),
      ).then(imprimir, imprimir);
  },
};
