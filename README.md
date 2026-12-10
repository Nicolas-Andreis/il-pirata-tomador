# Il Pirata · Tomador de pedidos de contingencia

Página web para seguir tomando pedidos en Il Pirata Lamadrid 360 cuando el sistema principal no anda.
Se abre en Chrome en cada PC del local y funciona sin internet.

- **Los datos de los clientes nunca salen de la PC.** Cada PC guarda sus pedidos y su caja en Chrome, en su propio disco.
  La app no manda nada a ningún lado: solo descarga la propia app y los precios.
- Este repositorio tiene **solo el código y los precios** (`apps/web/public/config/precios.json`).

## Cambiar precios

1. Abrí `apps/web/public/config/precios.json` en GitHub y tocá el lápiz (**Edit this file**).
2. Cambiá el número del precio (en pesos, sin puntos ni signo: `25200`).
3. Tocá **Commit changes…** y confirmá. En un par de minutos se publica solo.
4. Cada PC toma los precios nuevos la próxima vez que abre la app con internet. Si el archivo tiene un error, la app sigue con los últimos precios buenos y avisa.

Los pedidos ya tomados no cambian de precio.

## Para programar

Requiere Node 24 y pnpm (`corepack enable`).

```sh
pnpm install
pnpm verificar   # tipos, lint, formato, pruebas con cobertura y armado
pnpm --filter @pirata/web dev
```

- `packages/dominio`: reglas y cuentas (pedidos, descuentos, caja), con pruebas.
- `packages/tickets`: tickets de 80 mm como renglones.
- `apps/web`: la app (React, funciona sin internet).
