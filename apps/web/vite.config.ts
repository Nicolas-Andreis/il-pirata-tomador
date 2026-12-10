import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defaultClientConditions, defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

import { ETIQUETA_SEGURIDAD } from './src/lib/seguridad.js';

/** Si los precios no llegan en este tiempo (internet lento o cortado), se usan los guardados. */
const ESPERA_PRECIOS_SEGUNDOS = 3;

export default defineConfig({
  // Rutas relativas: la app funciona igual en GitHub Pages (/<repo>/) que en cualquier otra dirección.
  base: './',
  plugins: [
    {
      // Solo en la app publicada: bloquea cualquier envío de datos a otra dirección (ver src/lib/seguridad.ts).
      name: 'regla-de-seguridad',
      apply: 'build',
      transformIndexHtml: (html) =>
        html.replace(
          '<head>',
          `<head>
    ${ETIQUETA_SEGURIDAD}`,
        ),
    },
    react(),
    tailwindcss(),
    VitePWA({
      // La versión nueva se aplica cuando alguien toca "Actualizar", nunca en medio de un pedido.
      registerType: 'prompt',
      includeAssets: ['iconos/*.png'],
      manifest: {
        name: 'Il Pirata · Tomador de pedidos',
        short_name: 'Il Pirata Pedidos',
        lang: 'es-AR',
        start_url: './',
        scope: './',
        display: 'standalone',
        background_color: '#f4f4f5',
        theme_color: '#ffffff',
        icons: [
          { src: 'iconos/icono-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'iconos/icono-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'iconos/icono-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Toda la app queda guardada en la PC: abre aunque no haya internet.
        globPatterns: ['**/*.{html,js,css,png,woff2}'],
        runtimeCaching: [
          {
            // Precios: primero se intenta traer los nuevos; si no hay internet, los últimos guardados.
            urlPattern: ({ url }) => url.pathname.endsWith('/config/precios.json'),
            handler: 'NetworkFirst',
            options: { cacheName: 'precios', networkTimeoutSeconds: ESPERA_PRECIOS_SEGUNDOS },
          },
        ],
      },
    }),
  ],
  // Usa el código fuente de @pirata/dominio y @pirata/tickets (condición "fuente" de sus package.json).
  resolve: { conditions: ['fuente', ...defaultClientConditions] },
  build: {
    outDir: 'dist',
    sourcemap: true,
    // La app se descarga una vez y queda guardada en la PC (funciona sin internet): 160 kB comprimidos está bien.
    chunkSizeWarningLimit: 600,
  },
});
