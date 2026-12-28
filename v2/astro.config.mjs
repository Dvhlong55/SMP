import { defineConfig } from 'astro/config';
import react from '@astrojs/react';

export default defineConfig({
  site: 'https://smp-math.com',
  integrations: [react()],
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover',
  },
  vite: {
    build: {
      sourcemap: false,
    },
    server: {
      proxy: {
        '/api': {
          target: 'https://smp-backend-kcwn.onrender.com',
          changeOrigin: true,
          secure: true,
        },
      },
    },
    preview: {
      proxy: {
        '/api': {
          target: 'https://smp-backend-kcwn.onrender.com',
          changeOrigin: true,
          secure: true,
        },
      },
    },
  },
  build: {
    inlineStylesheets: 'auto',
  },
});
