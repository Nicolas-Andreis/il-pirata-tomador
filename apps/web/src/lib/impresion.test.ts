import { CORTE, LOGO, SEPARADOR, texto } from '@pirata/tickets';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { impresora, ticketHtml } from './impresion.js';

describe('ticket en HTML de 80 mm', () => {
  it('página de 80 mm, tamaños, invertido y texto escapado', () => {
    const html = ticketHtml(
      [
        LOGO,
        texto('M1-001', { tam: 'doble' }),
        SEPARADOR,
        texto('<b>Juli & Leo</b>', { tam: 'triple', invertido: true, negrita: true }),
        texto('sacar', { tachado: true, subrayado: true }),
        CORTE,
      ],
      'Ticket M1-001',
      '/logo.png',
    );
    expect(html).toContain('@page { size: 80mm auto; margin: 0; }');
    expect(html).toContain('<title>Ticket M1-001</title>');
    expect(html).toContain('<img class="logo" src="/logo.png"');
    expect(html).toContain('<hr />');
    expect(html).toMatch(/<div class="doble">M1-001 +<\/div>/);
    expect(html).toContain('class="triple negrita invertido">&lt;b&gt;Juli');
    expect(html).toContain('Leo&lt;/b&gt;');
    expect(html).toContain('&amp;');
    expect(html).toContain('class="normal subrayado tachado"');
    expect(html).not.toContain('<b>');
  });
});

describe('impresora', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    document.querySelectorAll('iframe').forEach((marco) => {
      marco.remove();
    });
  });

  it('imprime desde un marco oculto y después lo saca', () => {
    vi.useFakeTimers();
    const documento = document.implementation.createHTMLDocument('');
    const falsa = { document: documento, focus: vi.fn(), print: vi.fn() };
    vi.spyOn(HTMLIFrameElement.prototype, 'contentWindow', 'get').mockReturnValue(falsa as unknown as Window);
    impresora.imprimir('<p>hola</p>');
    expect(falsa.print).toHaveBeenCalledOnce();
    expect(documento.body.textContent).toBe('hola');
    expect(document.querySelector('iframe')).not.toBeNull();
    vi.advanceTimersByTime(1000);
    expect(document.querySelector('iframe')).toBeNull();
  });

  it('espera a que cargue el logo', async () => {
    const documento = document.implementation.createHTMLDocument('');
    const falsa = { document: documento, focus: vi.fn(), print: vi.fn() };
    vi.spyOn(HTMLIFrameElement.prototype, 'contentWindow', 'get').mockReturnValue(falsa as unknown as Window);
    impresora.imprimir('<img src="logo.png" />');
    expect(falsa.print).not.toHaveBeenCalled();
    documento.images[0]?.dispatchEvent(new Event('load'));
    await vi.waitFor(() => {
      expect(falsa.print).toHaveBeenCalledOnce();
    });
  });

  it('sin marco, avisa', () => {
    vi.spyOn(HTMLIFrameElement.prototype, 'contentWindow', 'get').mockReturnValue(null);
    expect(() => {
      impresora.imprimir('<p>hola</p>');
    }).toThrow('No se pudo preparar la impresión');
    expect(document.querySelector('iframe')).toBeNull();
  });
});
