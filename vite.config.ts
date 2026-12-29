import { defineConfig } from 'vite';

// Göreli base: hem yerelde hem /arcspace/ altında (GitHub Pages) çalışır.
export default defineConfig({ base: './', build: { chunkSizeWarningLimit: 900 } });
