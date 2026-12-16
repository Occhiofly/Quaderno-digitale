import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { readFileSync } from 'node:fs';

const pkg = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'));

export default defineConfig({
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
    __APP_AUTHOR__: JSON.stringify(pkg.author),
  },
  // Percorsi relativi: servono perché Electron apre dist/index.html direttamente dal disco.
  base: './',
  plugins: [react()],
  server: { port: 5173, strictPort: true },
  // È un'app desktop: i file grandi si caricano dal disco, non da internet.
  build: { chunkSizeWarningLimit: 3000 },
});
