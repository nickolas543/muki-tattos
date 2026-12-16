import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    target: 'es2020',
    // Un solo CSS y un solo JS con nombre con huella (hash): Netlify los guarda en caché para siempre
    cssCodeSplit: false,
  },
});
