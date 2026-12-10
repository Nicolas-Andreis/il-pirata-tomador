import { describe, expect, it } from 'vitest';

import { esquemaPromo } from './promo.js';

const pizzaMasMuzza = {
  id: 'pizza-mas-muzza',
  nombre: 'Pizza + Muzzarella de regalo',
  condicion: { categoriaId: 'pizzas', presentacion: 'cualquiera', cantidad: 1 },
  regalo: { productoId: 'pizza-01-muzzarella', presentacion: 'Entera', cantidad: 1 },
  repetir: false,
  activo: false,
};

describe('esquemaPromo', () => {
  it('acepta la promo cargada (una muzza por pedido, inactiva)', () => {
    expect(esquemaPromo.safeParse(pizzaMasMuzza).success).toBe(true);
  });

  it('rechaza una condición con cantidad cero o presentación desconocida', () => {
    const sinCantidad = { ...pizzaMasMuzza, condicion: { ...pizzaMasMuzza.condicion, cantidad: 0 } };
    const presentacionRara = {
      ...pizzaMasMuzza,
      condicion: { ...pizzaMasMuzza.condicion, presentacion: 'Porción' },
    };
    expect(esquemaPromo.safeParse(sinCantidad).success).toBe(false);
    expect(esquemaPromo.safeParse(presentacionRara).success).toBe(false);
  });
});
