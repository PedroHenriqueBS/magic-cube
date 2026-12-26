import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: { port: 5190 },
  // O Three.js sozinho já passa do aviso padrão de 500 kB.
  build: { chunkSizeWarningLimit: 1000 },
});
