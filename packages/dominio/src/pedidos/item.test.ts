import { describe, expect, it } from 'vitest';

import { itemMuzzarella } from '../pruebas/ejemplos.js';
import { mensajesDeError } from '../pruebas/mensajes.js';

import { esquemaItem } from './item.js';

describe('esquemaItem', () => {
  it('acepta una entera con adicionales', () => {
    const conAdicional = itemMuzzarella({
      adicionales: [{ productoId: 'adicionales-adic-panceta', nombre: 'Adic. Panceta', precio: 5600 }],
    });
    expect(esquemaItem.safeParse(conAdicional).success).toBe(true);
  });

  it('acepta un regalo a $ 0 y rechaza un regalo con precio', () => {
    const regalo = { promoId: 'pizza-mas-muzza', promoNombre: 'Pizza + Muzzarella de regalo' };
    expect(esquemaItem.safeParse(itemMuzzarella({ regalo, precioUnitario: 0 })).success).toBe(true);
    expect(mensajesDeError(esquemaItem.safeParse(itemMuzzarella({ regalo })))).toEqual([
      'Un regalo vale $ 0',
    ]);
  });

  it('rechaza cantidad cero', () => {
    expect(mensajesDeError(esquemaItem.safeParse(itemMuzzarella({ cantidad: 0 })))).toEqual([
      'La cantidad tiene que ser al menos 1',
    ]);
  });
});
