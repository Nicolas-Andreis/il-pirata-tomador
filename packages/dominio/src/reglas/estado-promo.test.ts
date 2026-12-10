import { describe, expect, it } from 'vitest';

import { item } from '../pruebas/ejemplos.js';

import { estadoPromo, promosDelPedido } from './estado-promo.js';
import { esquemaPromo } from './promo.js';

const pizzaMasMuzza = esquemaPromo.parse({
  id: 'pizza-mas-muzza',
  nombre: 'Pizza + Muzzarella de regalo',
  condicion: { categoriaId: 'pizzas', presentacion: 'cualquiera', cantidad: 1 },
  regalo: { productoId: 'pizza-01-muzzarella', presentacion: 'Entera', cantidad: 1 },
  repetir: false,
  activo: true,
});

const regaloMuzza = item({
  uid: 'r1',
  precioUnitario: 0,
  regalo: { promoId: 'pizza-mas-muzza', promoNombre: 'Pizza + Muzzarella de regalo' },
});

describe('estadoPromo', () => {
  it('una muzza por pedido aunque haya varias pizzas', () => {
    expect(estadoPromo(pizzaMasMuzza, [item({ cantidad: 3 })])).toEqual({
      promoId: 'pizza-mas-muzza',
      cumplen: 3,
      corresponden: 1,
      agregados: 0,
      faltan: 1,
    });
  });

  it('con el regalo agregado ya no falta nada, y el regalo no cuenta para la condición', () => {
    expect(estadoPromo(pizzaMasMuzza, [item(), regaloMuzza])).toMatchObject({
      cumplen: 1,
      agregados: 1,
      faltan: 0,
    });
    expect(estadoPromo(pizzaMasMuzza, [regaloMuzza])).toMatchObject({
      cumplen: 0,
      corresponden: 0,
      faltan: 0,
    });
  });

  it('con repetir da un regalo cada N unidades', () => {
    const cadaDos = esquemaPromo.parse({
      ...pizzaMasMuzza,
      repetir: true,
      condicion: { ...pizzaMasMuzza.condicion, cantidad: 2 },
    });
    expect(estadoPromo(cadaDos, [item({ cantidad: 5 })])).toMatchObject({ corresponden: 2, faltan: 2 });
  });

  it('respeta la presentación pedida', () => {
    const soloEnteras = esquemaPromo.parse({
      ...pizzaMasMuzza,
      condicion: { ...pizzaMasMuzza.condicion, presentacion: 'Entera', cantidad: 2 },
    });
    const media = item({ uid: 'm', presentacion: 'Media', precioUnitario: 13200 });
    const otraEntera = item({ uid: 'e2' });
    expect(estadoPromo(soloEnteras, [media, otraEntera, item()])).toMatchObject({
      cumplen: 2,
      corresponden: 1,
    });
  });

  it('ignora otras categorías', () => {
    const empanada = item({
      categoriaId: 'empanadas-clasicas',
      presentacion: undefined,
      precioUnitario: 3100,
    });
    expect(estadoPromo(pizzaMasMuzza, [empanada])).toMatchObject({ cumplen: 0 });
  });
});

describe('promosDelPedido', () => {
  it('solo muestra las promos activas', () => {
    const inactiva = { ...pizzaMasMuzza, id: 'otra', activo: false };
    expect(promosDelPedido([pizzaMasMuzza, inactiva], [item()]).map((estado) => estado.promoId)).toEqual([
      'pizza-mas-muzza',
    ]);
  });
});
